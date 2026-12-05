import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as invoicesService from './invoices.service.js';

export const createInvoice = asyncHandler(async (req, res) => {
  const { invoice, isExisting } = await invoicesService.generateInvoiceForOrder(
    req.auth.cafeId,
    req.validated.body
  );
  return sendSuccess(
    res,
    { invoice },
    isExisting ? 'Existing invoice returned.' : 'Invoice generated.',
    isExisting ? 200 : 201
  );
});

export const listInvoices = asyncHandler(async (req, res) => {
  const data = await invoicesService.listInvoices(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, data, 'Invoices retrieved.');
});

export const getInvoiceById = asyncHandler(async (req, res) => {
  const invoice = await invoicesService.getInvoiceById(
    req.auth.cafeId,
    req.validated.params.invoiceId
  );
  return sendSuccess(res, { invoice }, 'Invoice retrieved.');
});

export const downloadInvoicePdf = asyncHandler(async (req, res) => {
  const { invoice, buffer } = await invoicesService.getInvoicePdf(
    req.auth.cafeId,
    req.validated.params.invoiceId
  );

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${invoice.invoiceNumber}.pdf"`);
  return res.status(200).send(buffer);
});

