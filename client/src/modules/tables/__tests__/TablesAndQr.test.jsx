import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { BranchProvider } from '../../../context/BranchContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as qrService from '../services/qrService.js';
import * as tableService from '../services/tableService.js';
import { GuestQrMenuPage } from '../pages/GuestQrMenuPage.jsx';
import { TablesAndQrPage } from '../pages/TablesAndQrPage.jsx';

vi.mock('../../branches/services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listBranchesRequest: vi.fn().mockResolvedValue([]) };
});

vi.mock('../services/tableService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listTablesRequest: vi.fn(),
    createTableRequest: vi.fn(),
    updateTableRequest: vi.fn(),
    deactivateTableRequest: vi.fn(),
  };
});

vi.mock('../services/qrService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listQrCodesRequest: vi.fn(),
    createQrCodeRequest: vi.fn(),
    updateQrCodeRequest: vi.fn(),
    rotateQrTokenRequest: vi.fn(),
    getPublicQrMenuRequest: vi.fn(),
    createGuestOrderRequest: vi.fn(),
    getGuestOrderStatusRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN' },
};

function renderTablesRoute(initialEntries = ['/app/tables']) {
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
                  <Route path="/app/tables" element={<TablesAndQrPage />} />
                  <Route path="/m/:token" element={<GuestQrMenuPage />} />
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

describe('Tables & QR Ordering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists tables and QR codes, creates a table, and generates/rotates QR codes', async () => {
    const user = userEvent.setup();
    const tables = [
      { id: 't1', tableNumber: 'T-01', capacity: 4, status: 'AVAILABLE', isActive: true },
    ];
    tableService.listTablesRequest.mockResolvedValue(tables);
    tableService.createTableRequest.mockResolvedValueOnce({
      id: 't2',
      tableNumber: 'T-02',
      capacity: 6,
      status: 'AVAILABLE',
      isActive: true,
    });
    qrService.listQrCodesRequest.mockResolvedValue([
      {
        id: 'qr1',
        type: 'TABLE',
        label: 'Window Table',
        token: 'abcdef1234567890abcdef',
        isActive: true,
        table: { id: 't1', tableNumber: 'T-01' },
      },
    ]);
    qrService.createQrCodeRequest.mockResolvedValueOnce({
      id: 'qr2',
      type: 'GENERAL',
      token: 'newtoken1234567890abcd',
      isActive: true,
    });
    qrService.rotateQrTokenRequest.mockResolvedValueOnce({
      id: 'qr1',
      type: 'TABLE',
      token: 'rotatedtoken1234567890',
      isActive: true,
      table: { id: 't1', tableNumber: 'T-01' },
    });

    renderTablesRoute(['/app/tables']);

    expect(await screen.findByRole('heading', { name: 'Table T-01' })).toBeInTheDocument();
    expect(screen.getByText('Window Table')).toBeInTheDocument();

    // Create table
    await user.click(screen.getByRole('button', { name: /add table/i }));
    await user.type(screen.getByLabelText(/table number/i), 'T-02');
    await user.click(screen.getByRole('button', { name: /create table/i }));

    await waitFor(() => {
      expect(tableService.createTableRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: 'b1',
          tableNumber: 'T-02',
          capacity: 4,
          status: 'AVAILABLE',
        })
      );
    });

    // Generate QR
    await user.click(screen.getByRole('button', { name: /generate qr/i }));
    await user.selectOptions(screen.getByLabelText(/qr type/i), 'GENERAL');
    await user.type(screen.getByLabelText(/label/i), 'Counter Stand');
    const dialog = screen.getByRole('dialog');
    await user.click(within(dialog).getByRole('button', { name: /^generate qr$/i }));

    await waitFor(() => {
      expect(qrService.createQrCodeRequest).toHaveBeenCalledWith({
        branchId: 'b1',
        type: 'GENERAL',
        label: 'Counter Stand',
      });
    });

    // Rotate QR opens preview with rotated token
    await user.click(screen.getByRole('button', { name: /rotate qr qr1/i }));
    expect(await screen.findByText(/rotatedtoken1234567890/)).toBeInTheDocument();
  });

  it('loads public guest menu (/m/:token), places guest order, and tracks order status', async () => {
    const user = userEvent.setup();
    qrService.getPublicQrMenuRequest.mockResolvedValueOnce({
      cafe: { name: 'Brew & Co', currency: 'INR' },
      branch: { id: 'b1', name: 'Main Branch' },
      table: { id: 't1', tableNumber: 'T-01' },
      qrType: 'TABLE',
      menu: {
        categories: [
          {
            id: 'c1',
            name: 'Coffee',
            products: [
              {
                id: 'p1',
                name: 'Pour Over',
                basePrice: '220.00',
                foodType: 'VEG',
                variants: [],
                addons: [],
              },
            ],
          },
        ],
        globalAddons: [],
      },
    });
    qrService.createGuestOrderRequest.mockResolvedValueOnce({
      id: 'ord-guest-1',
      orderNumber: 'ORD-QR-001',
    });
    qrService.getGuestOrderStatusRequest.mockResolvedValueOnce({
      id: 'ord-guest-1',
      orderNumber: 'ORD-QR-001',
      status: 'PENDING',
      totalAmount: '231.00',
      items: [{ productName: 'Pour Over', quantity: 1, lineTotal: '220.00' }],
    });

    renderTablesRoute(['/m/public-qr-token-123456']);

    expect(await screen.findByText('Pour Over')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /^add$/i }));
    await user.click(screen.getByRole('button', { name: /add to order/i }));

    await user.click(screen.getByRole('button', { name: /place order/i }));

    expect(await screen.findByText('Order ORD-QR-001')).toBeInTheDocument();
    expect(screen.getByText('₹231.00')).toBeInTheDocument();
  });
});
