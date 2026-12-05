import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../config/prisma.js';
import { authenticate } from '../../middleware/authenticate.js';
import { requireOwner } from '../../middleware/authorize.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import { asyncHandler } from '../../utils/asyncHandler.js';

const updateSubscriptionSchema = {
  body: z
    .object({
      plan: z.enum(['FREE_TRIAL', 'STARTER', 'GROWTH', 'ENTERPRISE']),
      maxBranches: z.coerce.number().int().min(1).max(1000).optional(),
      maxUsers: z.coerce.number().int().min(1).max(10000).optional(),
      features: z.record(z.boolean()).optional(),
    })
    .strict(),
};

const router = Router();
router.use(authenticate, tenantContext);

router.get(
  '/current',
  asyncHandler(async (req, res) => {
    let subscription = await prisma.subscription.findUnique({
      where: { cafeId: req.auth.cafeId },
    });

    if (!subscription) {
      subscription = await prisma.subscription.create({
        data: {
          cafeId: req.auth.cafeId,
          plan: 'FREE_TRIAL',
          status: 'TRIALING',
          maxBranches: 1,
          maxUsers: 5,
          features: { pos: true, qrOrdering: true, inventory: true, kds: true },
        },
      });
    }

    return sendSuccess(res, { subscription }, 'Subscription retrieved.');
  })
);

router.patch(
  '/current',
  requireOwner,
  validate(updateSubscriptionSchema),
  asyncHandler(async (req, res) => {
    const { plan, maxBranches, maxUsers, features } = req.validated.body;
    const subscription = await prisma.subscription.upsert({
      where: { cafeId: req.auth.cafeId },
      create: {
        cafeId: req.auth.cafeId,
        plan,
        status: 'ACTIVE',
        maxBranches: maxBranches ?? 5,
        maxUsers: maxUsers ?? 25,
        features: features ?? { pos: true, qrOrdering: true, inventory: true, kds: true },
      },
      update: {
        plan,
        status: 'ACTIVE',
        ...(maxBranches !== undefined ? { maxBranches } : {}),
        ...(maxUsers !== undefined ? { maxUsers } : {}),
        ...(features !== undefined ? { features } : {}),
      },
    });

    return sendSuccess(res, { subscription }, 'Subscription updated.');
  })
);

export default router;

