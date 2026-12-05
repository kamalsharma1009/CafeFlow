import crypto from 'node:crypto';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

function roundQty(val) {
  return Number(Number(val).toFixed(3));
}

function formatQty(val) {
  return roundQty(val).toFixed(3);
}

function genCode(prefix) {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  return `${prefix}-${datePart}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}

export async function listPurchaseOrders(cafeId, branchId = undefined) {
  return prisma.purchaseOrder.findMany({
    where: { cafeId, ...(branchId ? { branchId } : {}) },
    include: {
      supplier: { select: { id: true, name: true } },
      items: { include: { ingredient: { select: { id: true, name: true, unit: true } } } },
      goodsReceipts: true,
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createPurchaseOrder({ cafeId, userId, userBranchId, input }) {
  const targetBranchId = input.branchId || userBranchId;
  if (!targetBranchId) throw new AppError('branchId is required.', 400);

  return prisma.$transaction(async (tx) => {
    const [branch, supplier] = await Promise.all([
      tx.branch.findFirst({ where: { id: targetBranchId, cafeId, isActive: true }, select: { id: true } }),
      tx.supplier.findFirst({ where: { id: input.supplierId, cafeId, isActive: true }, select: { id: true } }),
    ]);
    if (!branch) throw new AppError('Branch not found or inactive.', 404);
    if (!supplier) throw new AppError('Supplier not found or inactive.', 404);

    const ingredientIds = [...new Set(input.items.map((i) => i.ingredientId))];
    const ingredients = await tx.ingredient.findMany({
      where: { id: { in: ingredientIds }, cafeId, branchId: branch.id, isActive: true },
      select: { id: true },
    });
    if (ingredients.length !== ingredientIds.length) {
      throw new AppError('One or more ingredients were not found in this branch.', 404);
    }

    let totalPaise = 0;
    const itemsData = input.items.map((item) => {
      const qty = roundQty(item.orderedQty);
      const unitPaise = Math.round(Number(item.unitCost) * 100);
      const linePaise = Math.round(qty * unitPaise);
      totalPaise += linePaise;

      return {
        cafeId,
        ingredientId: item.ingredientId,
        orderedQty: formatQty(qty),
        receivedQty: '0.000',
        unitCost: (unitPaise / 100).toFixed(2),
        lineTotal: (linePaise / 100).toFixed(2),
      };
    });

    return tx.purchaseOrder.create({
      data: {
        cafeId,
        branchId: branch.id,
        supplierId: supplier.id,
        poNumber: genCode('PO'),
        status: 'ORDERED',
        totalAmount: (totalPaise / 100).toFixed(2),
        notes: input.notes ?? null,
        orderedAt: new Date(),
        createdById: userId,
        items: { create: itemsData },
      },
      include: { items: true, supplier: true },
    });
  });
}

/**
 * Receive goods against a Purchase Order and atomically increase ingredient stock.
 */
export async function receiveGoods({ cafeId, poId, userId, input }) {
  return prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findFirst({
      where: { id: poId, cafeId },
      include: { items: true },
    });
    if (!po) throw new AppError('Purchase order not found.', 404);
    if (po.status === 'CANCELLED' || po.status === 'RECEIVED') {
      throw new AppError(`Cannot receive goods for a ${po.status.toLowerCase()} PO.`, 409);
    }

    const poItemMap = new Map(po.items.map((i) => [i.ingredientId, i]));

    for (const rec of input.items) {
      const poItem = poItemMap.get(rec.ingredientId);
      if (!poItem) {
        throw new AppError(`Ingredient ${rec.ingredientId} is not part of this PO.`, 400);
      }

      const addQty = roundQty(rec.receivedQty);
      const nextReceived = roundQty(Number(poItem.receivedQty) + addQty);
      if (nextReceived > roundQty(poItem.orderedQty)) {
        throw new AppError('Received quantity cannot exceed ordered quantity.', 409);
      }

      const ing = await tx.ingredient.findFirst({
        where: { id: rec.ingredientId, cafeId, branchId: po.branchId },
      });
      if (!ing) throw new AppError('Ingredient not found.', 404);

      const nextOnHand = roundQty(Number(ing.onHandQty) + addQty);
      const cas = await tx.ingredient.updateMany({
        where: {
          id: ing.id,
          cafeId,
          branchId: po.branchId,
          onHandQty: ing.onHandQty,
          reservedQty: ing.reservedQty,
        },
        data: {
          onHandQty: formatQty(nextOnHand),
          costPerUnit: poItem.unitCost,
        },
      });
      if (cas.count !== 1) {
        throw new AppError(`Concurrent stock update detected for "${ing.name}". Please retry.`, 409);
      }

      await tx.purchaseItem.update({
        where: { id: poItem.id },
        data: { receivedQty: formatQty(nextReceived) },
      });

      await tx.stockMovement.create({
        data: {
          cafeId,
          branchId: po.branchId,
          ingredientId: ing.id,
          type: 'PURCHASE',
          quantityDelta: formatQty(addQty),
          reservedDelta: '0.000',
          balanceAfter: formatQty(nextOnHand),
          reservedAfter: formatQty(ing.reservedQty),
          referenceType: 'PURCHASE_ORDER',
          referenceId: po.id,
          notes: `Goods received for ${po.poNumber}`,
          createdById: userId,
        },
      });

      poItem.receivedQty = formatQty(nextReceived);
    }

    const allReceived = po.items.every(
      (i) => roundQty(i.receivedQty) >= roundQty(i.orderedQty)
    );
    const nextStatus = allReceived ? 'RECEIVED' : 'PARTIALLY_RECEIVED';

    const receipt = await tx.goodsReceipt.create({
      data: {
        cafeId,
        branchId: po.branchId,
        purchaseOrderId: po.id,
        receiptNumber: genCode('GRN'),
        notes: input.notes ?? null,
        receivedById: userId,
      },
    });

    const updatedPo = await tx.purchaseOrder.update({
      where: { id: po.id },
      data: {
        status: nextStatus,
        ...(allReceived ? { receivedAt: new Date() } : {}),
      },
      include: { items: true, goodsReceipts: true },
    });

    return { purchaseOrder: updatedPo, goodsReceipt: receipt };
  });
}

