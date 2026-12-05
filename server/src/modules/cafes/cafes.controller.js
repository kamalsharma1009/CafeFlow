import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as cafesService from './cafes.service.js';

export const getCurrentCafe = asyncHandler(async (req, res) => {
  const cafe = await cafesService.getCurrentCafe(req.auth.cafeId);
  return sendSuccess(res, { cafe }, 'Cafe profile retrieved.');
});

export const updateCurrentCafe = asyncHandler(async (req, res) => {
  const cafe = await cafesService.updateCurrentCafe(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { cafe }, 'Cafe profile updated.');
});
