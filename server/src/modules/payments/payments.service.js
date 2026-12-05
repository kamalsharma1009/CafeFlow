import { prisma } from '../../config/prisma.js';
import { getPaymentProviderAdapter } from '../../providers/payments/index.js';
import { AppError } from '../../utils/appError.js';

function toPaise(val) {
  return Math.round(Number(val) * 100);
}

function paiseToFixed(paise) {
  return (paise / 100).toFixed(2);
}

function computeOrderPaymentStatus(paidPaise, totalPaise) {
  if (paidPaise <= 0) return 'PENDING';
  if (paidPaise >= totalPaise) return 'PAID';
  return 'PARTIALLY_PAID';
}

/**
 * Record an offline/POS payment (CASH, UPI, CARD) or initiate an online gateway payment (RAZORPAY, CASHFREE).
 * Supports split payments and prevents overpayment atomically.
 */
export async function createPayment({ cafeId, userId, input }) {
  if (input.idempotencyKey) {
    const existing = await prisma.payment.findFirst({
      where: { cafeId, idempotencyKey: input.idempotencyKey },
    });
    if (existing) {
      return { payment: existing, isIdempotentReplay: true };
    }
  }

  const provider = input.provider || (input.method === 'ONLINE' ? 'RAZORPAY' : input.method);
  const isOnlineGateway = provider === 'RAZORPAY' || provider === 'CASHFREE';
  const amountPaise = toPaise(input.amount);

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: input.orderId, cafeId },
      select: {
        id: true,
        cafeId: true,
        branchId: true,
        orderNumber: true,
        status: true,
        totalAmount: true,
        paidAmount: true,
        customerName: true,
        customerPhone: true,
      },
    });

    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.status === 'CANCELLED' || order.status === 'REJECTED') {
      throw new AppError(`Cannot accept payment for a ${order.status.toLowerCase()} order.`, 409);
    }

    const totalPaise = toPaise(order.totalAmount);
    const currentPaidPaise = toPaise(order.paidAmount);
    const remainingPaise = totalPaise - currentPaidPaise;

    if (amountPaise > remainingPaise) {
      throw new AppError(
        `Payment amount (${paiseToFixed(amountPaise)}) exceeds remaining balance (${paiseToFixed(remainingPaise)}).`,
        409
      );
    }

    if (isOnlineGateway) {
      const adapter = getPaymentProviderAdapter(provider);
      const gatewayResult = await adapter.createGatewayOrder({
        amountPaise,
        currency: 'INR',
        receipt: `${order.orderNumber}-${Date.now()}`,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
      });

      const payment = await tx.payment.create({
        data: {
          cafeId,
          branchId: order.branchId,
          orderId: order.id,
          provider,
          method: input.method,
          status: 'PENDING',
          amount: paiseToFixed(amountPaise),
          providerOrderId: gatewayResult.providerOrderId,
          idempotencyKey: input.idempotencyKey ?? null,
          metadata: gatewayResult.paymentSessionId
            ? { paymentSessionId: gatewayResult.paymentSessionId }
            : {},
          createdById: userId,
        },
      });

      return { payment, isIdempotentReplay: false };
    }

    // Immediate POS settlement (CASH / UPI / CARD)
    const nextPaidPaise = currentPaidPaise + amountPaise;
    const nextPaymentStatus = computeOrderPaymentStatus(nextPaidPaise, totalPaise);

    const payment = await tx.payment.create({
      data: {
        cafeId,
        branchId: order.branchId,
        orderId: order.id,
        provider,
        method: input.method,
        status: 'SUCCEEDED',
        amount: paiseToFixed(amountPaise),
        providerPaymentId: input.providerPaymentId ?? null,
        idempotencyKey: input.idempotencyKey ?? null,
        paidAt: new Date(),
        createdById: userId,
      },
    });

    await tx.order.update({
      where: { id: order.id },
      data: {
        paidAmount: paiseToFixed(nextPaidPaise),
        paymentStatus: nextPaymentStatus,
      },
    });

    return { payment, isIdempotentReplay: false };
  });
}

/**
 * Create a refund against a succeeded payment and update order paymentStatus.
 */
