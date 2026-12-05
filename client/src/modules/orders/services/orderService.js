import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToUndefined } from '../../../utils/formatters.js';

/**
 * Build strict POST /orders payload.
 * Never includes client-calculated prices, taxes, or totals (strictly computed on backend).
 * @param {Record<string, any>} values
 */
export function buildCreateOrderPayload(values) {
  const customerName = emptyToUndefined(values.customerName);
  const customerPhone = emptyToUndefined(values.customerPhone);
  const notes = emptyToUndefined(values.notes);

  return {
    ...(values.branchId ? { branchId: values.branchId } : {}),
    ...(values.type === 'DINE_IN' && values.tableId ? { tableId: values.tableId } : {}),
    source: values.source || 'POS',
    type: values.type || 'DINE_IN',
    ...(values.idempotencyKey ? { idempotencyKey: values.idempotencyKey } : {}),
    ...(customerName ? { customerName } : {}),
    ...(customerPhone ? { customerPhone } : {}),
    ...(notes ? { notes } : {}),
    items: (values.items || []).map((item) => ({
      productId: item.productId,
      ...(item.variantId ? { variantId: item.variantId } : {}),
      quantity: Number(item.quantity),
      addonIds: Array.isArray(item.addonIds) ? item.addonIds : [],
      ...(emptyToUndefined(item.notes) ? { notes: item.notes.trim() } : {}),
    })),
  };
}

export async function createOrderRequest(payload) {
  const response = await axiosClient.post('/orders', payload);
  return response.data.data.order;
}

export async function listOrdersRequest(params = {}) {
  const query = {
    page: params.page ?? 1,
    limit: params.limit ?? 20,
    ...(params.branchId ? { branchId: params.branchId } : {}),
    ...(params.status ? { status: params.status } : {}),
    ...(params.paymentStatus ? { paymentStatus: params.paymentStatus } : {}),
    ...(params.source ? { source: params.source } : {}),
    ...(params.type ? { type: params.type } : {}),
  };
  const response = await axiosClient.get('/orders', { params: query });
  return response.data.data;
}

export async function getOrderByIdRequest(orderId) {
  const response = await axiosClient.get(`/orders/${orderId}`);
  return response.data.data.order;
}

export async function updateOrderStatusRequest({ orderId, status, reason }) {
  const payload = {
    status,
    ...(emptyToUndefined(reason) ? { reason: reason.trim() } : {}),
  };
  const response = await axiosClient.patch(`/orders/${orderId}/status`, payload);
  return response.data.data.order;
}

export async function createPaymentRequest(payload) {
  const response = await axiosClient.post('/payments', payload);
  return response.data.data.payment;
}

export async function createRefundRequest(payload) {
  const response = await axiosClient.post('/payments/refunds', payload);
  return response.data.data.refund;
}
