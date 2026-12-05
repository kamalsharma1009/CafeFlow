import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as customersService from './customers.service.js';

export const listCustomers = asyncHandler(async (req, res) => {
  const data = await customersService.listCustomers(req.auth.cafeId, req.validated.query);
  return sendSuccess(res, data, 'Customers retrieved.');
});

export const getCustomerById = asyncHandler(async (req, res) => {
  const customer = await customersService.getCustomerById(
    req.auth.cafeId,
    req.validated.params.customerId
  );
  return sendSuccess(res, { customer }, 'Customer retrieved.');
});

export const createCustomer = asyncHandler(async (req, res) => {
  const customer = await customersService.createCustomer(req.auth.cafeId, req.validated.body);
  return sendSuccess(res, { customer }, 'Customer created.', 201);
});

export const updateCustomer = asyncHandler(async (req, res) => {
  const customer = await customersService.updateCustomer(
    req.auth.cafeId,
    req.validated.params.customerId,
    req.validated.body
  );
  return sendSuccess(res, { customer }, 'Customer updated.');
});

export const upsertConsents = asyncHandler(async (req, res) => {
  const consents = await customersService.upsertCustomerConsents(
    req.auth.cafeId,
    req.validated.params.customerId,
    req.validated.body.consents
  );
  return sendSuccess(res, { consents }, 'Customer consents updated.');
});

