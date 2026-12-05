import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToUndefined } from '../../../utils/formatters.js';

export async function listKitchenOrdersRequest({ branchId, status } = {}) {
  const params = {
    ...(branchId ? { branchId } : {}),
    ...(status ? { status } : {}),
  };
  const response = await axiosClient.get('/kitchen/orders', { params });
  return response.data.data.orders || [];
}

export async function acceptKitchenOrderRequest(orderId) {
  const response = await axiosClient.patch(`/kitchen/orders/${orderId}/accept`, {});
  return response.data.data.order;
}

export async function startKitchenOrderRequest(orderId) {
  const response = await axiosClient.patch(`/kitchen/orders/${orderId}/start`, {});
  return response.data.data.order;
}

export async function readyKitchenOrderRequest(orderId) {
  const response = await axiosClient.patch(`/kitchen/orders/${orderId}/ready`, {});
  return response.data.data.order;
}

export async function completeKitchenOrderRequest(orderId) {
  const response = await axiosClient.patch(`/kitchen/orders/${orderId}/complete`, {});
  return response.data.data.order;
}

export async function rejectKitchenOrderRequest({ orderId, reason }) {
  const cleanReason = emptyToUndefined(reason);
  const response = await axiosClient.patch(
    `/kitchen/orders/${orderId}/reject`,
    cleanReason ? { reason: cleanReason } : {}
  );
  return response.data.data.order;
}
