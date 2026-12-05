import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as kitchenService from './kitchen.service.js';

export const listKitchenOrders = asyncHandler(async (req, res) => {
  const orders = await kitchenService.listKitchenOrders({
    cafeId: req.auth.cafeId,
    userBranchId: req.auth.branchId,
    query: req.validated.query,
  });
  return sendSuccess(res, { orders }, 'Kitchen orders retrieved.');
});

export const acceptOrder = asyncHandler(async (req, res) => {
  const order = await kitchenService.acceptOrder({
    cafeId: req.auth.cafeId,
    orderId: req.validated.params.orderId,
    userId: req.auth.userId,
    reason: req.validated.body?.reason ?? null,
  });
  return sendSuccess(res, { order }, 'Order accepted.');
});

export const startPreparingOrder = asyncHandler(async (req, res) => {
  const order = await kitchenService.startPreparingOrder({
    cafeId: req.auth.cafeId,
    orderId: req.validated.params.orderId,
    userId: req.auth.userId,
    reason: req.validated.body?.reason ?? null,
  });
  return sendSuccess(res, { order }, 'Order preparation started.');
});

export const markOrderReady = asyncHandler(async (req, res) => {
  const order = await kitchenService.markOrderReady({
    cafeId: req.auth.cafeId,
    orderId: req.validated.params.orderId,
    userId: req.auth.userId,
    reason: req.validated.body?.reason ?? null,
  });
  return sendSuccess(res, { order }, 'Order marked as ready.');
});

export const completeOrder = asyncHandler(async (req, res) => {
  const order = await kitchenService.completeOrder({
    cafeId: req.auth.cafeId,
    orderId: req.validated.params.orderId,
    userId: req.auth.userId,
    reason: req.validated.body?.reason ?? null,
  });
  return sendSuccess(res, { order }, 'Order completed.');
});

export const rejectOrder = asyncHandler(async (req, res) => {
  const order = await kitchenService.rejectOrder({
    cafeId: req.auth.cafeId,
    orderId: req.validated.params.orderId,
    userId: req.auth.userId,
    reason: req.validated.body?.reason ?? null,
  });
  return sendSuccess(res, { order }, 'Order rejected.');
});

