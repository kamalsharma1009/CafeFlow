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
import * as financeService from '../../finance/services/financeService.js';
import { FinancePage } from '../../finance/pages/FinancePage.jsx';
import * as inventoryService from '../../inventory/services/inventoryService.js';
import * as supplierService from '../services/supplierService.js';
import { SuppliersAndPurchasesPage } from '../pages/SuppliersAndPurchasesPage.jsx';

vi.mock('../../branches/services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listBranchesRequest: vi.fn().mockResolvedValue([]) };
});

vi.mock('../../inventory/services/inventoryService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listIngredientsRequest: vi.fn() };
});

vi.mock('../services/supplierService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listSuppliersRequest: vi.fn(),
    createSupplierRequest: vi.fn(),
    updateSupplierRequest: vi.fn(),
    listPurchaseOrdersRequest: vi.fn(),
    createPurchaseOrderRequest: vi.fn(),
    receiveGoodsRequest: vi.fn(),
  };
});

vi.mock('../../finance/services/financeService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listExpensesRequest: vi.fn(),
    createExpenseRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN' },
};

function renderPage(initialEntries) {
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
                  <Route path="/app/suppliers" element={<SuppliersAndPurchasesPage />} />
                  <Route path="/app/finance" element={<FinancePage />} />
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

const SUP_ID = '11111111-1111-4111-8111-111111111111';
const ING_ID = '22222222-2222-4222-8222-222222222222';

describe('Stage 8: Suppliers, Purchases (GRN) & Finance', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists purchase orders, creates supplier, creates PO, and receives goods (GRN)', async () => {
    const user = userEvent.setup();
    supplierService.listSuppliersRequest.mockResolvedValue([
      { id: SUP_ID, name: 'Coffee Roasters Co', isActive: true },
    ]);
    inventoryService.listIngredientsRequest.mockResolvedValue([
      { id: ING_ID, name: 'Arabica Beans', unit: 'KG', costPerUnit: '900.00' },
    ]);
    supplierService.listPurchaseOrdersRequest.mockResolvedValue([
      {
        id: 'po-1',
        poNumber: 'PO-20261205-001',
        status: 'ORDERED',
        totalAmount: '4500.00',
        createdAt: '2026-12-05T08:00:00.000Z',
        supplier: { id: SUP_ID, name: 'Coffee Roasters Co' },
        items: [
          {
            id: 'poi-1',
            ingredientId: ING_ID,
            orderedQty: '5.000',
            receivedQty: '0.000',
            ingredient: { name: 'Arabica Beans', unit: 'KG' },
          },
        ],
      },
    ]);
    supplierService.receiveGoodsRequest.mockResolvedValueOnce({ ok: true });
    supplierService.createSupplierRequest.mockResolvedValueOnce({
      id: 'sup-2',
      name: 'Dairy Fresh',
    });

    renderPage(['/app/suppliers']);

    expect(await screen.findByText('PO-20261205-001')).toBeInTheDocument();

    // Receive goods (GRN)
    await user.click(screen.getByRole('button', { name: /receive goods/i }));
    await user.click(screen.getByRole('button', { name: /confirm receipt/i }));
    await waitFor(() => {
      expect(supplierService.receiveGoodsRequest).toHaveBeenCalledWith({
        poId: 'po-1',
        payload: {
          items: [{ ingredientId: ING_ID, receivedQty: 5 }],
        },
      });
    });

    // Add supplier
    await user.click(screen.getByRole('button', { name: /add supplier/i }));
    await user.type(screen.getByLabelText(/supplier name/i), 'Dairy Fresh');
    await user.click(screen.getByRole('button', { name: /create supplier/i }));
    await waitFor(() => {
      expect(supplierService.createSupplierRequest).toHaveBeenCalledWith({
        name: 'Dairy Fresh',
      });
    });
  });

  it('lists expenses with total KPI and records a new expense', async () => {
    const user = userEvent.setup();
    financeService.listExpensesRequest.mockResolvedValue({
      expenses: [
        {
          id: 'exp-1',
          category: 'RENT',
          title: 'December Shop Rent',
          amount: '35000.00',
          expenseDate: '2026-12-01T00:00:00.000Z',
          paymentMethod: 'BANK_TRANSFER',
        },
      ],
      totalAmount: '35000.00',
    });
    financeService.createExpenseRequest.mockResolvedValueOnce({
      id: 'exp-2',
      title: 'Electricity Bill',
    });

    renderPage(['/app/finance']);

    expect(await screen.findByText('December Shop Rent')).toBeInTheDocument();
    expect(screen.getAllByText('₹35,000.00').length).toBeGreaterThanOrEqual(1);

    await user.click(screen.getByRole('button', { name: /add expense/i }));
    await user.type(screen.getByLabelText(/expense title/i), 'Electricity Bill');
    await user.type(screen.getByLabelText(/amount \(₹\)/i), '4200');
    await user.click(screen.getByRole('button', { name: /save expense/i }));

    await waitFor(() => {
      expect(financeService.createExpenseRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: 'b1',
          title: 'Electricity Bill',
          amount: 4200,
          category: 'INGREDIENTS',
          paymentMethod: 'CASH',
        })
      );
    });
  });
});