export async function createRefund({ cafeId, userId, input }) {
  const refundPaise = toPaise(input.amount);

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: { id: input.paymentId, cafeId },
      include: {
        order: {
          select: { id: true, totalAmount: true, paidAmount: true },
        },
        refunds: {
          where: { status: 'SUCCEEDED' },
          select: { amount: true },
        },
      },
    });

    if (!payment) {
      throw new AppError('Payment not found.', 404);
    }

    if (payment.status !== 'SUCCEEDED') {
      throw new AppError('Only succeeded payments can be refunded.', 409);
    }

    const paymentPaise = toPaise(payment.amount);
    const alreadyRefundedPaise = payment.refunds.reduce((sum, r) => sum + toPaise(r.amount), 0);
    const refundablePaise = paymentPaise - alreadyRefundedPaise;

    if (refundPaise > refundablePaise) {
      throw new AppError(
        `Refund amount (${paiseToFixed(refundPaise)}) exceeds refundable balance (${paiseToFixed(refundablePaise)}).`,
        409
      );
    }

    const refund = await tx.refund.create({
      data: {
        cafeId,
        orderId: payment.orderId,
        paymentId: payment.id,
        amount: paiseToFixed(refundPaise),
        reason: input.reason,
        status: 'SUCCEEDED',
        createdById: userId,
      },
    });

    const isFullPaymentRefund = alreadyRefundedPaise + refundPaise >= paymentPaise;
    if (isFullPaymentRefund) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'REFUNDED' },
      });
    }

    const currentOrderPaidPaise = toPaise(payment.order.paidAmount);
    const nextOrderPaidPaise = Math.max(0, currentOrderPaidPaise - refundPaise);
    const nextOrderPaymentStatus = nextOrderPaidPaise === 0 ? 'REFUNDED' : 'PARTIALLY_REFUNDED';

    await tx.order.update({
      where: { id: payment.orderId },
      data: {
        paidAmount: paiseToFixed(nextOrderPaidPaise),
        paymentStatus: nextOrderPaymentStatus,
      },
    });

    return refund;
  });
}

/**
 * Verify and process a payment gateway webhook (Razorpay / Cashfree).
 */
export async function handleProviderWebhook({ providerParam, rawBody, headers, body }) {
  const providerName = providerParam.toUpperCase();
  const adapter = getPaymentProviderAdapter(providerName);

  const valid = adapter.verifyWebhookSignature({ rawBody, headers });
  if (!valid) {
    throw new AppError('Invalid webhook signature.', 401);
  }

  let providerOrderId = null;
  let providerPaymentId = null;
  let isCaptured = false;
  let isFailed = false;

  if (providerName === 'RAZORPAY') {
    const entity = body?.payload?.payment?.entity;
    providerOrderId = entity?.order_id ?? null;
    providerPaymentId = entity?.id ?? null;
    isCaptured = body?.event === 'payment.captured' || body?.event === 'order.paid';
    isFailed = body?.event === 'payment.failed';
  } else if (providerName === 'CASHFREE') {
    providerOrderId = body?.data?.order?.order_id ?? null;
    providerPaymentId = body?.data?.payment?.cf_payment_id
      ? String(body.data.payment.cf_payment_id)
      : null;
    isCaptured = body?.type === 'PAYMENT_SUCCESS_WEBHOOK';
    isFailed = body?.type === 'PAYMENT_FAILED_WEBHOOK';
  }

  if (!providerOrderId || (!isCaptured && !isFailed)) {
    return { processed: false, reason: 'Ignored webhook event.' };
  }

  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findFirst({
      where: { provider: providerName, providerOrderId },
      include: {
        order: { select: { id: true, totalAmount: true, paidAmount: true } },
      },
    });

    if (!payment) {
      return { processed: false, reason: 'Matching payment record not found.' };
    }

    if (payment.status === 'SUCCEEDED') {
      return { processed: true, idempotent: true };
    }

    if (isFailed) {
      await tx.payment.update({
        where: { id: payment.id },
        data: { status: 'FAILED', providerPaymentId },
      });
      return { processed: true, status: 'FAILED' };
    }

    const updated = await tx.payment.updateMany({
      where: { id: payment.id, status: 'PENDING' },
      data: {
        status: 'SUCCEEDED',
        providerPaymentId,
        paidAt: new Date(),
      },
    });

    if (updated.count !== 1) {
      return { processed: true, idempotent: true };
    }

    const nextPaidPaise = toPaise(payment.order.paidAmount) + toPaise(payment.amount);
    const totalPaise = toPaise(payment.order.totalAmount);

    await tx.order.update({
      where: { id: payment.orderId },
      data: {
        paidAmount: paiseToFixed(nextPaidPaise),
        paymentStatus: computeOrderPaymentStatus(nextPaidPaise, totalPaise),
      },
    });

    return { processed: true, status: 'SUCCEEDED' };
  });
}

