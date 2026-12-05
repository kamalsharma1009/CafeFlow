import crypto from 'node:crypto';
import { prisma } from '../../config/prisma.js';
import { renderInvoicePdfBuffer } from '../../providers/pdf/invoicePdf.js';
import { AppError } from '../../utils/appError.js';

function toPaise(val) {
  return Math.round(Number(val) * 100);
}

function paiseToFixed(paise) {
  return (paise / 100).toFixed(2);
}

function generateInvoiceNumber() {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  const randomPart = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INV-${datePart}-${randomPart}`;
}

export async function generateInvoiceForOrder(cafeId, { orderId, buyerGstin = null }) {
  const existing = await prisma.invoice.findFirst({
    where: { orderId, cafeId },
    include: { items: true },
  });

  if (existing) {
    return { invoice: existing, isExisting: true };
  }

  return prisma.$transaction(async (tx) => {
    const order = await tx.order.findFirst({
      where: { id: orderId, cafeId },
      include: {
        cafe: true,
        branch: true,
        customer: true,
        items: true,
      },
    });

    if (!order) {
      throw new AppError('Order not found.', 404);
    }

    if (order.status === 'CANCELLED' || order.status === 'REJECTED') {
      throw new AppError(`Cannot generate invoice for a ${order.status.toLowerCase()} order.`, 409);
    }

    const isRegularGst = order.cafe.taxMode === 'GST_REGULAR';
    const subtotalPaise = toPaise(order.subtotalAmount);
    const discountPaise = toPaise(order.discountAmount);

    let totalCgstPaise = 0;
    let totalSgstPaise = 0;

    const invoiceItems = order.items.map((item) => {
      const lineTaxPaise = isRegularGst ? toPaise(item.lineTax) : 0;
      const cgstPaise = Math.floor(lineTaxPaise / 2);
      const sgstPaise = lineTaxPaise - cgstPaise;

      totalCgstPaise += cgstPaise;
      totalSgstPaise += sgstPaise;

      const label = item.variantName
        ? `${item.productName} (${item.variantName})`
        : item.productName;

      return {
        cafeId,
        description: label,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        taxRate: isRegularGst ? item.taxRate : '0.00',
        cgstAmount: paiseToFixed(cgstPaise),
        sgstAmount: paiseToFixed(sgstPaise),
        taxAmount: paiseToFixed(lineTaxPaise),
        lineTotal: item.lineTotal,
      };
    });

    const totalTaxPaise = totalCgstPaise + totalSgstPaise;
    const totalPaise = subtotalPaise - discountPaise + totalTaxPaise;

    const addressParts = [
      order.branch.address,
      order.branch.city,
      order.branch.state,
      order.branch.pincode,
    ].filter(Boolean);

    const invoice = await tx.invoice.create({
      data: {
        cafeId,
        branchId: order.branchId,
        orderId: order.id,
        customerId: order.customerId ?? null,
        invoiceNumber: generateInvoiceNumber(),
        taxMode: order.cafe.taxMode,
        sellerName: `${order.cafe.name} - ${order.branch.name}`,
        sellerGstin: order.cafe.gstin ?? null,
        sellerAddress: addressParts.length > 0 ? addressParts.join(', ') : null,
        buyerName: order.customer?.fullName ?? order.customerName ?? null,
        buyerPhone: order.customer?.phone ?? order.customerPhone ?? null,
        buyerGstin: buyerGstin ?? order.customer?.gstin ?? null,
        subtotalAmount: paiseToFixed(subtotalPaise),
        discountAmount: paiseToFixed(discountPaise),
        cgstAmount: paiseToFixed(totalCgstPaise),
        sgstAmount: paiseToFixed(totalSgstPaise),
        igstAmount: '0.00',
        totalTaxAmount: paiseToFixed(totalTaxPaise),
        totalAmount: paiseToFixed(totalPaise),
        items: {
          create: invoiceItems,
        },
      },
      include: { items: true },
    });

    return { invoice, isExisting: false };
  });
}

export async function listInvoices(cafeId, { branchId, page, limit }) {
  const where = {
    cafeId,
    ...(branchId ? { branchId } : {}),
  };

  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    prisma.invoice.findMany({
      where,
      include: { items: true },
      orderBy: { issuedAt: 'desc' },
      skip,
      take: limit,
    }),
    prisma.invoice.count({ where }),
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

export async function getInvoiceById(cafeId, invoiceId) {
  const invoice = await prisma.invoice.findFirst({
    where: { id: invoiceId, cafeId },
    include: { items: true },
  });

  if (!invoice) {
    throw new AppError('Invoice not found.', 404);
  }

  return invoice;
}

export async function getInvoicePdf(cafeId, invoiceId) {
  const invoice = await getInvoiceById(cafeId, invoiceId);
  const buffer = await renderInvoicePdfBuffer(invoice);
  return { invoice, buffer };
}

