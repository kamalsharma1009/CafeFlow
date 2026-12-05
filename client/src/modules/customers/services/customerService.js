import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToNull, emptyToUndefined } from '../../../utils/formatters.js';

export function buildCreateCustomerPayload(values) {
  const phone = emptyToUndefined(values.phone);
  const email = emptyToUndefined(values.email)?.toLowerCase();
  const gstin = emptyToUndefined(values.gstin)?.toUpperCase();
  const notes = emptyToUndefined(values.notes);

  return {
    fullName: values.fullName.trim(),
    ...(phone ? { phone } : {}),
    ...(email ? { email } : {}),
    ...(gstin ? { gstin } : {}),
    ...(notes ? { notes } : {}),
  };
}

export function buildUpdateCustomerPayload(values) {
  const gstin = emptyToNull(values.gstin);
  return {
    fullName: values.fullName.trim(),
    phone: emptyToNull(values.phone),
    email: emptyToNull(values.email)?.toLowerCase() ?? null,
    gstin: gstin ? gstin.toUpperCase() : null,
    notes: emptyToNull(values.notes),
  };
}

export async function listCustomersRequest({ search, page = 1, limit = 20 } = {}) {
  const params = {
    page,
    limit,
    ...(search?.trim() ? { search: search.trim() } : {}),
  };
  const response = await axiosClient.get('/customers', { params });
  return response.data.data;
}

export async function getCustomerByIdRequest(customerId) {
  const response = await axiosClient.get(`/customers/${customerId}`);
  return response.data.data.customer;
}

export async function createCustomerRequest(payload) {
  const response = await axiosClient.post('/customers', payload);
  return response.data.data.customer;
}

export async function updateCustomerRequest({ customerId, payload }) {
  const response = await axiosClient.patch(`/customers/${customerId}`, payload);
  return response.data.data.customer;
}

export async function upsertCustomerConsentsRequest({ customerId, consents }) {
  const response = await axiosClient.put(`/customers/${customerId}/consents`, { consents });
  return response.data.data.consents;
}
