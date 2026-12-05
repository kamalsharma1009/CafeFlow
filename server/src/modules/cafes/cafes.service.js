import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

export async function getCurrentCafe(cafeId) {
  const cafe = await prisma.cafe.findUnique({
    where: { id: cafeId },
    include: {
      _count: {
        select: {
          branches: true,
          users: true,
        },
      },
    },
  });

  if (!cafe) {
    throw new AppError('Cafe not found.', 404);
  }

  return cafe;
}

export async function updateCurrentCafe(cafeId, input) {
  const existing = await prisma.cafe.findUnique({
    where: { id: cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Cafe not found.', 404);
  }

  return prisma.cafe.update({
    where: { id: cafeId },
    data: input,
  });
}
