import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { requireOwner } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as qrController from './qr.controller.js';
import {
  createQrCodeSchema,
  guestOrderSchema,
  listQrCodesSchema,
  qrIdParamSchema,
  qrOrderStatusParamSchema,
  qrTokenParamSchema,
  updateQrCodeSchema,
} from './qr.validation.js';

export const qrRouter = Router();
qrRouter.use(authenticate, tenantContext);

qrRouter.get('/', validate(listQrCodesSchema), qrController.listQrCodes);
qrRouter.post('/', requireOwner, validate(createQrCodeSchema), qrController.createQrCode);
qrRouter.patch('/:qrId', requireOwner, validate(updateQrCodeSchema), qrController.updateQrCode);
qrRouter.post('/:qrId/rotate', requireOwner, validate(qrIdParamSchema), qrController.rotateQrToken);

export const publicQrRouter = Router();
publicQrRouter.get('/:token/menu', validate(qrTokenParamSchema), qrController.getPublicMenu);
publicQrRouter.post('/:token/orders', validate(guestOrderSchema), qrController.createGuestOrder);
publicQrRouter.get(
  '/:token/orders/:orderId',
  validate(qrOrderStatusParamSchema),
  qrController.getGuestOrderStatus
);

