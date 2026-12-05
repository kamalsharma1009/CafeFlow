import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as suppliersService from './suppliers.service.js';

export const listSuppliers = asyncHandler(async (req, res) => {
  const suppliers = await suppliersService.listSuppliers(req.auth.cafeId);
  return sendSuccess(res, { suppliers }, 'Suppliers retrieved.');
});

export const createSupplier = asyncHandler(async (req, res) => {
  const supplier = await suppliersService.createSupplier(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { supplier }, 'Supplier created.', 201);
});

export const updateSupplier = asyncHandler(async (req, res) => {
  const supplier = await suppliersService.updateSupplier(
    req.auth.cafeId,
    req.validated.params.supplierId,
    req.validated.body
  );
  return sendSuccess(res, { supplier }, 'Supplier updated.');
});

