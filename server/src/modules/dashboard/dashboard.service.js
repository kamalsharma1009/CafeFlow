import { prisma } from '../../config/prisma.js';

export async function getDashboardSummary(cafeId, { branchId, date } = {}) {
  const targetDate = date ? new Date(`${date}T00:00:00.000Z`) : new Date();
  const startOfDay = new Date(targetDate);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(startOfDay);
  endOfDay.setUTCDate(endOfDay.getUTCDate() + 1);

  const branchFilter = branchId ? { branchId } : {};
  const dateFilter = { gte: startOfDay, lt: endOfDay };

  const [orders, paymentsAgg, ingredients, activeTablesCount] = await Promise.all([
    prisma.order.findMany({
      where: { cafeId, ...branchFilter, createdAt: dateFilter },
      select: { status: true, paymentStatus: true, totalAmount: true, paidAmount: true },
    }),
    prisma.payment.aggregate({
      where: { cafeId, ...branchFilter, status: 'SUCCEEDED', paidAt: dateFilter },
      _sum: { amount: true },
    }),
    prisma.ingredient.findMany({
      where: { cafeId, ...branchFilter, isActive: true },
      select: { onHandQty: true, reservedQty: true, reorderLevel: true },
    }),
    prisma.diningTable.count({
      where: { cafeId, ...branchFilter, isActive: true },
    }),
  ]);

  let completedOrders = 0;
  let activeOrders = 0;
  let cancelledOrRejectedOrders = 0;
  let grossRevenue = 0;

  for (const o of orders) {
    if (o.status === 'COMPLETED') {
      completedOrders += 1;
      grossRevenue += Number(o.totalAmount);
    } else if (o.status === 'CANCELLED' || o.status === 'REJECTED') {
      cancelledOrRejectedOrders += 1;
    } else {
      activeOrders += 1;
      grossRevenue += Number(o.totalAmount);
    }
  }

  const lowStockCount = ingredients.filter(
    (i) => Number(i.onHandQty) - Number(i.reservedQty) <= Number(i.reorderLevel)
  ).length;

  return {
    date: startOfDay.toISOString().slice(0, 10),
    totalOrders: orders.length,
    completedOrders,
    activeOrders,
    cancelledOrRejectedOrders,
    grossRevenue: grossRevenue.toFixed(2),
    collectedPayments: Number(paymentsAgg._sum?.amount || 0).toFixed(2),
    lowStockIngredientsCount: lowStockCount,
    activeTablesCount,
  };
}

