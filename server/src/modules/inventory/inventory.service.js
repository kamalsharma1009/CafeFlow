import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';
import { calculateOrderIngredientRequirements } from '../recipes/recipes.service.js';

function roundQty(val) {
  return Number(Number(val).toFixed(3));
}

function formatQty(val) {
  return roundQty(val).toFixed(3);
}

function enrichIngredient(ing) {
  const onHand = roundQty(ing.onHandQty);
  const reserved = roundQty(ing.reservedQty);
  const available = roundQty(onHand - reserved);
  const reorder = roundQty(ing.reorderLevel);
  return {
    ...ing,
    availableQty: available.toFixed(3),
    isLowStock: available <= reorder,
  };
}

/**
 * Concurrency-safe CAS update on Ingredient onHandQty & reservedQty.
 */
async function updateIngredientQuantitiesCAS(tx, { ingredient, nextOnHand, nextReserved }) {
  const updated = await tx.ingredient.updateMany({
    where: {
      id: ingredient.id,
      cafeId: ingredient.cafeId,
      branchId: ingredient.branchId,
      onHandQty: ingredient.onHandQty,
      reservedQty: ingredient.reservedQty,
    },
    data: {
      onHandQty: formatQty(nextOnHand),
      reservedQty: formatQty(nextReserved),
    },
  });

  if (updated.count !== 1) {
    throw new AppError(
      `Concurrent stock update detected for "${ingredient.name}". Please retry.`,
      409
    );
  }
}

export async function listIngredients(cafeId, { branchId, lowStockOnly, includeInactive } = {}) {
  const rows = await prisma.ingredient.findMany({
    where: {
      cafeId,
      ...(branchId ? { branchId } : {}),
      ...(includeInactive ? {} : { isActive: true }),
    },
    orderBy: { name: 'asc' },
  });

  const enriched = rows.map(enrichIngredient);
  return lowStockOnly ? enriched.filter((i) => i.isLowStock) : enriched;
}

