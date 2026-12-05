import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToNull, emptyToUndefined } from '../../../utils/formatters.js';

export function buildCreateSupplierPayload(values) {
  const contactName = emptyToUndefined(values.contactName);
  const phone = emptyToUndefined(values.phone);
  const email = emptyToUndefined(values.email)?.toLowerCase();
  const gstin = emptyToUndefined(values.gstin)?.toUpperCase();
  const address = emptyToUndefined(values.address);

  return {
    name: values.name.trim(),
    ...(contactName ? { contactName } : {}),
    ...(phone ? { phone } : {}),
    ...(email ? { email } : {}),
    ...(gstin ? { gstin } : {}),
    ...(address ? { address } : {}),
  };
}

export function buildUpdateSupplierPayload(values) {
  const gstin = emptyToNull(values.gstin);
  return {
    name: values.name.trim(),
    contactName: emptyToNull(values.contactName),
    phone: emptyToNull(values.phone),
    email: emptyToNull(values.email)?.toLowerCase() ?? null,
    gstin: gstin ? gstin.toUpperCase() : null,
    address: emptyToNull(values.address),
    isActive: Boolean(values.isActive ?? true),
  };
}

export async function listSuppliersRequest() {
  const response = await axiosClient.get('/suppliers');
  return response.data.data.suppliers || [];
}

export async function createSupplierRequest(payload) {
  const response = await axiosClient.post('/suppliers', payload);
  return response.data.data.supplier;
}

export async function updateSupplierRequest({ supplierId, payload }) {
  const response = await axiosClient.patch(`/suppliers/${supplierId}`, payload);
  return response.data.data.supplier;
}

export async function listPurchaseOrdersRequest({ branchId } = {}) {
  const response = await axiosClient.get('/purchases', {
    params: branchId ? { branchId } : {},
  });
  return response.data.data.purchaseOrders || [];
}

export async function createPurchaseOrderRequest(payload) {
  const response = await axiosClient.post('/purchases', payload);
  return response.data.data.purchaseOrder;
}

export async function receiveGoodsRequest({ poId, payload }) {
  const response = await axiosClient.post(`/purchases/${poId}/receive`, payload);
  return response.data.data;
}
