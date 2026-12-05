import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToNull, emptyToUndefined } from '../../../utils/formatters.js';

export function buildCreateQrPayload(values) {
  const label = emptyToUndefined(values.label);
  return {
    ...(values.branchId ? { branchId: values.branchId } : {}),
    type: values.type,
    ...(values.type === 'TABLE' ? { tableId: values.tableId } : {}),
    ...(label ? { label } : {}),
  };
}

export function buildUpdateQrPayload(values) {
  return {
    label: emptyToNull(values.label),
    isActive: Boolean(values.isActive),
  };
}

export async function listQrCodesRequest({ branchId, type } = {}) {
  const params = {
    ...(branchId ? { branchId } : {}),
    ...(type ? { type } : {}),
  };
  const response = await axiosClient.get('/qr', { params });
  return response.data.data.qrCodes || [];
}

export async function createQrCodeRequest(payload) {
  const response = await axiosClient.post('/qr', payload);
  return response.data.data.qrCode;
}

export async function updateQrCodeRequest({ qrId, payload }) {
  const response = await axiosClient.patch(`/qr/${qrId}`, payload);
  return response.data.data.qrCode;
}

export async function rotateQrTokenRequest(qrId) {
  const response = await axiosClient.post(`/qr/${qrId}/rotate`);
  return response.data.data.qrCode;
}

// --- Public Guest Ordering Endpoints (no Bearer auth required) ---

export async function getPublicQrMenuRequest(token) {
  const response = await axiosClient.get(`/public/qr/${token}/menu`, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data.data;
}

export async function createGuestOrderRequest({ token, payload }) {
  const response = await axiosClient.post(`/public/qr/${token}/orders`, payload, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data.data.order;
}

export async function getGuestOrderStatusRequest({ token, orderId }) {
  const response = await axiosClient.get(`/public/qr/${token}/orders/${orderId}`, {
    skipAuth: true,
    skipAuthRefresh: true,
  });
  return response.data.data.order;
}
