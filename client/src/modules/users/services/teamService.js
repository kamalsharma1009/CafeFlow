import { axiosClient } from '../../../services/api/axiosClient.js';
import { emptyToUndefined } from '../../../utils/formatters.js';

export function buildCreateEmployeePayload(values) {
  const phone = emptyToUndefined(values.phone);
  const email = emptyToUndefined(values.email)?.toLowerCase();
  const joinedAt = emptyToUndefined(values.joinedAt);
  const branchId = emptyToUndefined(values.branchId);
  const hasSalary = values.salary !== '' && values.salary !== undefined && values.salary !== null;

  return {
    ...(branchId ? { branchId } : {}),
    fullName: values.fullName.trim(),
    ...(phone ? { phone } : {}),
    ...(email ? { email } : {}),
    designation: values.designation.trim(),
    ...(hasSalary ? { salary: Number(values.salary) } : {}),
    ...(joinedAt ? { joinedAt } : {}),
    createLogin: Boolean(values.createLogin),
    ...(values.createLogin ? { password: values.password } : {}),
    roleIds: Array.isArray(values.roleIds) ? values.roleIds : [],
  };
}

export async function listRolesRequest() {
  const response = await axiosClient.get('/permissions/roles');
  return response.data.data.roles || [];
}

export async function createRoleRequest(payload) {
  const response = await axiosClient.post('/permissions/roles', payload);
  return response.data.data.role;
}

export async function assignUserRolesRequest({ userId, roleIds }) {
  const response = await axiosClient.put(`/permissions/users/${userId}/roles`, { roleIds });
  return response.data.data.userRoles;
}

export async function listEmployeesRequest({ branchId } = {}) {
  const response = await axiosClient.get('/users/employees', {
    params: branchId ? { branchId } : {},
  });
  return response.data.data.employees || [];
}

export async function createEmployeeRequest(payload) {
  const response = await axiosClient.post('/users/employees', payload);
  return response.data.data.employee;
}

export async function updateUserStatusRequest({ userId, payload }) {
  const response = await axiosClient.patch(`/users/${userId}/status`, payload);
  return response.data.data.user;
}

export async function markAttendanceRequest(payload) {
  const response = await axiosClient.post('/users/attendance', payload);
  return response.data.data.attendance;
}
