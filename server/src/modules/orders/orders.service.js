import crypto from 'node:crypto';
import { prisma } from '../../config/prisma.js';
import { emitOrderCreated, emitOrderStatusUpdated } from '../../sockets/index.js';
import { AppError } from '../../utils/appError.js';
import {
  consumeReservedStockForOrder,
  recordPostPrepCancellationWastage,
  releaseReservedStockForOrder,
  reserveStockForOrder,
} from '../inventory/inventory.service.js';

const ALLOWED_TRANSITIONS = {
  PENDING: ['ACCEPTED', 'REJECTED', 'CANCELLED'],
  ACCEPTED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['READY', 'CANCELLED'],
  READY: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  REJECTED: [],
  CANCELLED: [],
};

function toPaise(decimalValue) {
  return Math.round(Number(decimalValue) * 100);
}

function paiseToFixed(paise) {
  return (paise / 100).toFixed(2);
}

function generateOrderNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `ORD-${datePart}-${randomPart}`;
}

/**
 * Central Order Creation Engine (used by POS, QR, and Online channels).
 * Computes all prices, add-ons, and taxes strictly from database records.
 */
export async function createOrder({ cafeId, userId = null, userBranchId = null, input }) {
  if (input.idempotencyKey) {
    const existing = await prisma.order.findFirst({
      where: { cafeId, idempotencyKey: input.idempotencyKey },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        payments: true,
      },
    });
    if (existing) {
      return { order: existing, isIdempotentReplay: true };
    }
  }

  const targetBranchId = input.branchId || userBranchId;
  if (!targetBranchId) {
    throw new AppError('branchId is required to create an order.', 400);
  }

  const [cafe, branch] = await Promise.all([
    prisma.cafe.findUnique({
      where: { id: cafeId },
      select: { id: true, taxMode: true, isActive: true },
    }),
    prisma.branch.findFirst({
      where: { id: targetBranchId, cafeId, isActive: true },
      select: { id: true },
    }),
  ]);

  if (!cafe || !cafe.isActive) {
    throw new AppError('Cafe is not active.', 403);
  }
  if (!branch) {
    throw new AppError('Branch not found or inactive for this cafe.', 404);
  }

  if (input.tableId) {
    const table = await prisma.diningTable.findFirst({
      where: { id: input.tableId, branchId: branch.id, cafeId, isActive: true },
      select: { id: true },
    });
    if (!table) {
      throw new AppError('Dining table not found or inactive for this branch.', 404);
    }
  }

  const productIds = [...new Set(input.items.map((item) => item.productId))];
  const allAddonIds = [...new Set(input.items.flatMap((item) => item.addonIds || []))];

  const [products, addons] = await Promise.all([
    prisma.product.findMany({
      where: { id: { in: productIds }, cafeId, isActive: true, isAvailable: true },
      include: {
        variants: { where: { isAvailable: true } },
      },
    }),
    allAddonIds.length > 0
      ? prisma.addon.findMany({
          where: { id: { in: allAddonIds }, cafeId, isActive: true, isAvailable: true },
        })
      : [],
  ]);

  const productMap = new Map(products.map((p) => [p.id, p]));
  const addonMap = new Map(addons.map((a) => [a.id, a]));

  let subtotalPaise = 0;
  let taxPaise = 0;
  const computedItems = [];

  for (const item of input.items) {
    const product = productMap.get(item.productId);
    if (!product) {
      throw new AppError(`Product ${item.productId} is unavailable or not found.`, 404);
    }

    let variant = null;
    if (item.variantId) {
      variant = product.variants.find((v) => v.id === item.variantId) || null;
      if (!variant) {
        throw new AppError(
          `Variant ${item.variantId} is unavailable or does not belong to product ${product.name}.`,
          400
        );
      }
    }

    const itemAddons = [];
    let addonsPerUnitPaise = 0;
    for (const addonId of item.addonIds || []) {
      const addon = addonMap.get(addonId);
      if (!addon) {
        throw new AppError(`Addon ${addonId} is unavailable or not found.`, 404);
      }
      if (addon.productId && addon.productId !== product.id) {
        throw new AppError(
          `Addon "${addon.name}" is not applicable to product "${product.name}".`,
          400
        );
      }
      const addonPaise = toPaise(addon.price);
      addonsPerUnitPaise += addonPaise;
      itemAddons.push({
        id: addon.id,
        name: addon.name,
        price: paiseToFixed(addonPaise),
      });
    }

    const unitPaise = variant ? toPaise(variant.price) : toPaise(product.basePrice);
    const lineSubtotalPaise = (unitPaise + addonsPerUnitPaise) * item.quantity;
    const effectiveTaxRate = cafe.taxMode === 'NO_GST' ? 0 : Number(product.taxRate);
    const lineTaxPaise = Math.round((lineSubtotalPaise * effectiveTaxRate) / 100);
    const lineTotalPaise = lineSubtotalPaise + lineTaxPaise;

    subtotalPaise += lineSubtotalPaise;
    taxPaise += lineTaxPaise;

    computedItems.push({
      productId: product.id,
      variantId: variant ? variant.id : null,
      productName: product.name,
      variantName: variant ? variant.name : null,
      unitPrice: paiseToFixed(unitPaise),
      taxRate: effectiveTaxRate.toFixed(2),
      quantity: item.quantity,
      addonsSnapshot: itemAddons,
      addonsTotal: paiseToFixed(addonsPerUnitPaise * item.quantity),
      lineSubtotal: paiseToFixed(lineSubtotalPaise),
      lineTax: paiseToFixed(lineTaxPaise),
      lineTotal: paiseToFixed(lineTotalPaise),
      notes: item.notes ?? null,
    });
  }

  const totalPaise = subtotalPaise + taxPaise;

  const order = await prisma.$transaction(async (tx) => {
    let resolvedCustomerId = null;

    if (input.customerPhone || input.customerName) {
      const cleanPhone = input.customerPhone?.trim() || null;
      const cleanName = input.customerName?.trim() || null;
      const orderTotalStr = paiseToFixed(totalPaise);

      if (cleanPhone) {
        const existingCustomer = await tx.customer.findFirst({
          where: { cafeId, phone: cleanPhone },
          select: { id: true },
        });

        if (existingCustomer) {
          await tx.customer.update({
            where: { id: existingCustomer.id },
            data: {
              totalOrders: { increment: 1 },
              totalSpent: { increment: Number(orderTotalStr) },
              lastOrderAt: new Date(),
              ...(cleanName ? { fullName: cleanName } : {}),
            },
          });
          resolvedCustomerId = existingCustomer.id;
        } else {
          const newCustomer = await tx.customer.create({
            data: {
              cafeId,
              fullName: cleanName || 'Walk-in Guest',
              phone: cleanPhone,
              totalOrders: 1,
              totalSpent: orderTotalStr,
              lastOrderAt: new Date(),
            },
            select: { id: true },
          });
          resolvedCustomerId = newCustomer.id;
        }
      } else if (cleanName) {
        const newCustomer = await tx.customer.create({
          data: {
            cafeId,
            fullName: cleanName,
            phone: null,
            totalOrders: 1,
            totalSpent: orderTotalStr,
            lastOrderAt: new Date(),
          },
          select: { id: true },
        });
        resolvedCustomerId = newCustomer.id;
      }
    }

    const created = await tx.order.create({
      data: {
        cafeId,
        branchId: branch.id,
        orderNumber: generateOrderNumber(),
        source: input.source,
        type: input.type,
        status: 'PENDING',
        paymentStatus: 'PENDING',
        idempotencyKey: input.idempotencyKey ?? null,
        subtotalAmount: paiseToFixed(subtotalPaise),
        discountAmount: '0.00',
        taxAmount: paiseToFixed(taxPaise),
        totalAmount: paiseToFixed(totalPaise),
        paidAmount: '0.00',
        customerName: input.customerName ?? null,
        customerPhone: input.customerPhone ?? null,
        customerId: resolvedCustomerId,
        tableId: input.tableId ?? null,
        qrCodeId: input.qrCodeId ?? null,
        notes: input.notes ?? null,
        createdById: userId,
        items: {
          create: computedItems,
        },
        statusHistory: {
          create: {
            fromStatus: null,
            toStatus: 'PENDING',
            changedById: userId,
            reason: `Order created via ${input.source}`,
          },
        },
      },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
        payments: true,
      },
    });

    return created;
  });

  emitOrderCreated(order);

  return { order, isIdempotentReplay: false };
}

