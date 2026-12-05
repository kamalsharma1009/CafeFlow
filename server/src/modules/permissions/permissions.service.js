import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

export async function listRoles(cafeId) {
  return prisma.role.findMany({
    where: { cafeId },
    include: {
      rolePermissions: {
        include: { permission: true },
      },
      _count: { select: { userRoles: true } },
    },
    orderBy: { name: 'asc' },
  });
}

export async function createRole(cafeId, input) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.role.findFirst({
      where: { cafeId, name: { equals: input.name, mode: 'insensitive' } },
      select: { id: true },
    });
    if (existing) {
      throw new AppError(`Role "${input.name}" already exists.`, 409);
    }

    const permissionIds = [];
    for (const perm of input.permissions || []) {
      const record = await tx.permission.upsert({
        where: { resource_action: { resource: perm.resource, action: perm.action } },
        create: { resource: perm.resource, action: perm.action },
        update: {},
        select: { id: true },
      });
      permissionIds.push(record.id);
    }

    return tx.role.create({
      data: {
        cafeId,
        name: input.name,
        description: input.description ?? null,
        rolePermissions: {
          create: permissionIds.map((permissionId) => ({ permissionId })),
        },
      },
      include: {
        rolePermissions: { include: { permission: true } },
      },
    });
  });
}

export async function assignRolesToUser(cafeId, targetUserId, roleIds) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.findFirst({
      where: { id: targetUserId, cafeId },
      select: { id: true, isPrimaryOwner: true },
    });
    if (!user) throw new AppError('User not found.', 404);

    if (roleIds.length > 0) {
      const roles = await tx.role.findMany({
        where: { id: { in: roleIds }, cafeId, isActive: true },
        select: { id: true },
      });
      if (roles.length !== roleIds.length) {
        throw new AppError('One or more roles are invalid for this cafe.', 404);
      }
    }

    await tx.userRole.deleteMany({ where: { userId: targetUserId, cafeId } });
    if (roleIds.length > 0) {
      await tx.userRole.createMany({
        data: roleIds.map((roleId) => ({ cafeId, userId: targetUserId, roleId })),
      });
    }

    return tx.userRole.findMany({
      where: { userId: targetUserId, cafeId },
      include: { role: true },
    });
  });
}

