import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as reportsService from './reports.service.js';

export const getSalesReport = asyncHandler(async (req, res) => {
  const report = await reportsService.getSalesReport(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, { report }, 'Sales report retrieved.');
});

export const getTopProductsReport = asyncHandler(async (req, res) => {
  const products = await reportsService.getTopProductsReport(
    req.auth.cafeId,
    req.validated.query
  );
  return sendSuccess(res, { products }, 'Top products report retrieved.');
});

