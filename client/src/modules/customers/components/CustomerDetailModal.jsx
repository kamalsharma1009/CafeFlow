import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Button,
  Dialog,
  ErrorState,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { formatCurrency, formatDateTime } from '../../../utils/formatters.js';
import {
  getCustomerByIdRequest,
  upsertCustomerConsentsRequest,
} from '../services/customerService.js';

const CONSENT_CHANNELS = ['SMS', 'WHATSAPP', 'EMAIL'];
const CONSENT_PURPOSES = ['RECEIPTS', 'LOYALTY', 'MARKETING'];

/**
 * Customer detail & consent preferences modal (`GET /customers/:id`, `PUT /customers/:id/consents`).
 */
export function CustomerDetailModal({ customerId, open, onClose }) {
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const { data: customer, isLoading, isError, error, refetch } = useQuery({
    queryKey: ['customer', customerId],
    queryFn: () => getCustomerByIdRequest(customerId),
    enabled: Boolean(open && customerId),
  });

  const consentMutation = useMutation({
    mutationFn: ({ channel, purpose, granted }) =>
      upsertCustomerConsentsRequest({
        customerId,
        consents: [{ channel, purpose, granted }],
      }),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['customer', customerId] }),
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
      ]);
      showToast({
        title: 'Consent updated',
        description: 'Communication preference saved.',
        variant: 'success',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Update failed',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    },
  });

  if (!open) return null;

  const isGranted = (channel, purpose) => {
    const match = (customer?.consents || []).find(
      (c) => c.channel === channel && c.purpose === purpose
    );
    return Boolean(match?.granted);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={customer ? customer.fullName : 'Customer Profile'}
      description={
        customer
          ? [customer.phone, customer.email, customer.gstin].filter(Boolean).join(' • ') ||
            'No contact channels recorded'
          : 'Loading customer...'
      }
      className="max-w-2xl"
    >
      {isLoading ? (
        <SkeletonCard />
      ) : isError ? (
        <ErrorState
          title="Unable to load customer"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : customer ? (
        <div className="space-y-6">
          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-text-primary">
              Communication Consents (DPDP Compliant)
            </h3>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-border bg-subtle/60 text-text-secondary">
                  <tr>
                    <th className="px-3 py-2 font-semibold">Channel</th>
                    {CONSENT_PURPOSES.map((purpose) => (
                      <th key={purpose} className="px-3 py-2 font-semibold">
                        {purpose}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {CONSENT_CHANNELS.map((channel) => (
                    <tr key={channel}>
                      <td className="px-3 py-2.5 font-medium text-text-primary">{channel}</td>
                      {CONSENT_PURPOSES.map((purpose) => {
                        const checked = isGranted(channel, purpose);
                        return (
                          <td key={purpose} className="px-3 py-2.5">
                            <label className="inline-flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={checked}
                                disabled={consentMutation.isPending}
                                aria-label={`${channel} ${purpose} consent`}
                                onChange={(e) =>
                                  consentMutation.mutate({
                                    channel,
                                    purpose,
                                    granted: e.target.checked,
                                  })
                                }
                                className="h-4 w-4 rounded border-border text-brand"
                              />
                              <span className="text-text-secondary">
                                {checked ? 'Opted in' : 'Off'}
                              </span>
                            </label>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-text-primary">Recent Orders</h3>
            {!customer.orders || customer.orders.length === 0 ? (
              <p className="text-xs text-text-muted">No orders linked to this customer yet.</p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {customer.orders.map((ord) => (
                  <li key={ord.id} className="flex items-center justify-between px-4 py-2.5 text-xs">
                    <div>
                      <span className="font-mono font-semibold text-text-primary">
                        {ord.orderNumber}
                      </span>
                      <span className="ml-2 text-text-secondary">
                        {formatDateTime(ord.createdAt)}
                      </span>
                    </div>
                    <span className="font-medium text-text-primary">
                      {formatCurrency(ord.totalAmount)} ({ord.status})
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="flex justify-end">
            <Button variant="outline" onClick={onClose}>
              Close
            </Button>
          </div>
        </div>
      ) : null}
    </Dialog>
  );
}
