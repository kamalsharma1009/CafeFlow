import crypto from 'node:crypto';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';
import * as ordersService from '../orders/orders.service.js';
import * as productsService from '../products/products.service.js';

function generateQrToken() {
  // 32 bytes = 256 bits of entropy, URL-safe base64url
  return crypto.randomBytes(32).toString('base64url');
}

export async function listQrCodes(cafeId, { branchId, type } = {}) {
  return prisma.qrCode.findMany({
    where: {
      cafeId,
      ...(branchId ? { branchId } : {}),
      ...(type ? { type } : {}),
    },
    include: {
      branch: { select: { id: true, name: true, code: true } },
      table: { select: { id: true, tableNumber: true, capacity: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createQrCode({ cafeId, userBranchId, input }) {
  const targetBranchId = input.branchId || userBranchId;
  if (!targetBranchId) {
    throw new AppError('branchId is required to create a QR code.', 400);
  }

  const branch = await prisma.branch.findFirst({
    where: { id: targetBranchId, cafeId, isActive: true },
    select: { id: true },
  });
  if (!branch) {
    throw new AppError('Branch not found or inactive for this cafe.', 404);
  }

  if (input.type === 'TABLE') {
    const table = await prisma.diningTable.findFirst({
      where: { id: input.tableId, branchId: branch.id, cafeId, isActive: true },
      select: { id: true, tableNumber: true },
    });
    if (!table) {
      throw new AppError('Dining table not found or inactive for this branch.', 404);
    }
  }

  return prisma.qrCode.create({
    data: {
      cafeId,
      branchId: branch.id,
      tableId: input.type === 'TABLE' ? input.tableId : null,
      token: generateQrToken(),
      type: input.type,
      label: input.label ?? null,
      isActive: true,
    },
    include: {
      branch: { select: { id: true, name: true, code: true } },
      table: { select: { id: true, tableNumber: true } },
    },
  });
}

export async function updateQrCode(cafeId, qrId, input) {
  const existing = await prisma.qrCode.findFirst({
    where: { id: qrId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('QR code not found.', 404);
  }

  return prisma.qrCode.update({
    where: { id: qrId },
    data: input,
  });
}

export async function rotateQrToken(cafeId, qrId) {
  const existing = await prisma.qrCode.findFirst({
    where: { id: qrId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('QR code not found.', 404);
  }

  return prisma.qrCode.update({
    where: { id: qrId },
    data: { token: generateQrToken() },
  });
}

async function resolveActiveQrContext(token) {
  const qr = await prisma.qrCode.findUnique({
    where: { token },
    include: {
      cafe: { select: { id: true, name: true, slug: true, currency: true, isActive: true } },
      branch: { select: { id: true, name: true, code: true, isActive: true } },
      table: { select: { id: true, tableNumber: true, capacity: true, isActive: true } },
    },
  });

  if (!qr || !qr.isActive || !qr.cafe?.isActive || !qr.branch?.isActive) {
    throw new AppError('QR code is invalid or inactive.', 404);
  }

  if (qr.type === 'TABLE' && (!qr.table || !qr.table.isActive)) {
    throw new AppError('Table associated with this QR code is inactive.', 404);
  }

  return qr;
}

export async function getPublicMenuByQrToken(token) {
  const qr = await resolveActiveQrContext(token);

  await prisma.qrCode.update({
    where: { id: qr.id },
    data: { lastScannedAt: new Date() },
  });

  const menu = await productsService.getActiveMenu(qr.cafeId);

  return {
    cafe: {
      name: qr.cafe.name,
      slug: qr.cafe.slug,
      currency: qr.cafe.currency,
    },
    branch: {
      id: qr.branch.id,
      name: qr.branch.name,
    },
    table: qr.table
      ? {
          id: qr.table.id,
          tableNumber: qr.table.tableNumber,
        }
      : null,
    qrType: qr.type,
    menu,
  };
}

export async function createGuestOrderByQrToken(token, input) {
  const qr = await resolveActiveQrContext(token);

  const orderType = qr.type === 'TABLE' ? 'DINE_IN' : input.type || 'TAKEAWAY';

  return ordersService.createOrder({
    cafeId: qr.cafeId,
    userId: null,
    userBranchId: qr.branchId,
    input: {
      branchId: qr.branchId,
      tableId: qr.tableId,
      qrCodeId: qr.id,
      source: 'QR',
      type: orderType,
      idempotencyKey: input.idempotencyKey,
      customerName: input.customerName,
      customerPhone: input.customerPhone,
      notes: input.notes,
      items: input.items,
    },
  });
}

export async function getGuestOrderStatus(token, orderId) {
  const qr = await resolveActiveQrContext(token);

  const order = await prisma.order.findFirst({
    where: {
      id: orderId,
      cafeId: qr.cafeId,
      qrCodeId: qr.id,
    },
    select: {
      id: true,
      orderNumber: true,
      type: true,
      status: true,
      paymentStatus: true,
      subtotalAmount: true,
      taxAmount: true,
      totalAmount: true,
      createdAt: true,
      items: {
        select: {
          productName: true,
          variantName: true,
          quantity: true,
          lineTotal: true,
        },
      },
    },
  });

  if (!order) {
    throw new AppError('Order not found for this QR session.', 404);
  }

  return order;
}

