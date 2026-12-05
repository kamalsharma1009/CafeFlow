import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToUndefined } from '../../../utils/formatters.js';

export function buildCreateExpensePayload(values) {
  const notes = emptyToUndefined(values.notes);
  return {
    ...(values.branchId ? { branchId: values.branchId } : {}),
    category: values.category,
    title: values.title.trim(),
    amount: Number(values.amount),
    expenseDate: values.expenseDate,
    paymentMethod: values.paymentMethod,
    ...(notes ? { notes } : {}),
  };
}

export async function listExpensesRequest({ branchId, category, from, to } = {}) {
  const params = {
    ...(branchId ? { branchId } : {}),
    ...(category ? { category } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };
  const response = await axiosClient.get('/finance/expenses', { params });
  return response.data.data;
}

export async function createExpenseRequest(payload) {
  const response = await axiosClient.post('/finance/expenses', payload);
  return response.data.data.expense;
}
