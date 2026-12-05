import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

function assertUniqueIngredientItems(items = []) {
  const seen = new Set();
  for (const item of items) {
    if (seen.has(item.ingredientId)) {
      throw new AppError(`Duplicate ingredient ${item.ingredientId} in recipe.`, 400);
    }
    seen.add(item.ingredientId);
  }
}

export async function listRecipes(cafeId, { productId, includeInactive = false } = {}) {
  return prisma.recipe.findMany({
    where: {
      cafeId,
      ...(productId ? { productId } : {}),
      ...(includeInactive ? {} : { isActive: true }),
    },
    include: {
      product: { select: { id: true, name: true } },
      variant: { select: { id: true, name: true } },
      items: {
        include: {
          ingredient: { select: { id: true, name: true, unit: true, branchId: true } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function getRecipeById(cafeId, recipeId) {
  const recipe = await prisma.recipe.findFirst({
    where: { id: recipeId, cafeId },
    include: {
      product: { select: { id: true, name: true } },
      variant: { select: { id: true, name: true } },
      items: {
        include: {
          ingredient: { select: { id: true, name: true, unit: true, branchId: true } },
        },
      },
    },
  });

  if (!recipe) {
    throw new AppError('Recipe not found.', 404);
  }

  return recipe;
}

export async function createRecipe(cafeId, input) {
  assertUniqueIngredientItems(input.items);

  return prisma.$transaction(async (tx) => {
    const product = await tx.product.findFirst({
      where: { id: input.productId, cafeId },
      select: { id: true },
    });
    if (!product) {
      throw new AppError('Product not found for this cafe.', 404);
    }

    if (input.variantId) {
      const variant = await tx.productVariant.findFirst({
        where: { id: input.variantId, productId: product.id, cafeId },
        select: { id: true },
      });
      if (!variant) {
        throw new AppError('Product variant not found for this product.', 404);
      }
    }

    const existing = await tx.recipe.findFirst({
      where: {
        cafeId,
        productId: input.productId,
        variantId: input.variantId ?? null,
      },
      select: { id: true },
    });
    if (existing) {
      throw new AppError('A recipe already exists for this product/variant.', 409);
    }

    const ingredientIds = input.items.map((i) => i.ingredientId);
    const ingredients = await tx.ingredient.findMany({
      where: { id: { in: ingredientIds }, cafeId },
      select: { id: true },
    });
    if (ingredients.length !== ingredientIds.length) {
      throw new AppError('One or more ingredients were not found for this cafe.', 404);
    }

    return tx.recipe.create({
      data: {
        cafeId,
        productId: input.productId,
        variantId: input.variantId ?? null,
        notes: input.notes ?? null,
        isActive: input.isActive,
        items: {
          create: input.items.map((item) => ({
            cafeId,
            ingredientId: item.ingredientId,
            quantity: item.quantity,
          })),
        },
      },
      include: {
        product: { select: { id: true, name: true } },
        variant: { select: { id: true, name: true } },
        items: {
          include: {
            ingredient: { select: { id: true, name: true, unit: true } },
          },
        },
      },
    });
  });
}

export async function updateRecipe(cafeId, recipeId, input) {
  if (input.items) {
    assertUniqueIngredientItems(input.items);
  }

  return prisma.$transaction(async (tx) => {
    const existing = await tx.recipe.findFirst({
      where: { id: recipeId, cafeId },
      select: { id: true },
    });
    if (!existing) {
      throw new AppError('Recipe not found.', 404);
    }

    if (input.items) {
      const ingredientIds = input.items.map((i) => i.ingredientId);
      const ingredients = await tx.ingredient.findMany({
        where: { id: { in: ingredientIds }, cafeId },
        select: { id: true },
      });
      if (ingredients.length !== ingredientIds.length) {
        throw new AppError('One or more ingredients were not found for this cafe.', 404);
      }

      await tx.recipeItem.deleteMany({ where: { recipeId, cafeId } });
      await tx.recipeItem.createMany({
        data: input.items.map((item) => ({
          cafeId,
          recipeId,
          ingredientId: item.ingredientId,
          quantity: item.quantity,
        })),
      });
    }

    const { items: _items, ...scalarData } = input;
    return tx.recipe.update({
      where: { id: recipeId },
      data: scalarData,
      include: {
        product: { select: { id: true, name: true } },
        variant: { select: { id: true, name: true } },
        items: {
          include: {
            ingredient: { select: { id: true, name: true, unit: true } },
          },
        },
      },
    });
  });
}

/**
 * Calculate total required quantity per ingredientId for a list of order items.
 * Prefers variant-specific recipe if present, otherwise falls back to product-level recipe.
 */
export async function calculateOrderIngredientRequirements(tx, cafeId, orderItems = []) {
  if (!Array.isArray(orderItems) || orderItems.length === 0) return new Map();
  const productIds = [...new Set(orderItems.map((i) => i.productId))];
  if (productIds.length === 0) return new Map();

  const recipes = await tx.recipe.findMany({
    where: { cafeId, isActive: true, productId: { in: productIds } },
    include: { items: true },
  });

  const requirements = new Map();

  for (const orderItem of orderItems) {
    const recipe =
      (orderItem.variantId &&
        recipes.find((r) => r.productId === orderItem.productId && r.variantId === orderItem.variantId)) ||
      recipes.find((r) => r.productId === orderItem.productId && r.variantId === null);

    if (!recipe) continue;

    for (const rItem of recipe.items) {
      const needed = Number(rItem.quantity) * orderItem.quantity;
      const prev = requirements.get(rItem.ingredientId) || 0;
      requirements.set(rItem.ingredientId, Number((prev + needed).toFixed(3)));
    }
  }

  return requirements;
}
