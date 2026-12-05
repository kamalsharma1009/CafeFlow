import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as branchesService from './branches.service.js';

export const listBranches = asyncHandler(async (req, res) => {
  const branches = await branchesService.listBranches(req.auth.cafeId);
  return sendSuccess(res, { branches }, 'Branches retrieved.');
});

export const getBranchById = asyncHandler(async (req, res) => {
  const branch = await branchesService.getBranchById(
    req.auth.cafeId,
    req.validated.params.branchId
  );
  return sendSuccess(res, { branch }, 'Branch retrieved.');
});

export const createBranch = asyncHandler(async (req, res) => {
  const branch = await branchesService.createBranch(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { branch }, 'Branch created.', 201);
});

export const updateBranch = asyncHandler(async (req, res) => {
  const branch = await branchesService.updateBranch(
    req.auth.cafeId,
    req.validated.params.branchId,
    req.validated.body
  );
  return sendSuccess(res, { branch }, 'Branch updated.');
});
