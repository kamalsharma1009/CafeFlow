import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as customerService from '../services/customerService.js';
import { CustomersPage } from '../pages/CustomersPage.jsx';

vi.mock('../services/customerService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listCustomersRequest: vi.fn(),
    getCustomerByIdRequest: vi.fn(),
    createCustomerRequest: vi.fn(),
    updateCustomerRequest: vi.fn(),
    upsertCustomerConsentsRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch' },
};

function renderCustomers() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={ownerAuth}>
            <MemoryRouter>
              <CustomersPage />
            </MemoryRouter>
            <ToastContainer />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Customers CRM & Consent Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists customers, creates a customer, and toggles DPDP consents', async () => {
    const user = userEvent.setup();
    const cust = {
      id: 'cust-1',
      fullName: 'Rohan Verma',
      phone: '9876543210',
      email: 'rohan@example.in',
      gstin: null,
      consents: [{ channel: 'WHATSAPP', purpose: 'RECEIPTS', granted: true }],
      orders: [],
    };

    customerService.listCustomersRequest.mockResolvedValue({
      items: [cust],
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    customerService.createCustomerRequest.mockResolvedValueOnce({
      id: 'cust-2',
      fullName: 'Ananya Rao',
    });
    customerService.getCustomerByIdRequest.mockResolvedValue(cust);
    customerService.upsertCustomerConsentsRequest.mockResolvedValueOnce([]);

    renderCustomers();

    expect(await screen.findByText('Rohan Verma')).toBeInTheDocument();

    // Create customer
    await user.click(screen.getByRole('button', { name: /add customer/i }));
    await user.type(screen.getByLabelText(/full name/i), 'Ananya Rao');
    await user.type(screen.getByLabelText(/phone/i), '9123456789');
    await user.click(screen.getByRole('button', { name: /create customer/i }));

    await waitFor(() => {
      expect(customerService.createCustomerRequest).toHaveBeenCalledWith({
        fullName: 'Ananya Rao',
        phone: '9123456789',
      });
    });

    // Open consents modal and toggle SMS MARKETING
    await user.click(screen.getByRole('button', { name: /consents/i }));
    const smsCheckbox = await screen.findByLabelText('SMS MARKETING consent');
    await user.click(smsCheckbox);

    await waitFor(() => {
      expect(customerService.upsertCustomerConsentsRequest).toHaveBeenCalledWith({
        customerId: 'cust-1',
        consents: [{ channel: 'SMS', purpose: 'MARKETING', granted: true }],
      });
    });
  });
});
