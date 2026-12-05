import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as usersService from './users.service.js';

export const listEmployees = asyncHandler(async (req, res) => {
  const employees = await usersService.listEmployees(req.auth.cafeId, req.query.branchId);
  return sendSuccess(res, { employees }, 'Employees retrieved.');
});

export const createEmployee = asyncHandler(async (req, res) => {
  const employee = await usersService.createEmployee({
    cafeId: req.auth.cafeId,
    actorUserId: req.auth.userId,
    input: req.validated.body,
  });
  return sendSuccess(res, { employee }, 'Employee created.', 201);
});

export const updateUserStatus = asyncHandler(async (req, res) => {
  const user = await usersService.updateUserStatus({
    cafeId: req.auth.cafeId,
    actorUserId: req.auth.userId,
    targetUserId: req.validated.params.userId,
    input: req.validated.body,
  });
  return sendSuccess(res, { user }, 'User updated.');
});

export const markAttendance = asyncHandler(async (req, res) => {
  const attendance = await usersService.markAttendance({
    cafeId: req.auth.cafeId,
    input: req.validated.body,
  });
  return sendSuccess(res, { attendance }, 'Attendance recorded.');
});

