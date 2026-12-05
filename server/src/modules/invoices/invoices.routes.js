import { Router } from 'express';
import { authenticate } from '../../middleware/authenticate.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as invoicesController from './invoices.controller.js';
import {
  createInvoiceSchema,
  invoiceIdParamSchema,
  listInvoicesSchema,
} from './invoices.validation.js';

const router = Router();

router.use(authenticate, tenantContext);

router.get('/', validate(listInvoicesSchema), invoicesController.listInvoices);
router.post('/', validate(createInvoiceSchema), invoicesController.createInvoice);
router.get('/:invoiceId', validate(invoiceIdParamSchema), invoicesController.getInvoiceById);
router.get(
  '/:invoiceId/pdf',
  validate(invoiceIdParamSchema),
  invoicesController.downloadInvoicePdf
);

export default router;

