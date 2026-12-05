import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as tablesService from './tables.service.js';

export const listTables = asyncHandler(async (req, res) => {
  const tables = await tablesService.listTables(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, { tables }, 'Dining tables retrieved.');
});

export const getTableById = asyncHandler(async (req, res) => {
  const table = await tablesService.getTableById(req.auth.cafeId, req.validated.params.tableId);
  return sendSuccess(res, { table }, 'Dining table retrieved.');
});

export const createTable = asyncHandler(async (req, res) => {
  const table = await tablesService.createTable({
    cafeId: req.auth.cafeId,
    userBranchId: req.auth.branchId,
    input: req.validated.body,
  });
  return sendSuccess(res, { table }, 'Dining table created.', 201);
});

export const updateTable = asyncHandler(async (req, res) => {
  const table = await tablesService.updateTable(
    req.auth.cafeId,
    req.validated.params.tableId,
    req.validated.body
  );
  return sendSuccess(res, { table }, 'Dining table updated.');
});

export const deactivateTable = asyncHandler(async (req, res) => {
  const table = await tablesService.deactivateTable(
    req.auth.cafeId,
    req.validated.params.tableId
  );
  return sendSuccess(res, { table }, 'Dining table deactivated.');
});

