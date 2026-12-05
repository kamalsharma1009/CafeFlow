import PDFDocument from 'pdfkit';

/**
 * Render an Indian cafe/restaurant invoice or bill of supply as a PDF Buffer using PDFKit.
 * @param {object} invoice
 * @returns {Promise<Buffer>}
 */
export function renderInvoicePdfBuffer(invoice) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 40 });
    const chunks = [];

    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const title = invoice.taxMode === 'GST_REGULAR' ? 'TAX INVOICE' : 'BILL OF SUPPLY';

    doc.fontSize(18).text(invoice.sellerName, { align: 'center' });
    if (invoice.sellerAddress) {
      doc.fontSize(9).text(invoice.sellerAddress, { align: 'center' });
    }
    if (invoice.sellerGstin) {
      doc.fontSize(9).text(`GSTIN: ${invoice.sellerGstin}`, { align: 'center' });
    }

    doc.moveDown(0.8);
    doc.fontSize(13).text(title, { align: 'center', underline: true });
    doc.moveDown(0.8);

    doc.fontSize(10);
    doc.text(`Invoice No: ${invoice.invoiceNumber}`);
    doc.text(`Date: ${new Date(invoice.issuedAt).toLocaleString('en-IN')}`);
    if (invoice.buyerName) doc.text(`Customer: ${invoice.buyerName}`);
    if (invoice.buyerPhone) doc.text(`Phone: ${invoice.buyerPhone}`);
    if (invoice.buyerGstin) doc.text(`Customer GSTIN: ${invoice.buyerGstin}`);

    doc.moveDown(1);
    doc.fontSize(10).text('Item', 40, doc.y, { continued: true });
    doc.text('Qty', 280, doc.y, { width: 50, align: 'right', continued: true });
    doc.text('Rate', 340, doc.y, { width: 70, align: 'right', continued: true });
    doc.text('Total', 420, doc.y, { width: 120, align: 'right' });
    doc.moveTo(40, doc.y + 4).lineTo(550, doc.y + 4).stroke();
    doc.moveDown(0.6);

    for (const item of invoice.items || []) {
      const y = doc.y;
      doc.fontSize(9);
      doc.text(item.description, 40, y, { width: 230 });
      doc.text(String(item.quantity), 280, y, { width: 50, align: 'right' });
      doc.text(`Rs. ${Number(item.unitPrice).toFixed(2)}`, 340, y, { width: 70, align: 'right' });
      doc.text(`Rs. ${Number(item.lineTotal).toFixed(2)}`, 420, y, { width: 120, align: 'right' });
      doc.moveDown(0.4);
    }

    doc.moveTo(40, doc.y + 4).lineTo(550, doc.y + 4).stroke();
    doc.moveDown(0.8);

    doc.fontSize(10);
    doc.text(`Subtotal: Rs. ${Number(invoice.subtotalAmount).toFixed(2)}`, { align: 'right' });
    if (invoice.taxMode === 'GST_REGULAR') {
      doc.text(`CGST: Rs. ${Number(invoice.cgstAmount).toFixed(2)}`, { align: 'right' });
      doc.text(`SGST: Rs. ${Number(invoice.sgstAmount).toFixed(2)}`, { align: 'right' });
    }
    doc.fontSize(12).text(`Grand Total: Rs. ${Number(invoice.totalAmount).toFixed(2)}`, {
      align: 'right',
    });

    doc.moveDown(1.5);
    doc.fontSize(9).text('Thank you for visiting!', { align: 'center' });

    doc.end();
  });
}

