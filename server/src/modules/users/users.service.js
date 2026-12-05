import bcrypt from 'bcryptjs';
import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';
import { recordAuditLog } from '../../utils/audit.js';

export async function listEmployees(cafeId, branchId = undefined) {
  return prisma.employee.findMany({
    where: { cafeId, ...(branchId ? { branchId } : {}) },
    include: {
      branch: { select: { id: true, name: true, code: true } },
      user: {
        select: {
          id: true,
          email: true,
          isOwner: true,
          isPrimaryOwner: true,
          isActive: true,
          userRoles: { include: { role: { select: { id: true, name: true } } } },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  });
}

export async function createEmployee({ cafeId, actorUserId, input }) {
  return prisma.$transaction(async (tx) => {
    if (input.branchId) {
      const branch = await tx.branch.findFirst({
        where: { id: input.branchId, cafeId, isActive: true },
        select: { id: true },
      });
      if (!branch) throw new AppError('Branch not found or inactive for this cafe.', 404);
    }

    let createdUserId = null;
    if (input.createLogin) {
      const existingUser = await tx.user.findUnique({
        where: { email: input.email },
        select: { id: true },
      });
      if (existingUser) {
        throw new AppError('An account with this email already exists.', 409);
      }

      if (input.roleIds?.length > 0) {
        const roles = await tx.role.findMany({
          where: { id: { in: input.roleIds }, cafeId, isActive: true },
          select: { id: true },
        });
        if (roles.length !== input.roleIds.length) {
          throw new AppError('One or more roles are invalid for this cafe.', 404);
        }
      }

      const passwordHash = await bcrypt.hash(input.password, 12);
      const user = await tx.user.create({
        data: {
          cafeId,
          branchId: input.branchId ?? null,
          fullName: input.fullName,
          email: input.email,
          phone: input.phone ?? null,
          passwordHash,
          isOwner: false,
          isPrimaryOwner: false,
          isActive: true,
          ...(input.roleIds?.length > 0
            ? {
                userRoles: {
                  create: input.roleIds.map((roleId) => ({ cafeId, roleId })),
                },
              }
            : {}),
        },
        select: { id: true },
      });
      createdUserId = user.id;
    }

    const employee = await tx.employee.create({
      data: {
        cafeId,
        branchId: input.branchId ?? null,
        userId: createdUserId,
        fullName: input.fullName,
        phone: input.phone ?? null,
        email: input.email ?? null,
        designation: input.designation,
        salary: input.salary !== undefined && input.salary !== null ? Number(input.salary).toFixed(2) : null,
        joinedAt: input.joinedAt ? new Date(`${input.joinedAt}T00:00:00.000Z`) : null,
      },
      include: {
        user: { select: { id: true, email: true, isOwner: true, isActive: true } },
      },
    });

    await recordAuditLog({
      cafeId,
      userId: actorUserId,
      action: 'EMPLOYEE_CREATED',
      resource: 'employees',
      resourceId: employee.id,
      details: { createLogin: input.createLogin, designation: input.designation },
    });

    return employee;
  });
}

/**
 * Update employee/user status or branch assignment.
 * Enforces primary-owner invariants: primary owner can NEVER be demoted or deactivated.
 */
export async function updateUserStatus({ cafeId, actorUserId, targetUserId, input }) {
  return prisma.$transaction(async (tx) => {
    const target = await tx.user.findFirst({
      where: { id: targetUserId, cafeId },
      select: { id: true, isPrimaryOwner: true, isOwner: true, isActive: true },
    });

    if (!target) {
      throw new AppError('User not found.', 404);
    }

    if (target.isPrimaryOwner) {
      if (input.isActive === false) {
        throw new AppError('The primary owner account cannot be deactivated.', 403);
      }
      if (input.isOwner === false) {
        throw new AppError('The primary owner cannot lose owner privileges.', 403);
      }
    }

    if (input.branchId) {
      const branch = await tx.branch.findFirst({
        where: { id: input.branchId, cafeId, isActive: true },
        select: { id: true },
      });
      if (!branch) {
        throw new AppError('Branch not found or inactive for this cafe.', 404);
      }
    }

    const updated = await tx.user.update({
      where: { id: target.id },
      data: {
        ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
        ...(input.isOwner !== undefined ? { isOwner: input.isOwner } : {}),
        ...(input.branchId !== undefined ? { branchId: input.branchId } : {}),
        // Increment tokenVersion if deactivated so active JWTs are immediately rejected
        ...(input.isActive === false ? { tokenVersion: { increment: 1 } } : {}),
      },
      select: {
        id: true,
        fullName: true,
        email: true,
        branchId: true,
        isOwner: true,
        isPrimaryOwner: true,
        isActive: true,
      },
    });

    await recordAuditLog({
      cafeId,
      userId: actorUserId,
      action: 'USER_STATUS_UPDATED',
      resource: 'users',
      resourceId: target.id,
      details: input,
    });

    return updated;
  });
}

export async function markAttendance({ cafeId, input }) {
  const employee = await prisma.employee.findFirst({
    where: { id: input.employeeId, cafeId, isActive: true },
    select: { id: true, branchId: true },
  });

  if (!employee) throw new AppError('Employee not found or inactive.', 404);
  if (!employee.branchId) {
    throw new AppError('Employee must be assigned to a branch to mark attendance.', 400);
  }

  const dateObj = new Date(`${input.date}T00:00:00.000Z`);

  return prisma.attendance.upsert({
    where: {
      employeeId_date: {
        employeeId: employee.id,
        date: dateObj,
      },
    },
    create: {
      cafeId,
      branchId: employee.branchId,
      employeeId: employee.id,
      date: dateObj,
      status: input.status,
      checkInAt: input.status === 'PRESENT' || input.status === 'HALF_DAY' ? new Date() : null,
      notes: input.notes ?? null,
    },
    update: {
      status: input.status,
      notes: input.notes ?? undefined,
    },
  });
}

