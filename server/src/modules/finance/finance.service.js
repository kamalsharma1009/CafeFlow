import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

export async function listExpenses(cafeId, { branchId, category, from, to } = {}) {
  const dateFilter =
    from || to
      ? {
          ...(from ? { gte: new Date(`${from}T00:00:00.000Z`) } : {}),
          ...(to ? { lte: new Date(`${to}T23:59:59.999Z`) } : {}),
        }
      : undefined;

  const expenses = await prisma.expense.findMany({
    where: {
      cafeId,
      ...(branchId ? { branchId } : {}),
      ...(category ? { category } : {}),
      ...(dateFilter ? { expenseDate: dateFilter } : {}),
    },
    orderBy: { expenseDate: 'desc' },
  });

  const totalAmount = expenses.reduce((sum, e) => sum + Number(e.amount), 0).toFixed(2);
  return { expenses, totalAmount };
}

export async function createExpense({ cafeId, userId, userBranchId, input }) {
  const targetBranchId = input.branchId || userBranchId;
  if (!targetBranchId) throw new AppError('branchId is required.', 400);

  const branch = await prisma.branch.findFirst({
    where: { id: targetBranchId, cafeId, isActive: true },
    select: { id: true },
  });
  if (!branch) throw new AppError('Branch not found or inactive.', 404);

  return prisma.expense.create({
    data: {
      cafeId,
      branchId: branch.id,
      category: input.category,
      title: input.title,
      amount: Number(input.amount).toFixed(2),
      expenseDate: new Date(`${input.expenseDate}T00:00:00.000Z`),
      paymentMethod: input.paymentMethod,
      notes: input.notes ?? null,
      createdById: userId,
    },
  });
}

