import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as dashboardService from './dashboard.service.js';

export const getSummary = asyncHandler(async (req, res) => {
  const summary = await dashboardService.getDashboardSummary(
    req.auth.cafeId,
    req.validated.query
  );
  return sendSuccess(res, { summary }, 'Dashboard summary retrieved.');
});

