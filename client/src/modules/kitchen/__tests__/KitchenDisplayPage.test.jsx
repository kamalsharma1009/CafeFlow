import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { BranchProvider } from '../../../context/BranchContext.jsx';
import { SocketProvider } from '../../../context/SocketContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as socketClient from '../../../services/socket/socketClient.js';
import * as kitchenService from '../services/kitchenService.js';
import { KitchenDisplayPage } from '../pages/KitchenDisplayPage.jsx';

vi.mock('../../branches/services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listBranchesRequest: vi.fn().mockResolvedValue([]) };
});

vi.mock('../../../services/socket/socketClient.js', () => ({
  createCafeFlowSocket: vi.fn(),
}));

vi.mock('../services/kitchenService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listKitchenOrdersRequest: vi.fn(),
    acceptKitchenOrderRequest: vi.fn(),
    startKitchenOrderRequest: vi.fn(),
    readyKitchenOrderRequest: vi.fn(),
    completeKitchenOrderRequest: vi.fn(),
    rejectKitchenOrderRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'kds-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN' },
};

function createFakeSocket() {
  const handlers = new Map();
  return {
    emit: vi.fn(),
    disconnect: vi.fn(),
    on: vi.fn((event, cb) => {
      handlers.set(event, cb);
    }),
    off: vi.fn((event) => {
      handlers.delete(event);
    }),
    trigger(event, payload) {
      handlers.get(event)?.(payload);
    },
  };
}

function renderKitchen() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={ownerAuth}>
            <BranchProvider>
              <SocketProvider>
                <MemoryRouter>
                  <KitchenDisplayPage />
                </MemoryRouter>
                <ToastContainer />
              </SocketProvider>
            </BranchProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Kitchen Display System (KDS) & Socket.IO', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('connects Socket.IO, joins branch/kitchen rooms, transitions KDS orders, and refetches on order:created', async () => {
    const user = userEvent.setup();
    const fakeSocket = createFakeSocket();
    socketClient.createCafeFlowSocket.mockReturnValue(fakeSocket);

    const sampleOrders = [
      {
        id: 'k1',
        orderNumber: 'ORD-001',
        source: 'POS',
        type: 'DINE_IN',
        status: 'PENDING',
        createdAt: '2026-12-05T10:00:00.000Z',
        table: { tableNumber: 'T-02' },
        items: [{ id: 'i1', productName: 'Latte', quantity: 2, notes: 'Oat milk' }],
      },
      {
        id: 'k2',
        orderNumber: 'ORD-002',
        source: 'QR',
        type: 'TAKEAWAY',
        status: 'PREPARING',
        createdAt: '2026-12-05T10:01:00.000Z',
        items: [{ id: 'i2', productName: 'Croissant', quantity: 1 }],
      },
    ];

    kitchenService.listKitchenOrdersRequest.mockResolvedValue(sampleOrders);
    kitchenService.acceptKitchenOrderRequest.mockResolvedValueOnce({
      id: 'k1',
      orderNumber: 'ORD-001',
      status: 'ACCEPTED',
    });
    kitchenService.readyKitchenOrderRequest.mockResolvedValueOnce({
      id: 'k2',
      orderNumber: 'ORD-002',
      status: 'READY',
    });

    renderKitchen();

    expect(await screen.findByText('ORD-001')).toBeInTheDocument();
    expect(screen.getByText('2× Latte')).toBeInTheDocument();
    expect(screen.getByText('ORD-002')).toBeInTheDocument();

    // Simulate Socket connect -> joins rooms
    act(() => {
      fakeSocket.trigger('connect');
    });
    expect(fakeSocket.emit).toHaveBeenCalledWith('join:branch', 'b1');
    expect(fakeSocket.emit).toHaveBeenCalledWith('join:kitchen', 'b1');
    expect(await screen.findByText('Live')).toBeInTheDocument();

    // Accept pending order
    await user.click(screen.getByRole('button', { name: /^accept$/i }));
    await waitFor(() => {
      expect(kitchenService.acceptKitchenOrderRequest).toHaveBeenCalledWith('k1');
    });

    // Mark preparing order as ready
    await user.click(screen.getByRole('button', { name: /mark ready/i }));
    await waitFor(() => {
      expect(kitchenService.readyKitchenOrderRequest).toHaveBeenCalledWith('k2');
    });

    // Real-time order:created broadcast triggers toast + refetch
    const callsBeforeEvent = kitchenService.listKitchenOrdersRequest.mock.calls.length;
    act(() => {
      fakeSocket.trigger('order:created', { orderNumber: 'ORD-003', source: 'QR' });
    });
    expect(await screen.findByText('New Order ORD-003')).toBeInTheDocument();
    await waitFor(() => {
      expect(kitchenService.listKitchenOrdersRequest.mock.calls.length).toBeGreaterThan(
        callsBeforeEvent
      );
    });
  });
});
