import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { BranchProvider } from '../../../context/BranchContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as analyticsService from '../services/analyticsService.js';
import { DashboardPage } from '../pages/DashboardPage.jsx';
import { ReportsPage } from '../pages/ReportsPage.jsx';

vi.mock('../../branches/services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listBranchesRequest: vi.fn().mockResolvedValue([]) };
});

vi.mock('../services/analyticsService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getDashboardSummaryRequest: vi.fn(),
    getSalesReportRequest: vi.fn(),
    getTopProductsReportRequest: vi.fn(),
    listInvoicesRequest: vi.fn(),
    createInvoiceRequest: vi.fn(),
    downloadInvoicePdfRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN' },
};

function renderAnalytics(initialEntries) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={ownerAuth}>
            <BranchProvider>
              <MemoryRouter initialEntries={initialEntries}>
                <Routes>
                  <Route path="/app/dashboard" element={<DashboardPage />} />
                  <Route path="/app/reports" element={<ReportsPage />} />
                </Routes>
              </MemoryRouter>
              <ToastContainer />
            </BranchProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Dashboard, Reports & GST Invoices', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders live dashboard KPI cards from /dashboard/summary', async () => {
    analyticsService.getDashboardSummaryRequest.mockResolvedValueOnce({
      date: '2026-12-05',
      totalOrders: 24,
      completedOrders: 20,
      activeOrders: 3,
      cancelledOrRejectedOrders: 1,
      grossRevenue: '8450.00',
      collectedPayments: '8100.00',
      lowStockIngredientsCount: 2,
      activeTablesCount: 10,
    });

    renderAnalytics(['/app/dashboard']);

    expect(await screen.findByText('₹8,450.00')).toBeInTheDocument();
    expect(screen.getByText('₹8,100.00')).toBeInTheDocument();
    expect(screen.getByText('24')).toBeInTheDocument();
    expect(screen.getByText('10')).toBeInTheDocument();
  });

  it('renders sales report, top products, and downloads GST invoice PDF', async () => {
    const user = userEvent.setup();
    const originalCreate = URL.createObjectURL;
    const originalRevoke = URL.revokeObjectURL;
    const createObjSpy = vi.fn().mockReturnValue('blob:mock-pdf');
    const revokeObjSpy = vi.fn();
    URL.createObjectURL = createObjSpy;
    URL.revokeObjectURL = revokeObjSpy;

    analyticsService.getSalesReportRequest.mockResolvedValueOnce({
      orderCount: 12,
      netSales: '5000.00',
      totalTax: '250.00',
      grossSales: '5250.00',
      bySource: { POS: 4000, QR: 1250 },
      byType: { DINE_IN: 5250 },
      byPaymentMethod: { UPI: 5250 },
    });
    analyticsService.getTopProductsReportRequest.mockResolvedValueOnce([
      { productId: 'p1', productName: 'Cappuccino', quantitySold: 30, revenue: '4800.00' },
    ]);
    analyticsService.listInvoicesRequest.mockResolvedValueOnce({
      items: [
        {
          id: 'inv-1',
          invoiceNumber: 'INV-20261205-ABC',
          taxMode: 'GST_REGULAR',
          cgstAmount: '125.00',
          sgstAmount: '125.00',
          totalAmount: '5250.00',
          issuedAt: '2026-12-05T10:00:00.000Z',
        },
      ],
      pagination: { page: 1, totalPages: 1 },
    });
    analyticsService.downloadInvoicePdfRequest.mockResolvedValueOnce(
      new Blob(['%PDF-1.4'], { type: 'application/pdf' })
    );

    renderAnalytics(['/app/reports']);

    expect(await screen.findByText('Cappuccino')).toBeInTheDocument();
    expect(screen.getByText('INV-20261205-ABC')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /download pdf/i }));

    await waitFor(() => {
      expect(analyticsService.downloadInvoicePdfRequest).toHaveBeenCalledWith('inv-1');
    });
    expect(createObjSpy).toHaveBeenCalled();

    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
  });
});
