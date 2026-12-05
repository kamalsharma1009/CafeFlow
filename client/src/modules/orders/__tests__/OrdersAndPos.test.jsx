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
import * as productService from '../../menu/services/productService.js';
import * as tableService from '../../tables/services/tableService.js';
import * as orderService from '../services/orderService.js';
import { OrdersPage } from '../pages/OrdersPage.jsx';
import { PosTerminalPage } from '../pages/PosTerminalPage.jsx';

vi.mock('../../menu/services/productService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, getActiveMenuRequest: vi.fn() };
});

vi.mock('../../tables/services/tableService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listTablesRequest: vi.fn() };
});

vi.mock('../../branches/services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listBranchesRequest: vi.fn().mockResolvedValue([]) };
});

vi.mock('../services/orderService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    createOrderRequest: vi.fn(),
    listOrdersRequest: vi.fn(),
    getOrderByIdRequest: vi.fn(),
    updateOrderStatusRequest: vi.fn(),
    createPaymentRequest: vi.fn(),
    createRefundRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN' },
};

function renderPosOrOrders(initialEntries) {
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
                  <Route path="/app/pos" element={<PosTerminalPage />} />
                  <Route path="/app/orders" element={<OrdersPage />} />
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

describe('POS Terminal, Orders & Split Payments', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    tableService.listTablesRequest.mockResolvedValue([]);
  });

  it('builds a POS cart, places an order without restricted pricing fields, and records a split payment', async () => {
    const user = userEvent.setup();
    productService.getActiveMenuRequest.mockResolvedValueOnce({
      categories: [
        {
          id: 'cat1',
          name: 'Coffees',
          products: [
            {
              id: 'p1',
              name: 'Flat White',
              basePrice: '180.00',
              foodType: 'VEG',
              variants: [],
              addons: [],
            },
          ],
        },
      ],
      globalAddons: [],
    });

    const createdOrder = {
      id: 'ord-1',
      orderNumber: 'ORD-20261205-ABC123',
      source: 'POS',
      type: 'DINE_IN',
      status: 'PENDING',
      paymentStatus: 'PENDING',
      subtotalAmount: '180.00',
      taxAmount: '9.00',
      totalAmount: '189.00',
      paidAmount: '0.00',
    };
    orderService.createOrderRequest.mockResolvedValueOnce(createdOrder);
    orderService.createPaymentRequest.mockResolvedValueOnce({
      id: 'pay-1',
      amount: '100.00',
      method: 'UPI',
    });

    renderPosOrOrders(['/app/pos']);

    expect(await screen.findByText('Flat White')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^add$/i }));

    await user.click(screen.getByRole('button', { name: /place order & collect payment/i }));

    await waitFor(() => {
      expect(orderService.createOrderRequest).toHaveBeenCalledTimes(1);
    });

    const submittedPayload = orderService.createOrderRequest.mock.calls[0][0];
    expect(submittedPayload.source).toBe('POS');
    expect(submittedPayload.idempotencyKey).toBeTruthy();
    expect(submittedPayload.price).toBeUndefined();
    expect(submittedPayload.taxAmount).toBeUndefined();
    expect(submittedPayload.totalAmount).toBeUndefined();
    expect(submittedPayload.items).toEqual([
      {
        productId: 'p1',
        quantity: 1,
        addonIds: [],
      },
    ]);

    // Payment modal opens automatically with total due; submit partial split payment
    expect(await screen.findByText(/Record Payment — ORD-20261205-ABC123/i)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText(/payment method/i), 'UPI');
    const amountInput = screen.getByLabelText(/amount \(₹\)/i);
    await user.clear(amountInput);
    await user.type(amountInput, '100');
    await user.click(screen.getByRole('button', { name: /record payment/i }));

    await waitFor(() => {
      expect(orderService.createPaymentRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          orderId: 'ord-1',
          method: 'UPI',
          amount: 100,
        })
      );
    });
  });

  it('lists orders, transitions order status, and processes a refund', async () => {
    const user = userEvent.setup();
    const orderSummary = {
      id: 'ord-1',
      orderNumber: 'ORD-20261205-XYZ',
      source: 'POS',
      type: 'TAKEAWAY',
      status: 'PENDING',
      paymentStatus: 'PAID',
      totalAmount: '210.00',
      paidAmount: '210.00',
      createdAt: '2026-12-05T10:00:00.000Z',
    };
    const fullOrder = {
      ...orderSummary,
      subtotalAmount: '200.00',
      taxAmount: '10.00',
      items: [{ id: 'i1', productName: 'Cappuccino', quantity: 1, unitPrice: '200.00', lineTotal: '200.00' }],
      payments: [{ id: 'pay-1', method: 'CASH', provider: 'CASH', amount: '210.00', status: 'SUCCEEDED' }],
      statusHistory: [{ id: 'sh-1', toStatus: 'PENDING', reason: 'Order created via POS', createdAt: '2026-12-05T10:00:00.000Z' }],
    };

    orderService.listOrdersRequest.mockResolvedValue({
      items: [orderSummary],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    orderService.getOrderByIdRequest.mockResolvedValue(fullOrder);
    orderService.updateOrderStatusRequest.mockResolvedValueOnce({
      ...fullOrder,
      status: 'ACCEPTED',
    });
    orderService.createRefundRequest.mockResolvedValueOnce({
      id: 'ref-1',
      amount: '50.00',
    });

    renderPosOrOrders(['/app/orders']);

    expect(await screen.findByText('ORD-20261205-XYZ')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /manage/i }));

    expect(await screen.findByText(/1 × Cappuccino/i)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /mark accepted/i }));
    await waitFor(() => {
      expect(orderService.updateOrderStatusRequest).toHaveBeenCalledWith({
        orderId: 'ord-1',
        status: 'ACCEPTED',
      });
    });

    await user.click(screen.getByRole('button', { name: /refund/i }));
    const refundAmount = screen.getByLabelText(/refund amount/i);
    await user.clear(refundAmount);
    await user.type(refundAmount, '50');
    await user.type(screen.getByLabelText(/reason/i), 'Customer discount');
    await user.click(screen.getByRole('button', { name: /confirm refund/i }));

    await waitFor(() => {
      expect(orderService.createRefundRequest).toHaveBeenCalledWith({
        paymentId: 'pay-1',
        amount: 50,
        reason: 'Customer discount',
      });
    });
  });
});
