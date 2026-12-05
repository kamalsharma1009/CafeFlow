import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

export async function listBranches(cafeId) {
  return prisma.branch.findMany({
    where: { cafeId },
    orderBy: [{ isMain: 'desc' }, { createdAt: 'asc' }],
  });
}

export async function getBranchById(cafeId, branchId) {
  const branch = await prisma.branch.findFirst({
    where: { id: branchId, cafeId },
  });

  if (!branch) {
    throw new AppError('Branch not found.', 404);
  }

  return branch;
}

export async function createBranch(cafeId, input) {
  const existingCode = await prisma.branch.findFirst({
    where: { cafeId, code: input.code },
    select: { id: true },
  });

  if (existingCode) {
    throw new AppError(`Branch code "${input.code}" is already in use for this cafe.`, 409);
  }

  return prisma.branch.create({
    data: {
      cafeId,
      name: input.name,
      code: input.code,
      phone: input.phone ?? null,
      address: input.address ?? null,
      city: input.city ?? null,
      state: input.state ?? null,
      pincode: input.pincode ?? null,
      isMain: false,
      isActive: true,
    },
  });
}

export async function updateBranch(cafeId, branchId, input) {
  const branch = await prisma.branch.findFirst({
    where: { id: branchId, cafeId },
  });

  if (!branch) {
    throw new AppError('Branch not found.', 404);
  }

  if (branch.isMain && input.isActive === false) {
    throw new AppError('The main branch cannot be deactivated.', 400);
  }

  return prisma.branch.update({
    where: { id: branch.id },
    data: input,
  });
}
