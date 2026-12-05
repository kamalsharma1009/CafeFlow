import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

export async function listCategories(cafeId, { includeInactive = false } = {}) {
  return prisma.category.findMany({
    where: {
      cafeId,
      ...(includeInactive ? {} : { isActive: true }),
    },
    include: {
      _count: {
        select: { products: true },
      },
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });
}

export async function getCategoryById(cafeId, categoryId) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, cafeId },
    include: {
      _count: {
        select: { products: true },
      },
    },
  });

  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  return category;
}

export async function createCategory(cafeId, input) {
  const existing = await prisma.category.findFirst({
    where: { cafeId, name: { equals: input.name, mode: 'insensitive' } },
    select: { id: true },
  });

  if (existing) {
    throw new AppError(`Category "${input.name}" already exists.`, 409);
  }

  return prisma.category.create({
    data: {
      cafeId,
      name: input.name,
      description: input.description ?? null,
      sortOrder: input.sortOrder,
      isActive: input.isActive,
    },
  });
}

export async function updateCategory(cafeId, categoryId, input) {
  const existing = await prisma.category.findFirst({
    where: { id: categoryId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Category not found.', 404);
  }

  if (input.name) {
    const duplicate = await prisma.category.findFirst({
      where: {
        cafeId,
        id: { not: categoryId },
        name: { equals: input.name, mode: 'insensitive' },
      },
      select: { id: true },
    });
    if (duplicate) {
      throw new AppError(`Category "${input.name}" already exists.`, 409);
    }
  }

  return prisma.category.update({
    where: { id: categoryId },
    data: input,
  });
}

export async function deleteCategory(cafeId, categoryId) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, cafeId },
    include: {
      _count: { select: { products: true } },
    },
  });

  if (!category) {
    throw new AppError('Category not found.', 404);
  }

  if (category._count.products > 0) {
    throw new AppError(
      'Cannot delete category with existing products. Deactivate it or move products first.',
      409
    );
  }

  await prisma.category.delete({
    where: { id: categoryId },
  });

  return { deleted: true };
}

