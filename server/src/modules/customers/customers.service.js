import { prisma } from '../../config/prisma.js';
import { AppError } from '../../utils/appError.js';

export async function listCustomers(cafeId, { search, page, limit }) {
  const where = {
    cafeId,
    isActive: true,
    ...(search
      ? {
          OR: [
            { fullName: { contains: search, mode: 'insensitive' } },
            { phone: { contains: search, mode: 'insensitive' } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}),
  };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      include: { consents: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.customer.count({ where }),
  ]);

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit) || 1,
    },
  };
}

export async function getCustomerById(cafeId, customerId) {
  const customer = await prisma.customer.findFirst({
    where: { id: customerId, cafeId },
    include: {
      consents: true,
      orders: {
        orderBy: { createdAt: 'desc' },
        take: 10,
        select: {
          id: true,
          orderNumber: true,
          status: true,
          paymentStatus: true,
          totalAmount: true,
          createdAt: true,
        },
      },
    },
  });

  if (!customer) {
    throw new AppError('Customer not found.', 404);
  }

  return customer;
}

export async function createCustomer(cafeId, input) {
  const { consents = [], ...customerData } = input;

  return prisma.$transaction(async (tx) => {
    if (customerData.phone) {
      const dupPhone = await tx.customer.findFirst({
        where: { cafeId, phone: customerData.phone },
        select: { id: true },
      });
      if (dupPhone) {
        throw new AppError('A customer with this phone number already exists.', 409);
      }
    }

    if (customerData.email) {
      const dupEmail = await tx.customer.findFirst({
        where: { cafeId, email: customerData.email },
        select: { id: true },
      });
      if (dupEmail) {
        throw new AppError('A customer with this email already exists.', 409);
      }
    }

    const now = new Date();
    return tx.customer.create({
      data: {
        cafeId,
        fullName: customerData.fullName,
        phone: customerData.phone ?? null,
        email: customerData.email ?? null,
        gstin: customerData.gstin ?? null,
        notes: customerData.notes ?? null,
        ...(consents.length > 0
          ? {
              consents: {
                create: consents.map((c) => ({
                  cafeId,
                  channel: c.channel,
                  purpose: c.purpose,
                  granted: c.granted,
                  grantedAt: c.granted ? now : null,
                  revokedAt: c.granted ? null : now,
                  source: c.source ?? 'POS',
                })),
              },
            }
          : {}),
      },
      include: { consents: true },
    });
  });
}

export async function updateCustomer(cafeId, customerId, input) {
  const existing = await prisma.customer.findFirst({
    where: { id: customerId, cafeId },
    select: { id: true },
  });

  if (!existing) {
    throw new AppError('Customer not found.', 404);
  }

  return prisma.customer.update({
    where: { id: customerId },
    data: input,
    include: { consents: true },
  });
}

export async function upsertCustomerConsents(cafeId, customerId, consents) {
  return prisma.$transaction(async (tx) => {
    const existing = await tx.customer.findFirst({
      where: { id: customerId, cafeId },
      select: { id: true },
    });

    if (!existing) {
      throw new AppError('Customer not found.', 404);
    }

    const now = new Date();
    const results = [];

    for (const c of consents) {
      const record = await tx.customerConsent.upsert({
        where: {
          customerId_channel_purpose: {
            customerId,
            channel: c.channel,
            purpose: c.purpose,
          },
        },
        create: {
          cafeId,
          customerId,
          channel: c.channel,
          purpose: c.purpose,
          granted: c.granted,
          grantedAt: c.granted ? now : null,
          revokedAt: c.granted ? null : now,
          source: c.source ?? 'POS',
        },
        update: {
          granted: c.granted,
          grantedAt: c.granted ? now : undefined,
          revokedAt: c.granted ? null : now,
          source: c.source ?? undefined,
        },
      });
      results.push(record);
    }

    return results;
  });
}

