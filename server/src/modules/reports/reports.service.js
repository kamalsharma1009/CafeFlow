import { prisma } from '../../config/prisma.js';

function buildDateRange({ from, to }) {
  const end = to ? new Date(`${to}T23:59:59.999Z`) : new Date();
  const start = from
    ? new Date(`${from}T00:00:00.000Z`)
    : new Date(end.getTime() - 30 * 24 * 60 * 60 * 1000);
  return { gte: start, lte: end };
}

export async function getSalesReport(cafeId, { branchId, from, to } = {}) {
  const createdAt = buildDateRange({ from, to });
  const where = {
    cafeId,
    ...(branchId ? { branchId } : {}),
    createdAt,
  };

  const [orders, payments] = await Promise.all([
    prisma.order.findMany({
      where,
      select: {
        source: true,
        type: true,
        status: true,
        subtotalAmount: true,
        taxAmount: true,
        totalAmount: true,
      },
    }),
    prisma.payment.findMany({
      where: {
        cafeId,
        ...(branchId ? { branchId } : {}),
        status: 'SUCCEEDED',
        paidAt: createdAt,
      },
      select: { method: true, amount: true },
    }),
  ]);

  const bySource = {};
  const byType = {};
  let netSales = 0;
  let totalTax = 0;

  for (const o of orders) {
    if (o.status === 'CANCELLED' || o.status === 'REJECTED') continue;

    netSales += Number(o.subtotalAmount);
    totalTax += Number(o.taxAmount);

    bySource[o.source] = (bySource[o.source] || 0) + Number(o.totalAmount);
    byType[o.type] = (byType[o.type] || 0) + Number(o.totalAmount);
  }

  const byPaymentMethod = {};
  for (const p of payments) {
    byPaymentMethod[p.method] = (byPaymentMethod[p.method] || 0) + Number(p.amount);
  }

  return {
    range: { from: createdAt.gte.toISOString(), to: createdAt.lte.toISOString() },
    orderCount: orders.length,
    netSales: netSales.toFixed(2),
    totalTax: totalTax.toFixed(2),
    grossSales: (netSales + totalTax).toFixed(2),
    bySource,
    byType,
    byPaymentMethod,
  };
}

export async function getTopProductsReport(cafeId, { branchId, from, to, limit = 10 } = {}) {
  const createdAt = buildDateRange({ from, to });

  const items = await prisma.orderItem.findMany({
    where: {
      cafeId,
      order: {
        ...(branchId ? { branchId } : {}),
        status: { notIn: ['CANCELLED', 'REJECTED'] },
        createdAt,
      },
    },
    select: {
      productId: true,
      productName: true,
      quantity: true,
      lineTotal: true,
    },
  });

  const map = new Map();
  for (const item of items) {
    const existing = map.get(item.productId) || {
      productId: item.productId,
      productName: item.productName,
      quantitySold: 0,
      revenue: 0,
    };
    existing.quantitySold += item.quantity;
    existing.revenue += Number(item.lineTotal);
    map.set(item.productId, existing);
  }

  return [...map.values()]
    .sort((a, b) => b.quantitySold - a.quantitySold)
    .slice(0, limit)
    .map((entry) => ({
      ...entry,
      revenue: entry.revenue.toFixed(2),
    }));
}

