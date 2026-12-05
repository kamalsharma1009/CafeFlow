import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';
import * as ordersService from '../orders/orders.service.js';

const DEFAULT_KDS_STATUSES = ['PENDING', 'ACCEPTED', 'PREPARING', 'READY'];

/**
 * List active kitchen orders FIFO (oldest first) for a branch or cafe.
 */
export async function listKitchenOrders({ cafeId, userBranchId, query }) {
  const targetBranchId = query.branchId || userBranchId;

  if (targetBranchId) {
    const branch = await prisma.branch.findFirst({
      where: { id: targetBranchId, cafeId, isActive: true },
      select: { id: true },
    });
    if (!branch) {
      throw new AppError('Branch not found or inactive for this cafe.', 404);
    }
  }

  return prisma.order.findMany({
    where: {
      cafeId,
      ...(targetBranchId ? { branchId: targetBranchId } : {}),
      status: query.status ? query.status : { in: DEFAULT_KDS_STATUSES },
    },
    include: {
      branch: { select: { id: true, name: true, code: true } },
      table: { select: { id: true, tableNumber: true } },
      items: {
        select: {
          id: true,
          productName: true,
          variantName: true,
          quantity: true,
          addonsSnapshot: true,
          notes: true,
        },
      },
    },
    orderBy: { createdAt: 'asc' },
  });
}

export async function acceptOrder({ cafeId, orderId, userId, reason }) {
  return ordersService.transitionOrderStatus({
    cafeId,
    orderId,
    userId,
    toStatus: 'ACCEPTED',
    reason: reason ?? 'Accepted by kitchen',
  });
}

export async function startPreparingOrder({ cafeId, orderId, userId, reason }) {
  return ordersService.transitionOrderStatus({
    cafeId,
    orderId,
    userId,
    toStatus: 'PREPARING',
    reason: reason ?? 'Preparation started',
  });
}

export async function markOrderReady({ cafeId, orderId, userId, reason }) {
  return ordersService.transitionOrderStatus({
    cafeId,
    orderId,
    userId,
    toStatus: 'READY',
    reason: reason ?? 'Order ready for pickup/serving',
  });
}

export async function completeOrder({ cafeId, orderId, userId, reason }) {
  return ordersService.transitionOrderStatus({
    cafeId,
    orderId,
    userId,
    toStatus: 'COMPLETED',
    reason: reason ?? 'Order completed',
  });
}

export async function rejectOrder({ cafeId, orderId, userId, reason }) {
  return ordersService.transitionOrderStatus({
    cafeId,
    orderId,
    userId,
    toStatus: 'REJECTED',
    reason: reason ?? 'Rejected by kitchen',
  });
}

