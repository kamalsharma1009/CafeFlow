import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as permissionsService from './permissions.service.js';

export const listRoles = asyncHandler(async (req, res) => {
  const roles = await permissionsService.listRoles(req.auth.cafeId);
  return sendSuccess(res, { roles }, 'Roles retrieved.');
});

export const createRole = asyncHandler(async (req, res) => {
  const role = await permissionsService.createRole(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { role }, 'Role created.', 201);
});

export const assignUserRoles = asyncHandler(async (req, res) => {
  const userRoles = await permissionsService.assignRolesToUser(
    req.auth.cafeId,
    req.validated.params.userId,
    req.validated.body.roleIds
  );
  return sendSuccess(res, { userRoles }, 'User roles updated.');
});

