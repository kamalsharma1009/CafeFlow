import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

async function assertCategoryBelongsToCafe(tx, cafeId, categoryId) {
  const category = await tx.category.findFirst({
    where: { id: categoryId, cafeId },
    select: { id: true },
  });
  if (!category) {
    throw new AppError('Category not found for this cafe.', 404);
  }
}

async function assertProductBelongsToCafe(tx, cafeId, productId) {
  const product = await tx.product.findFirst({
    where: { id: productId, cafeId },
    select: { id: true },
  });
  if (!product) {
    throw new AppError('Product not found.', 404);
  }
}

function validateVariantsList(variants = []) {
  const names = new Set();
  let defaultCount = 0;

  for (const v of variants) {
    const key = v.name.toLowerCase();
    if (names.has(key)) {
      throw new AppError(`Duplicate variant name "${v.name}".`, 400);
    }
    names.add(key);
    if (v.isDefault) defaultCount += 1;
  }

  if (defaultCount > 1) {
    throw new AppError('Only one variant can be marked as default.', 400);
  }
}

export async function listProducts(cafeId, query) {
  const { categoryId, foodType, search, isAvailable, includeInactive, page, limit } = query;

  const where = {
    cafeId,
    ...(includeInactive ? {} : { isActive: true }),
    ...(categoryId ? { categoryId } : {}),
    ...(foodType ? { foodType } : {}),
    ...(isAvailable !== undefined ? { isAvailable } : {}),
    ...(search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { sku: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;

  const [items, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: {
        category: { select: { id: true, name: true } },
        variants: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
        addons: { where: { isActive: true }, orderBy: { name: 'asc' } },
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      skip,
      take: limit,
    }),
    prisma.product.count({ where }),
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

export async function getProductById(cafeId, productId) {
  const product = await prisma.product.findFirst({
    where: { id: productId, cafeId },
    include: {
      category: { select: { id: true, name: true } },
      variants: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
      addons: { orderBy: { name: 'asc' } },
    },
  });

  if (!product) {
    throw new AppError('Product not found.', 404);
  }

  return product;
}

export async function createProduct(cafeId, input) {
  const { variants = [], ...productData } = input;
  validateVariantsList(variants);

  return prisma.$transaction(async (tx) => {
    await assertCategoryBelongsToCafe(tx, cafeId, productData.categoryId);

    const product = await tx.product.create({
      data: {
        cafeId,
        categoryId: productData.categoryId,
        name: productData.name,
        description: productData.description ?? null,
        imageUrl: productData.imageUrl ?? null,
        sku: productData.sku ?? null,
        foodType: productData.foodType,
        basePrice: productData.basePrice,
        taxRate: productData.taxRate,
        hsnSacCode: productData.hsnSacCode ?? null,
        isAvailable: productData.isAvailable,
        isActive: productData.isActive,
        sortOrder: productData.sortOrder,
        ...(variants.length > 0
          ? {
              variants: {
                create: variants.map((v) => ({
                  name: v.name,
                  price: v.price,
                  isDefault: v.isDefault,
                  isAvailable: v.isAvailable,
                  sortOrder: v.sortOrder,
                })),
              },
            }
          : {}),
      },
      include: {
        category: { select: { id: true, name: true } },
        variants: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
        addons: true,
      },
    });

    return product;
  });
}

export async function updateProduct(cafeId, productId, input) {
  return prisma.$transaction(async (tx) => {
    await assertProductBelongsToCafe(tx, cafeId, productId);

    if (input.categoryId) {
      await assertCategoryBelongsToCafe(tx, cafeId, input.categoryId);
    }

    return tx.product.update({
      where: { id: productId },
      data: input,
      include: {
        category: { select: { id: true, name: true } },
        variants: { orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }] },
        addons: true,
      },
    });
  });
}

export async function deactivateProduct(cafeId, productId) {
  const existing = await prisma.product.findFirst({
    where: { id: productId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Product not found.', 404);
  }

  return prisma.product.update({
    where: { id: productId },
    data: { isActive: false, isAvailable: false },
  });
}

// --- Variants ---

export async function addVariant(cafeId, productId, input) {
  return prisma.$transaction(async (tx) => {
    await assertProductBelongsToCafe(tx, cafeId, productId);

    if (input.isDefault) {
      await tx.productVariant.updateMany({
        where: { cafeId, productId, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.productVariant.create({
      data: {
        cafeId,
        productId,
        name: input.name,
        price: input.price,
        isDefault: input.isDefault,
        isAvailable: input.isAvailable,
        sortOrder: input.sortOrder,
      },
    });
  });
}

export async function updateVariant(cafeId, productId, variantId, input) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.productVariant.findFirst({
      where: { id: variantId, productId, cafeId },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError('Product variant not found.', 404);
    }

    if (input.isDefault === true) {
      await tx.productVariant.updateMany({
        where: { cafeId, productId, id: { not: variantId }, isDefault: true },
        data: { isDefault: false },
      });
    }

    return tx.productVariant.update({
      where: { id: variantId },
      data: input,
    });
  });
}

export async function deleteVariant(cafeId, productId, variantId) {
  const existing = await prisma.productVariant.findFirst({
    where: { id: variantId, productId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Product variant not found.', 404);
  }

  await prisma.productVariant.delete({
    where: { id: variantId },
  });

  return { deleted: true };
}

// --- Add-ons ---

export async function listAddons(cafeId, { productId, includeInactive = false } = {}) {
  return prisma.addon.findMany({
    where: {
      cafeId,
      ...(includeInactive ? {} : { isActive: true }),
      ...(productId ? { productId } : {}),
    },
    orderBy: { name: 'asc' },
  });
}

export async function createAddon(cafeId, input) {
  if (input.productId) {
    await assertProductBelongsToCafe(prisma, cafeId, input.productId);
  }

  return prisma.addon.create({
    data: {
      cafeId,
      productId: input.productId ?? null,
      name: input.name,
      price: input.price,
      foodType: input.foodType,
      isAvailable: input.isAvailable,
      isActive: input.isActive,
    },
  });
}

export async function updateAddon(cafeId, addonId, input) {
  const existing = await prisma.addon.findFirst({
    where: { id: addonId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Addon not found.', 404);
  }

  if (input.productId) {
    await assertProductBelongsToCafe(prisma, cafeId, input.productId);
  }

  return prisma.addon.update({
    where: { id: addonId },
    data: input,
  });
}

export async function deactivateAddon(cafeId, addonId) {
  const existing = await prisma.addon.findFirst({
    where: { id: addonId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Addon not found.', 404);
  }

  return prisma.addon.update({
    where: { id: addonId },
    data: { isActive: false, isAvailable: false },
  });
}

// --- Unified Menu ---

export async function getActiveMenu(cafeId) {
  const [categories, globalAddons] = await Promise.all([
    prisma.category.findMany({
      where: { cafeId, isActive: true },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: {
        products: {
          where: { cafeId, isActive: true, isAvailable: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: {
            variants: {
              where: { isAvailable: true },
              orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
            },
            addons: {
              where: { isActive: true, isAvailable: true },
              orderBy: { name: 'asc' },
            },
          },
        },
      },
    }),
    prisma.addon.findMany({
      where: { cafeId, productId: null, isActive: true, isAvailable: true },
      orderBy: { name: 'asc' },
    }),
  ]);

  return { categories, globalAddons };
}

