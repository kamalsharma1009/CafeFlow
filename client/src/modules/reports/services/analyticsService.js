import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToUndefined } from '../../../utils/formatters.js';

export async function getDashboardSummaryRequest({ branchId, date } = {}) {
  const params = {
    ...(branchId ? { branchId } : {}),
    ...(date ? { date } : {}),
  };
  const response = await axiosClient.get('/dashboard/summary', { params });
  return response.data.data.summary;
}

export async function getSalesReportRequest({ branchId, from, to } = {}) {
  const params = {
    ...(branchId ? { branchId } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };
  const response = await axiosClient.get('/reports/sales', { params });
  return response.data.data.report;
}

export async function getTopProductsReportRequest({ branchId, from, to, limit = 10 } = {}) {
  const params = {
    limit,
    ...(branchId ? { branchId } : {}),
    ...(from ? { from } : {}),
    ...(to ? { to } : {}),
  };
  const response = await axiosClient.get('/reports/top-products', { params });
  return response.data.data.products || [];
}

export async function listInvoicesRequest({ branchId, page = 1, limit = 20 } = {}) {
  const params = {
    page,
    limit,
    ...(branchId ? { branchId } : {}),
  };
  const response = await axiosClient.get('/invoices', { params });
  return response.data.data;
}

export async function createInvoiceRequest({ orderId, buyerGstin }) {
  const cleanGstin = emptyToUndefined(buyerGstin)?.toUpperCase();
  const payload = {
    orderId,
    ...(cleanGstin ? { buyerGstin: cleanGstin } : {}),
  };
  const response = await axiosClient.post('/invoices', payload);
  return response.data.data.invoice;
}

export async function downloadInvoicePdfRequest(invoiceId) {
  const response = await axiosClient.get(`/invoices/${invoiceId}/pdf`, {
    responseType: 'blob',
  });
  return response.data;
}
