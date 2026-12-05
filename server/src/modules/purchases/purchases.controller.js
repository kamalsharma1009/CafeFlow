import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as purchasesService from './purchases.service.js';

export const listPurchaseOrders = asyncHandler(async (req, res) => {
  const purchaseOrders = await purchasesService.listPurchaseOrders(
    req.auth.cafeId,
    req.query.branchId
  );
  return sendSuccess(res, { purchaseOrders }, 'Purchase orders retrieved.');
});

export const createPurchaseOrder = asyncHandler(async (req, res) => {
  const purchaseOrder = await purchasesService.createPurchaseOrder({
    cafeId: req.auth.cafeId,
    userId: req.auth.userId,
    userBranchId: req.auth.branchId,
    input: req.validated.body,
  });
  return sendSuccess(res, { purchaseOrder }, 'Purchase order created.', 201);
});

export const receiveGoods = asyncHandler(async (req, res) => {
  const result = await purchasesService.receiveGoods({
    cafeId: req.auth.cafeId,
    poId: req.validated.params.poId,
    userId: req.auth.userId,
    input: req.validated.body,
  });
  return sendSuccess(res, result, 'Goods receipt recorded.', 201);
});