export async function createIngredient({ cafeId, userId, userBranchId, input }) {
  const targetBranchId = input.branchId || userBranchId;
  if (!targetBranchId) {
    throw new AppError('branchId is required to create an ingredient.', 400);
  }

  return prisma.$transaction(async (tx) => {
    const branch = await tx.branch.findFirst({
      where: { id: targetBranchId, cafeId, isActive: true },
      select: { id: true },
    });
    if (!branch) {
      throw new AppError('Branch not found or inactive for this cafe.', 404);
    }

    const existing = await tx.ingredient.findFirst({
      where: { branchId: branch.id, name: { equals: input.name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      throw new AppError(`Ingredient "${input.name}" already exists in this branch.`, 409);
    }

    const opening = roundQty(input.openingStock);
    const ingredient = await tx.ingredient.create({
      data: {
        cafeId,
        branchId: branch.id,
        name: input.name,
        sku: input.sku ?? null,
        unit: input.unit,
        onHandQty: formatQty(opening),
        reservedQty: '0.000',
        reorderLevel: formatQty(input.reorderLevel),
        costPerUnit: Number(input.costPerUnit).toFixed(2),
      },
    });

    if (opening > 0) {
      await tx.stockMovement.create({
        data: {
          cafeId,
          branchId: branch.id,
          ingredientId: ingredient.id,
          type: 'OPENING',
          quantityDelta: formatQty(opening),
          reservedDelta: '0.000',
          balanceAfter: formatQty(opening),
          reservedAfter: '0.000',
          referenceType: 'OPENING',
          referenceId: ingredient.id,
          notes: 'Opening stock',
          createdById: userId,
        },
      });
    }

    return enrichIngredient(ingredient);
  });
}

export async function createStockAdjustment({ cafeId, userId, userBranchId, input }) {
  const qty = roundQty(input.quantity);

  return prisma.$transaction(async (tx) => {
    const ingredient = await tx.ingredient.findFirst({
      where: {
        id: input.ingredientId,
        cafeId,
        ...(input.branchId || userBranchId ? { branchId: input.branchId || userBranchId } : {}),
        isActive: true,
      },
    });

    if (!ingredient) {
      throw new AppError('Ingredient not found or inactive.', 404);
    }

    const onHand = roundQty(ingredient.onHandQty);
    const reserved = roundQty(ingredient.reservedQty);
    const available = roundQty(onHand - reserved);

    if (input.adjustmentType === 'DECREASE' && available < qty) {
      throw new AppError(
        `Cannot decrease "${ingredient.name}" by ${qty}. Available stock is ${available}.`,
        409
      );
    }

    const delta = input.adjustmentType === 'INCREASE' ? qty : -qty;
    const nextOnHand = roundQty(onHand + delta);

    await updateIngredientQuantitiesCAS(tx, {
      ingredient,
      nextOnHand,
      nextReserved: reserved,
    });

    const adjustment = await tx.stockAdjustment.create({
      data: {
        cafeId,
        branchId: ingredient.branchId,
        ingredientId: ingredient.id,
        adjustmentType: input.adjustmentType,
        quantity: formatQty(qty),
        reason: input.reason,
        createdById: userId,
      },
    });

    await tx.stockMovement.create({
      data: {
        cafeId,
        branchId: ingredient.branchId,
        ingredientId: ingredient.id,
        type: input.adjustmentType === 'INCREASE' ? 'ADJUSTMENT_IN' : 'ADJUSTMENT_OUT',
        quantityDelta: formatQty(delta),
        reservedDelta: '0.000',
        balanceAfter: formatQty(nextOnHand),
        reservedAfter: formatQty(reserved),
        referenceType: 'ADJUSTMENT',
        referenceId: adjustment.id,
        notes: input.reason,
        createdById: userId,
      },
    });

    return { adjustment, balanceAfter: formatQty(nextOnHand) };
  });
}

export async function recordWastage({ cafeId, userId, userBranchId, input }) {
  const qty = roundQty(input.quantity);

  return prisma.$transaction(async (tx) => {
    const ingredient = await tx.ingredient.findFirst({
      where: {
        id: input.ingredientId,
        cafeId,
        ...(input.branchId || userBranchId ? { branchId: input.branchId || userBranchId } : {}),
        isActive: true,
      },
    });

    if (!ingredient) {
      throw new AppError('Ingredient not found or inactive.', 404);
    }

    const onHand = roundQty(ingredient.onHandQty);
    const reserved = roundQty(ingredient.reservedQty);
    const available = roundQty(onHand - reserved);

    if (available < qty) {
      throw new AppError(
        `Cannot record wastage of ${qty} for "${ingredient.name}". Available stock is ${available}.`,
        409
      );
    }

    const nextOnHand = roundQty(onHand - qty);

    await updateIngredientQuantitiesCAS(tx, {
      ingredient,
      nextOnHand,
      nextReserved: reserved,
    });

    const wastage = await tx.wastageRecord.create({
      data: {
        cafeId,
        branchId: ingredient.branchId,
        ingredientId: ingredient.id,
        quantity: formatQty(qty),
        reason: input.reason,
        createdById: userId,
      },
    });

    await tx.stockMovement.create({
      data: {
        cafeId,
        branchId: ingredient.branchId,
        ingredientId: ingredient.id,
        type: 'WASTAGE',
        quantityDelta: formatQty(-qty),
        reservedDelta: '0.000',
        balanceAfter: formatQty(nextOnHand),
        reservedAfter: formatQty(reserved),
        referenceType: 'WASTAGE',
        referenceId: wastage.id,
        notes: input.reason,
        createdById: userId,
      },
    });

    return { wastage, balanceAfter: formatQty(nextOnHand) };
  });
}

export async function listStockMovements(cafeId, { branchId, ingredientId, page, limit }) {
  const where = {
    cafeId,
    ...(branchId ? { branchId } : {}),
    ...(ingredientId ? { ingredientId } : {}),
  };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.stockMovement.findMany({
      where,
      include: {
        ingredient: { select: { id: true, name: true, unit: true } },
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.stockMovement.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

// --- Order Lifecycle Inventory Engine Hooks (must run inside order $transaction) ---

export async function reserveStockForOrder(tx, { cafeId, branchId, orderId, orderItems, userId }) {
  const requirements = await calculateOrderIngredientRequirements(tx, cafeId, orderItems);
  if (requirements.size === 0) return;

  const ingredientIds = [...requirements.keys()];
  const ingredients = await tx.ingredient.findMany({
    where: { id: { in: ingredientIds }, cafeId, branchId, isActive: true },
  });

  const ingMap = new Map(ingredients.map((i) => [i.id, i]));

  for (const [ingredientId, reqQty] of requirements.entries()) {
    const ing = ingMap.get(ingredientId);
    if (!ing) {
      throw new AppError(
        `Required recipe ingredient (${ingredientId}) is missing or inactive in this branch.`,
        409
      );
    }

    const onHand = roundQty(ing.onHandQty);
    const reserved = roundQty(ing.reservedQty);
    const available = roundQty(onHand - reserved);

    if (available < reqQty) {
      throw new AppError(
        `Insufficient stock for "${ing.name}". Required: ${reqQty}, Available: ${available}.`,
        409
      );
    }

    const nextReserved = roundQty(reserved + reqQty);

    await updateIngredientQuantitiesCAS(tx, {
      ingredient: ing,
      nextOnHand: onHand,
      nextReserved,
    });

    await tx.stockReservation.create({
      data: {
        cafeId,
        branchId,
        orderId,
        ingredientId,
        quantity: formatQty(reqQty),
        status: 'RESERVED',
      },
    });

    await tx.stockMovement.create({
      data: {
        cafeId,
        branchId,
        ingredientId,
        type: 'RESERVATION',
        quantityDelta: '0.000',
        reservedDelta: formatQty(reqQty),
        balanceAfter: formatQty(onHand),
        reservedAfter: formatQty(nextReserved),
        referenceType: 'ORDER',
        referenceId: orderId,
        notes: 'Stock reserved on order acceptance',
        createdById: userId,
      },
    });
  }
}

export async function consumeReservedStockForOrder(tx, { cafeId, branchId, orderId, userId }) {
  const reservations = await tx.stockReservation.findMany({
    where: { orderId, cafeId, branchId, status: 'RESERVED' },
    include: { ingredient: true },
  });

  for (const res of reservations) {
    const claimed = await tx.stockReservation.updateMany({
      where: { id: res.id, status: 'RESERVED' },
      data: { status: 'CONSUMED' },
    });
    if (claimed.count !== 1) continue;

    const qty = roundQty(res.quantity);
    const onHand = roundQty(res.ingredient.onHandQty);
    const reserved = roundQty(res.ingredient.reservedQty);
    const nextOnHand = roundQty(Math.max(0, onHand - qty));
    const nextReserved = roundQty(Math.max(0, reserved - qty));

    await updateIngredientQuantitiesCAS(tx, {
      ingredient: res.ingredient,
      nextOnHand,
      nextReserved,
    });

    await tx.stockMovement.create({
      data: {
        cafeId,
        branchId,
        ingredientId: res.ingredientId,
        type: 'CONSUMPTION',
        quantityDelta: formatQty(-qty),
        reservedDelta: formatQty(-qty),
        balanceAfter: formatQty(nextOnHand),
        reservedAfter: formatQty(nextReserved),
        referenceType: 'ORDER',
        referenceId: orderId,
        notes: 'Actual consumption on preparation completion',
        createdById: userId,
      },
    });
  }
}

export async function releaseReservedStockForOrder(tx, { cafeId, branchId, orderId, userId, reason }) {
  const reservations = await tx.stockReservation.findMany({
    where: { orderId, cafeId, branchId, status: 'RESERVED' },
    include: { ingredient: true },
  });

  for (const res of reservations) {
    const claimed = await tx.stockReservation.updateMany({
      where: { id: res.id, status: 'RESERVED' },
      data: { status: 'RELEASED' },
    });
    if (claimed.count !== 1) continue;

    const qty = roundQty(res.quantity);
    const onHand = roundQty(res.ingredient.onHandQty);
    const reserved = roundQty(res.ingredient.reservedQty);
    const nextReserved = roundQty(Math.max(0, reserved - qty));

    await updateIngredientQuantitiesCAS(tx, {
      ingredient: res.ingredient,
      nextOnHand: onHand,
      nextReserved,
    });

    await tx.stockMovement.create({
      data: {
        cafeId,
        branchId,
        ingredientId: res.ingredientId,
        type: 'RELEASE',
        quantityDelta: '0.000',
        reservedDelta: formatQty(-qty),
        balanceAfter: formatQty(onHand),
        reservedAfter: formatQty(nextReserved),
        referenceType: 'ORDER',
        referenceId: orderId,
        notes: reason || 'Reservation released on pre-prep cancellation',
        createdById: userId,
      },
    });
  }
}

export async function recordPostPrepCancellationWastage(
  tx,
  { cafeId, branchId, orderId, userId, reason }
) {
  const reservations = await tx.stockReservation.findMany({
    where: { orderId, cafeId, branchId, status: { in: ['RESERVED', 'CONSUMED'] } },
    include: { ingredient: true },
  });

  for (const res of reservations) {
    const qty = roundQty(res.quantity);

    if (res.status === 'RESERVED') {
      const claimed = await tx.stockReservation.updateMany({
        where: { id: res.id, status: 'RESERVED' },
        data: { status: 'CONSUMED' },
      });
      if (claimed.count !== 1) continue;

      const onHand = roundQty(res.ingredient.onHandQty);
      const reserved = roundQty(res.ingredient.reservedQty);
      const nextOnHand = roundQty(Math.max(0, onHand - qty));
      const nextReserved = roundQty(Math.max(0, reserved - qty));

      await updateIngredientQuantitiesCAS(tx, {
        ingredient: res.ingredient,
        nextOnHand,
        nextReserved,
      });

      await tx.stockMovement.create({
        data: {
          cafeId,
          branchId,
          ingredientId: res.ingredientId,
          type: 'WASTAGE',
          quantityDelta: formatQty(-qty),
          reservedDelta: formatQty(-qty),
          balanceAfter: formatQty(nextOnHand),
          reservedAfter: formatQty(nextReserved),
          referenceType: 'ORDER',
          referenceId: orderId,
          notes: reason || 'Post-prep order cancellation wastage',
          createdById: userId,
        },
      });
    }

    await tx.wastageRecord.create({
      data: {
        cafeId,
        branchId,
        ingredientId: res.ingredientId,
        orderId,
        quantity: formatQty(qty),
        reason: reason || 'Post-prep order cancellation wastage',
        createdById: userId,
      },
    });
  }
}

