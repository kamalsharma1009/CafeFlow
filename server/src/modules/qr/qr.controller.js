import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as qrService from './qr.service.js';

export const listQrCodes = asyncHandler(async (req, res) => {
  const qrCodes = await qrService.listQrCodes(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, { qrCodes }, 'QR codes retrieved.');
});

export const createQrCode = asyncHandler(async (req, res) => {
  const qrCode = await qrService.createQrCode({
    cafeId: req.auth.cafeId,
    userBranchId: req.auth.branchId,
    input: req.validated.body,
  });
  return sendSuccess(res, { qrCode }, 'QR code created.', 201);
});

export const updateQrCode = asyncHandler(async (req, res) => {
  const qrCode = await qrService.updateQrCode(
    req.auth.cafeId,
    req.validated.params.qrId,
    req.validated.body
  );
  return sendSuccess(res, { qrCode }, 'QR code updated.');
});

export const rotateQrToken = asyncHandler(async (req, res) => {
  const qrCode = await qrService.rotateQrToken(req.auth.cafeId, req.validated.params.qrId);
  return sendSuccess(res, { qrCode }, 'QR token rotated.');
});

export const getPublicMenu = asyncHandler(async (req, res) => {
  const data = await qrService.getPublicMenuByQrToken(req.validated.params.token);
  return sendSuccess(res, data, 'Public menu retrieved.');
});

export const createGuestOrder = asyncHandler(async (req, res) => {
  const { order, isIdempotentReplay } = await qrService.createGuestOrderByQrToken(
    req.validated.params.token,
    req.validated.body
  );
  return sendSuccess(
    res,
    { order },
    isIdempotentReplay ? 'Existing order returned (idempotent).' : 'Order placed successfully.',
    isIdempotentReplay ? 200 : 201
  );
});

export const getGuestOrderStatus = asyncHandler(async (req, res) => {
  const order = await qrService.getGuestOrderStatus(
    req.validated.params.token,
    req.validated.params.orderId
  );
  return sendSuccess(res, { order }, 'Order status retrieved.');
});

