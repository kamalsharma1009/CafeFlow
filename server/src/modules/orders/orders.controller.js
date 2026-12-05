import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as ordersService from './orders.service.js';

export const createOrder = asyncHandler(async (req, res) => {
  const { order, isIdempotentReplay } = await ordersService.createOrder({
    cafeId: req.auth.cafeId,
    userId: req.auth.userId,
    userBranchId: req.auth.branchId,
    input: req.validated.body,
  });

  return sendSuccess(
    res,
    { order },
    isIdempotentReplay ? 'Existing order returned (idempotent).' : 'Order created.',
    isIdempotentReplay ? 200 : 201
  );
});

export const listOrders = asyncHandler(async (req, res) => {
  const data = await ordersService.listOrders(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, data, 'Orders retrieved.');
});

export const getOrderById = asyncHandler(async (req, res) => {
  const order = await ordersService.getOrderById(req.auth.cafeId, req.validated.params.orderId);
  return sendSuccess(res, { order }, 'Order retrieved.');
});

export const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await ordersService.transitionOrderStatus({
    cafeId: req.auth.cafeId,
    orderId: req.validated.params.orderId,
    userId: req.auth.userId,
    toStatus: req.validated.body.status,
    reason: req.validated.body.reason ?? null,
  });
  return sendSuccess(res, { order }, 'Order status updated.');
});

