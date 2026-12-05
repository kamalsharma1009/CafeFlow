import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

export async function listTables(cafeId, { branchId, includeInactive = false } = {}) {
  return prisma.diningTable.findMany({
    where: {
      cafeId,
      ...(branchId ? { branchId } : {}),
      ...(includeInactive ? {} : { isActive: true }),
    },
    include: {
      branch: { select: { id: true, name: true, code: true } },
      qrCodes: { where: { isActive: true }, select: { id: true, token: true, type: true } },
    },
    orderBy: { tableNumber: 'asc' },
  });
}

export async function getTableById(cafeId, tableId) {
  const table = await prisma.diningTable.findFirst({
    where: { id: tableId, cafeId },
    include: {
      branch: { select: { id: true, name: true, code: true } },
      qrCodes: true,
    },
  });

  if (!table) {
    throw new AppError('Dining table not found.', 404);
  }

  return table;
}

export async function createTable({ cafeId, userBranchId, input }) {
  const targetBranchId = input.branchId || userBranchId;
  if (!targetBranchId) {
    throw new AppError('branchId is required to create a dining table.', 400);
  }

  const branch = await prisma.branch.findFirst({
    where: { id: targetBranchId, cafeId, isActive: true },
    select: { id: true },
  });
  if (!branch) {
    throw new AppError('Branch not found or inactive for this cafe.', 404);
  }

  const existing = await prisma.diningTable.findFirst({
    where: { branchId: branch.id, tableNumber: input.tableNumber },
    select: { id: true },
  });
  if (existing) {
    throw new AppError(`Table "${input.tableNumber}" already exists in this branch.`, 409);
  }

  return prisma.diningTable.create({
    data: {
      cafeId,
      branchId: branch.id,
      tableNumber: input.tableNumber,
      capacity: input.capacity,
      status: input.status,
      isActive: true,
    },
  });
}

export async function updateTable(cafeId, tableId, input) {
  const existing = await prisma.diningTable.findFirst({
    where: { id: tableId, cafeId },
    select: { id: true, branchId: true },
  });

  if (!existing) {
    throw new AppError('Dining table not found.', 404);
  }

  if (input.tableNumber) {
    const duplicate = await prisma.diningTable.findFirst({
      where: {
        branchId: existing.branchId,
        id: { not: tableId },
        tableNumber: input.tableNumber,
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new AppError(`Table "${input.tableNumber}" already exists in this branch.`, 409);
    }
  }

  return prisma.diningTable.update({
    where: { id: tableId },
    data: input,
  });
}

export async function deactivateTable(cafeId, tableId) {
  const existing = await prisma.diningTable.findFirst({
    where: { id: tableId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Dining table not found.', 404);
  }

  return prisma.diningTable.update({
    where: { id: tableId },
    data: { isActive: false },
  });
}

