import { useQuery } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Users,
} from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/index.js';
import { CustomerDetailModal } from '../components/CustomerDetailModal.jsx';
import { CustomerFormModal } from '../components/CustomerFormModal.jsx';
import { listCustomersRequest } from '../services/customerService.js';

/**
 * Customers CRM & Consent Management Page (`/app/customers`).
 */
export function CustomersPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [detailCustomerId, setDetailCustomerId] = useState(null);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['customers', { search, page }],
    queryFn: () => listCustomersRequest({ search, page, limit: 20 }),
  });

  const customers = data?.items || [];
  const pagination = data?.pagination || { page: 1, totalPages: 1, total: 0 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Customers</h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Manage guest profiles, GSTINs, order history, and SMS/WhatsApp/Email consents.
          </p>
        </div>

        <Button
          onClick={() => {
            setEditingCustomer(null);
            setFormModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Customer
        </Button>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="w-full max-w-sm">
          <Input
            aria-label="Search customers"
            placeholder="Search by name, phone, or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            rightElement={<Search className="h-4 w-4 text-text-muted" aria-hidden="true" />}
          />
        </div>
        <p className="text-xs text-text-muted">{pagination.total} customer(s)</p>
      </div>

      {isLoading ? (
        <SkeletonTable rows={4} />
      ) : isError ? (
        <ErrorState
          title="Unable to load customers"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : customers.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No customers found"
          description="Add repeat guests or search for an existing profile."
          action={
            <Button
              onClick={() => {
                setEditingCustomer(null);
                setFormModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add First Customer
            </Button>
          }
        />
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>GSTIN</TableHead>
                <TableHead>Consents</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {customers.map((customer) => {
                const grantedCount = (customer.consents || []).filter((c) => c.granted).length;
                return (
                  <TableRow key={customer.id}>
                    <TableCell className="font-medium text-text-primary">
                      {customer.fullName}
                    </TableCell>
                    <TableCell className="text-text-secondary">
                      {customer.phone || '—'}
                    </TableCell>
                    <TableCell className="text-text-secondary">
                      {customer.email || '—'}
                    </TableCell>
                    <TableCell className="font-mono text-xs text-text-secondary">
                      {customer.gstin || '—'}
                    </TableCell>
                    <TableCell>
                      <Badge variant={grantedCount > 0 ? 'primary' : 'neutral'}>
                        {grantedCount} opted in
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailCustomerId(customer.id)}
                        >
                          <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                          Consents
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Edit ${customer.fullName}`}
                          onClick={() => {
                            setEditingCustomer(customer);
                            setFormModalOpen(true);
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                          Edit
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between pt-2">
              <p className="text-xs text-text-secondary">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={page >= pagination.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <CustomerFormModal
        customer={editingCustomer}
        open={formModalOpen}
        onClose={() => {
          setFormModalOpen(false);
          setEditingCustomer(null);
        }}
      />

      <CustomerDetailModal
        customerId={detailCustomerId}
        open={Boolean(detailCustomerId)}
        onClose={() => setDetailCustomerId(null)}
      />
    </div>
  );
}
