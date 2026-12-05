import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Plus,
} from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  EmptyState,
  ErrorState,
  Input,
  SkeletonCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/index.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { handleApiError } from '../../../services/api/errorHandler.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { formatCurrency, formatDateTime } from '../../../utils/formatters.js';
import { createInvoiceFormSchema } from '../schemas/invoiceSchemas.js';
import {
  createInvoiceRequest,
  downloadInvoicePdfRequest,
  getSalesReportRequest,
  getTopProductsReportRequest,
  listInvoicesRequest,
} from '../services/analyticsService.js';

/**
 * Reports & GST Invoices Page (`/app/reports`).
 */
export function ReportsPage() {
  const { currentBranch } = useBranch();
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const branchId = currentBranch?.id;

  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [fromDate, setFromDate] = useState(thirtyDaysAgo);
  const [toDate, setToDate] = useState(today);
  const [invoicePage, setInvoicePage] = useState(1);
  const [invoiceModalOpen, setInvoiceModalOpen] = useState(false);
  const [invoiceFormError, setInvoiceFormError] = useState('');

  const {
    data: salesReport,
    isLoading: salesLoading,
    isError: salesError,
    error: salesErrObj,
    refetch: refetchSales,
  } = useQuery({
    queryKey: ['reports-sales', { branchId, fromDate, toDate }],
    queryFn: () => getSalesReportRequest({ branchId, from: fromDate, to: toDate }),
  });

  const { data: topProducts = [], isLoading: topLoading } = useQuery({
    queryKey: ['reports-top-products', { branchId, fromDate, toDate }],
    queryFn: () =>
      getTopProductsReportRequest({ branchId, from: fromDate, to: toDate, limit: 10 }),
  });

  const {
    data: invoicesData,
    isLoading: invLoading,
    isError: invError,
    error: invErrObj,
    refetch: refetchInvoices,
  } = useQuery({
    queryKey: ['invoices', { branchId, page: invoicePage }],
    queryFn: () => listInvoicesRequest({ branchId, page: invoicePage, limit: 20 }),
  });

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createInvoiceFormSchema),
    defaultValues: { orderId: '', buyerGstin: '' },
  });

  const createInvoiceMutation = useMutation({
    mutationFn: (values) => createInvoiceRequest(values),
    onSuccess: async (invoice) => {
      await queryClient.invalidateQueries({ queryKey: ['invoices'] });
      showToast({
        title: 'Invoice ready',
        description: `GST Invoice ${invoice.invoiceNumber} generated.`,
        variant: 'success',
      });
      setInvoiceModalOpen(false);
      reset();
      setInvoiceFormError('');
    },
    onError: (err) => {
      const normalized = handleApiError(err, setError);
      setInvoiceFormError(normalized.message);
    },
  });

  const handleDownloadPdf = async (invoice) => {
    try {
      const blob = await downloadInvoicePdfRequest(invoice.id);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${invoice.invoiceNumber || 'invoice'}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (err) {
      showToast({
        title: 'PDF download failed',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    }
  };

  const invoices = invoicesData?.items || [];
  const invoicePagination = invoicesData?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            Sales Reports &amp; GST Invoices
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Analyze sales breakdown, top products, and download GST tax invoice PDFs.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          <Input
            label="From"
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
          />
          <Input
            label="To"
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
          />
        </div>
      </div>

      {/* Sales Summary */}
      {salesLoading ? (
        <SkeletonCard />
      ) : salesError ? (
        <ErrorState
          title="Unable to load sales report"
          message={salesErrObj?.message}
          onRetry={() => refetchSales()}
        />
      ) : salesReport ? (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-text-secondary">Orders</CardTitle>
              </CardHeader>
              <CardContent className="pt-2 text-2xl font-semibold">
                {salesReport.orderCount}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-text-secondary">Net Sales</CardTitle>
              </CardHeader>
              <CardContent className="pt-2 text-2xl font-semibold">
                {formatCurrency(salesReport.netSales)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-text-secondary">Total GST</CardTitle>
              </CardHeader>
              <CardContent className="pt-2 text-2xl font-semibold">
                {formatCurrency(salesReport.totalTax)}
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-xs uppercase text-text-secondary">Gross Sales</CardTitle>
              </CardHeader>
              <CardContent className="pt-2 text-2xl font-semibold text-brand">
                {formatCurrency(salesReport.grossSales)}
              </CardContent>
            </Card>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">By Channel</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm">
                {Object.entries(salesReport.bySource || {}).length === 0 ? (
                  <p className="text-xs text-text-muted">No channel sales in range.</p>
                ) : (
                  Object.entries(salesReport.bySource).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-text-secondary">{k}</span>
                      <span className="font-medium">{formatCurrency(v)}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">By Order Type</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm">
                {Object.entries(salesReport.byType || {}).length === 0 ? (
                  <p className="text-xs text-text-muted">No order-type data in range.</p>
                ) : (
                  Object.entries(salesReport.byType).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-text-secondary">{k.replace('_', ' ')}</span>
                      <span className="font-medium">{formatCurrency(v)}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">By Payment Method</CardTitle>
              </CardHeader>
              <CardContent className="space-y-1.5 text-sm">
                {Object.entries(salesReport.byPaymentMethod || {}).length === 0 ? (
                  <p className="text-xs text-text-muted">No collected payments in range.</p>
                ) : (
                  Object.entries(salesReport.byPaymentMethod).map(([k, v]) => (
                    <div key={k} className="flex justify-between">
                      <span className="text-text-secondary">{k}</span>
                      <span className="font-medium">{formatCurrency(v)}</span>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      ) : null}

      {/* Top Selling Products */}
      <section aria-label="Top Selling Products" className="space-y-3">
        <h2 className="text-lg font-semibold text-text-primary">Top Selling Products</h2>
        {topLoading ? (
          <SkeletonCard />
        ) : topProducts.length === 0 ? (
          <EmptyState
            title="No product sales in selected range"
            description="Complete POS or QR orders to populate top-selling items."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Quantity Sold</TableHead>
                <TableHead className="text-right">Revenue</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topProducts.map((item) => (
                <TableRow key={item.productId}>
                  <TableCell className="font-medium">{item.productName}</TableCell>
                  <TableCell>{item.quantitySold}</TableCell>
                  <TableCell className="text-right font-medium">
                    {formatCurrency(item.revenue)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      {/* GST Invoices */}
      <section aria-label="GST Invoices" className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">GST Tax Invoices</h2>
          <Button
            size="sm"
            onClick={() => {
              setInvoiceFormError('');
              setInvoiceModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Generate Invoice
          </Button>
        </div>

        {invLoading ? (
          <SkeletonCard />
        ) : invError ? (
          <ErrorState
            title="Unable to load invoices"
            message={invErrObj?.message}
            onRetry={() => refetchInvoices()}
          />
        ) : invoices.length === 0 ? (
          <EmptyState
            icon={FileText}
            title="No GST invoices generated yet"
            description="Generate an invoice from an order to download a printable PDF."
          />
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Invoice #</TableHead>
                  <TableHead>Tax Mode</TableHead>
                  <TableHead>CGST / SGST</TableHead>
                  <TableHead>Total</TableHead>
                  <TableHead>Issued</TableHead>
                  <TableHead className="text-right">PDF</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.map((inv) => (
                  <TableRow key={inv.id}>
                    <TableCell className="font-mono text-xs font-semibold">
                      {inv.invoiceNumber}
                    </TableCell>
                    <TableCell>
                      <Badge variant="neutral">{inv.taxMode}</Badge>
                    </TableCell>
                    <TableCell className="text-xs text-text-secondary">
                      {formatCurrency(inv.cgstAmount)} / {formatCurrency(inv.sgstAmount)}
                    </TableCell>
                    <TableCell className="font-medium">{formatCurrency(inv.totalAmount)}</TableCell>
                    <TableCell className="text-xs text-text-secondary">
                      {formatDateTime(inv.issuedAt || inv.createdAt)}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button variant="outline" size="sm" onClick={() => handleDownloadPdf(inv)}>
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        Download PDF
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>

            {invoicePagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-2">
                <p className="text-xs text-text-secondary">
                  Page {invoicePagination.page} of {invoicePagination.totalPages}
                </p>
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={invoicePage <= 1}
                    onClick={() => setInvoicePage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-4 w-4" /> Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={invoicePage >= invoicePagination.totalPages}
                    onClick={() => setInvoicePage((p) => p + 1)}
                  >
                    Next <ChevronRight className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </section>

      <Dialog
        open={invoiceModalOpen}
        onClose={() => !createInvoiceMutation.isPending && setInvoiceModalOpen(false)}
        title="Generate GST Invoice"
        description="Create or retrieve the GST invoice for an existing order ID."
      >
        <form
          onSubmit={handleSubmit((values) => {
            setInvoiceFormError('');
            createInvoiceMutation.mutate(values);
          })}
          noValidate
          className="space-y-4"
        >
          {invoiceFormError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-sm text-danger-foreground"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
              <span>{invoiceFormError}</span>
            </div>
          )}

          <Input
            label="Order ID (UUID)"
            placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
            required
            error={errors.orderId?.message}
            {...register('orderId')}
          />

          <Input
            label="Buyer GSTIN (Optional)"
            placeholder="29ABCDE1234F1Z5"
            className="uppercase"
            error={errors.buyerGstin?.message}
            {...register('buyerGstin')}
          />

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setInvoiceModalOpen(false)}
              disabled={createInvoiceMutation.isPending}
            >
              Cancel
            </Button>
            <Button type="submit" isLoading={createInvoiceMutation.isPending}>
              Generate Invoice
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
