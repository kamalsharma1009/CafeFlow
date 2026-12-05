import { prisma } from '../config/prisma.js';

/**
 * Record an immutable audit log entry for security-sensitive actions.
 */
export async function recordAuditLog({
  cafeId,
  userId = null,
  action,
  resource,
  resourceId = null,
  details = {},
  ipAddress = null,
}) {
  return prisma.auditLog.create({
    data: {
      cafeId,
      userId,
      action,
      resource,
      resourceId,
      details,
      ipAddress,
    },
  });
}

