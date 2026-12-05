import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as financeService from './finance.service.js';

export const listExpenses = asyncHandler(async (req, res) => {
  const data = await financeService.listExpenses(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, data, 'Expenses retrieved.');
});

export const createExpense = asyncHandler(async (req, res) => {
  const expense = await financeService.createExpense({
    cafeId: req.auth.cafeId,
    userId: req.auth.userId,
    userBranchId: req.auth.branchId,
    input: req.validated.body,
  });
  return sendSuccess(res, { expense }, 'Expense recorded.', 201);
});

