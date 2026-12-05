import { Badge } from '../../../components/ui/index.js';

const ORDER_STATUS_VARIANT = {
  PENDING: 'warning',
  ACCEPTED: 'info',
  PREPARING: 'accent',
  READY: 'primary',
  COMPLETED: 'success',
  REJECTED: 'danger',
  CANCELLED: 'danger',
};

const PAYMENT_STATUS_VARIANT = {
  PENDING: 'warning',
  PARTIALLY_PAID: 'accent',
  PAID: 'success',
  FAILED: 'danger',
  REFUNDED: 'neutral',
  PARTIALLY_REFUNDED: 'info',
};

export function OrderStatusBadge({ status }) {
  return <Badge variant={ORDER_STATUS_VARIANT[status] || 'neutral'}>{status}</Badge>;
}

export function PaymentStatusBadge({ status }) {
  return (
    <Badge variant={PAYMENT_STATUS_VARIANT[status] || 'neutral'}>
      {status?.replaceAll('_', ' ') || 'PENDING'}
    </Badge>
  );
}
