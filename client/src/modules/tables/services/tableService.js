import { axiosClient } from '../../../services/api/axiosClient.js';

/**
 * List dining tables for a branch (or user's default branch).
 * @param {{ branchId?: string, includeInactive?: boolean }} [params]
 */
export async function listTablesRequest({ branchId, includeInactive = false } = {}) {
  const params = {
    includeInactive: includeInactive ? 'true' : 'false',
    ...(branchId ? { branchId } : {}),
  };
  const response = await axiosClient.get('/tables', { params });
  return response.data.data.tables || [];
}

export async function createTableRequest(payload) {
  const response = await axiosClient.post('/tables', payload);
  return response.data.data.table;
}

export async function updateTableRequest({ tableId, payload }) {
  const response = await axiosClient.patch(`/tables/${tableId}`, payload);
  return response.data.data.table;
}

export async function deactivateTableRequest(tableId) {
  const response = await axiosClient.delete(`/tables/${tableId}`);
  return response.data.data.table;
}