export async function listOrders(cafeId, query) {
  const { branchId, status, paymentStatus, source, type, page, limit } = query;
  const where = {
    cafeId,
    ...(branchId ? { branchId } : {}),
    ...(status ? { status } : {}),
    ...(paymentStatus ? { paymentStatus } : {}),
    ...(source ? { source } : {}),
    ...(type ? { type } : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: {
        branch: { select: { id: true, name: true, code: true } },
        items: true,
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.order.count({ where }),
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

export async function getOrderById(cafeId, orderId) {
  const order = await prisma.order.findFirst({
    where: { id: orderId, cafeId },
    include: {
      branch: { select: { id: true, name: true, code: true } },
      items: true,
      statusHistory: { orderBy: { createdAt: 'asc' } },
      payments: { orderBy: { createdAt: 'asc' } },
      refunds: { orderBy: { createdAt: 'asc' } },
    },
  });

  if (!order) {
    throw new AppError('Order not found.', 404);
  }

  return order;
}

export async function transitionOrderStatus({ cafeId, orderId, userId, toStatus, reason = null }) {
  const { updatedOrder, fromStatus } = await prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: orderId, cafeId },
      select: {
        id: true,
        branchId: true,
        status: true,
        items: {
          select: { productId: true, variantId: true, quantity: true },
        },
      },
    });

    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    const allowed = ALLOWED_TRANSITIONS[order.status] || [];
    if (!allowed.includes(toStatus)) {
      throw new AppError(
        `Invalid order status transition from ${order.status} to ${toStatus}.`,
        409
      );
    }

    // Inventory Engine Lifecycle Hooks (inside the same ACID transaction)
    if (order.status === 'PENDING' && toStatus === 'ACCEPTED') {
      await reserveStockForOrder(tx, {
        cafeId,
        branchId: order.branchId,
        orderId: order.id,
        orderItems: order.items,
        userId,
      });
    } else if (order.status === 'PREPARING' && toStatus === 'READY') {
      await consumeReservedStockForOrder(tx, {
        cafeId,
        branchId: order.branchId,
        orderId: order.id,
        userId,
      });
    } else if (order.status === 'ACCEPTED' && toStatus === 'CANCELLED') {
      await releaseReservedStockForOrder(tx, {
        cafeId,
        branchId: order.branchId,
        orderId: order.id,
        userId,
        reason,
      });
    } else if (
      (order.status === 'PREPARING' || order.status === 'READY') &&
      toStatus === 'CANCELLED'
    ) {
      await recordPostPrepCancellationWastage(tx, {
        cafeId,
        branchId: order.branchId,
        orderId: order.id,
        userId,
        reason,
      });
    }

    const updated = await tx.order.updateMany({
      where: { id: order.id, cafeId, status: order.status },
      data: { status: toStatus },
    });

    if (updated.count !== 1) {
      throw new AppError('Order status changed concurrently. Please retry.', 409);
    }

    await tx.orderStatusHistory.create({
      data: {
        cafeId,
        orderId: order.id,
        fromStatus: order.status,
        toStatus,
        changedById: userId,
        reason,
      },
    });

    const refreshed = await tx.order.findFirst({
      where: { id: order.id, cafeId },
      include: {
        items: true,
        statusHistory: { orderBy: { createdAt: 'asc' } },
      },
    });

    return { updatedOrder: refreshed, fromStatus: order.status };
  });

  emitOrderStatusUpdated(updatedOrder, fromStatus);

  return updatedOrder;
}

