import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

export async function listSuppliers(cafeId) {
  return prisma.supplier.findMany({
    where: { cafeId, isActive: true },
    orderBy: { name: 'asc' },
  });
}

export async function createSupplier(cafeId, input) {
  return prisma.supplier.create({
    data: {
      cafeId,
      name: input.name,
      contactName: input.contactName ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      gstin: input.gstin ?? null,
      address: input.address ?? null,
    },
  });
}

export async function updateSupplier(cafeId, supplierId, input) {
  const existing = await prisma.supplier.findFirst({
    where: { id: supplierId, cafeId },
    select: { id: true },
  });
  if (!existing) throw new AppError('Supplier not found.', 404);

  return prisma.supplier.update({ where: { id: supplierId }, data: input });
}

