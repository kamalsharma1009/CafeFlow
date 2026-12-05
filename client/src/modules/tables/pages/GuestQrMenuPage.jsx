import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertCircle,
  CheckCircle2,
  Coffee,
  Minus,
  Plus,
  RefreshCw,
  ShoppingBag,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Input,
  Select,
  SkeletonCard,
  ThemeToggle,
} from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { emptyToUndefined, formatCurrency } from '../../../utils/formatters.js';
import { FoodTypeBadge } from '../../menu/components/FoodTypeBadge.jsx';
import { ItemOptionsModal } from '../../orders/components/ItemOptionsModal.jsx';
import { OrderStatusBadge } from '../../orders/components/OrderStatusBadge.jsx';
import {
  createGuestOrderRequest,
  getGuestOrderStatusRequest,
  getPublicQrMenuRequest,
} from '../services/qrService.js';

function makeGuestIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `qr-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Public unauthenticated Guest QR Ordering page (`/m/:token`).
 * Mobile-first menu browsing, cart builder, guest checkout, and live order status tracker.
 */
export function GuestQrMenuPage() {
  const { token } = useParams();
  const { showToast } = useToast();

  const [cart, setCart] = useState([]);
  const [customizingProduct, setCustomizingProduct] = useState(null);
  const [orderType, setOrderType] = useState('TAKEAWAY');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(makeGuestIdempotencyKey);
  const [submitError, setSubmitError] = useState('');
  const [placedOrderId, setPlacedOrderId] = useState(null);

  const {
    data: qrMenu,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['public-qr-menu', token],
    queryFn: () => getPublicQrMenuRequest(token),
    enabled: Boolean(token),
    retry: false,
  });

  const {
    data: trackedOrder,
    refetch: refetchOrderStatus,
    isFetching: trackingFetching,
  } = useQuery({
    queryKey: ['public-qr-order', token, placedOrderId],
    queryFn: () => getGuestOrderStatusRequest({ token, orderId: placedOrderId }),
    enabled: Boolean(token && placedOrderId),
    refetchInterval: 10_000,
  });

  const placeOrderMutation = useMutation({
    mutationFn: (payload) => createGuestOrderRequest({ token, payload }),
    onSuccess: (order) => {
      setPlacedOrderId(order.id);
      setCart([]);
      setSubmitError('');
      setIdempotencyKey(makeGuestIdempotencyKey());
      showToast({
        title: 'Order placed!',
        description: `Order ${order.orderNumber} sent to the kitchen.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      setSubmitError(normalizeApiError(err).message);
    },
  });

  const addItem = (item) => {
    setSubmitError('');
    setIdempotencyKey(makeGuestIdempotencyKey());
    setCart((prev) => [...prev, { ...item, key: `${Date.now()}-${Math.random()}` }]);
  };

  const updateQty = (key, delta) => {
    setIdempotencyKey(makeGuestIdempotencyKey());
    setCart((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, quantity: item.quantity + delta } : item))
        .filter((item) => item.quantity > 0)
    );
  };

  const categories = qrMenu?.menu?.categories || [];
  const globalAddons = qrMenu?.menu?.globalAddons || [];
  const estimatedSubtotal = cart.reduce(
    (sum, item) => sum + Number(item.unitPriceEstimate) * item.quantity,
    0
  );

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setSubmitError('');
    const name = emptyToUndefined(customerName);
    const phone = emptyToUndefined(customerPhone);
    const noteText = emptyToUndefined(notes);

    placeOrderMutation.mutate({
      ...(qrMenu?.qrType === 'GENERAL' ? { type: orderType } : {}),
      idempotencyKey,
      ...(name ? { customerName: name } : {}),
      ...(phone ? { customerPhone: phone } : {}),
      ...(noteText ? { notes: noteText } : {}),
      items: cart.map((item) => ({
        productId: item.productId,
        ...(item.variantId ? { variantId: item.variantId } : {}),
        quantity: Number(item.quantity),
        addonIds: item.addonIds || [],
        ...(emptyToUndefined(item.notes) ? { notes: item.notes.trim() } : {}),
      })),
    });
  };

  return (
    <div className="min-h-screen bg-canvas text-text-primary">
      <header className="sticky top-0 z-20 border-b border-border bg-surface/95 backdrop-blur-sm">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand text-brand-foreground">
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-text-primary">
                {qrMenu?.cafe?.name || 'CafeFlow Guest Menu'}
              </p>
              <p className="truncate text-xs text-text-secondary">
                {qrMenu?.branch?.name || ''}
                {qrMenu?.table ? ` • Table ${qrMenu.table.tableNumber}` : ''}
              </p>
            </div>
          </div>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-4 py-6">
        {isLoading ? (
          <SkeletonCard />
        ) : isError ? (
          <ErrorState
            title="Menu unavailable"
            message={error?.message || 'This QR code is invalid or no longer active.'}
            onRetry={() => refetch()}
          />
        ) : placedOrderId && trackedOrder ? (
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-5 w-5 text-success" aria-hidden="true" />
                  <CardTitle>Order {trackedOrder.orderNumber}</CardTitle>
                </div>
                <OrderStatusBadge status={trackedOrder.status} />
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="divide-y divide-border rounded-lg border border-border">
                {(trackedOrder.items || []).map((item, idx) => (
                  <li key={idx} className="flex justify-between px-4 py-2.5 text-sm">
                    <span>
                      {item.quantity} × {item.productName}
                      {item.variantName ? ` (${item.variantName})` : ''}
                    </span>
                    <span className="font-medium">{formatCurrency(item.lineTotal)}</span>
                  </li>
                ))}
              </ul>
              <div className="flex items-center justify-between font-semibold text-base">
                <span>Total (incl. GST)</span>
                <span>{formatCurrency(trackedOrder.totalAmount)}</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <Button
                  variant="outline"
                  onClick={() => refetchOrderStatus()}
                  isLoading={trackingFetching}
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  Refresh Status
                </Button>
                <Button variant="ghost" onClick={() => setPlacedOrderId(null)}>
                  Place Another Order
                </Button>
              </div>
            </CardContent>
          </Card>
        ) : (
          <>
            {categories.map((cat) => (
              <section key={cat.id} className="space-y-3">
                <h2 className="text-lg font-semibold text-text-primary">{cat.name}</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(cat.products || []).map((product) => (
                    <Card key={product.id} className="flex flex-col justify-between p-4">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <FoodTypeBadge foodType={product.foodType} showLabel={false} />
                            <h3 className="text-sm font-semibold text-text-primary">
                              {product.name}
                            </h3>
                          </div>
                          <span className="text-sm font-semibold text-brand">
                            {formatCurrency(
                              product.variants?.[0]?.price ?? product.basePrice
                            )}
                          </span>
                        </div>
                        {product.description && (
                          <p className="text-xs text-text-secondary">{product.description}</p>
                        )}
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-3 w-full"
                        onClick={() => setCustomizingProduct(product)}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add
                      </Button>
                    </Card>
                  ))}
                </div>
              </section>
            ))}

            {cart.length > 0 && (
              <Card className="border-brand/40">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-5 w-5 text-brand" aria-hidden="true" />
                      <CardTitle>Your Order</CardTitle>
                    </div>
                    <Badge variant="primary">{cart.length} item(s)</Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-xs text-danger-foreground"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <ul className="divide-y divide-border">
                    {cart.map((item) => (
                      <li key={item.key} className="flex items-center justify-between py-2.5 text-sm">
                        <div>
                          <p className="font-medium">
                            {item.productName}
                            {item.variantName ? ` (${item.variantName})` : ''}
                          </p>
                          <p className="text-xs text-text-secondary">
                            {formatCurrency(item.unitPriceEstimate * item.quantity)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, -1)}
                            className="rounded border border-border p-1"
                            aria-label={`Decrease ${item.productName}`}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, 1)}
                            className="rounded border border-border p-1"
                            aria-label={`Increase ${item.productName}`}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, -item.quantity)}
                            className="rounded p-1 text-danger"
                            aria-label={`Remove ${item.productName}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>

                  {qrMenu?.qrType === 'GENERAL' && (
                    <Select
                      label="Order Preference"
                      options={[
                        { value: 'TAKEAWAY', label: 'Takeaway' },
                        { value: 'DINE_IN', label: 'Dine-In' },
                      ]}
                      value={orderType}
                      onChange={(e) => setOrderType(e.target.value)}
                    />
                  )}

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <Input
                      label="Your Name (Optional)"
                      placeholder="Aarav"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                    />
                    <Input
                      label="Phone (Optional)"
                      placeholder="9876543210"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                    />
                  </div>

                  <Input
                    label="Special Instructions (Optional)"
                    placeholder="No ice / less spicy"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                  />

                  <div className="flex items-center justify-between border-t border-border pt-3">
                    <div>
                      <p className="text-xs text-text-secondary">Estimated Subtotal</p>
                      <p className="text-base font-semibold">{formatCurrency(estimatedSubtotal)}</p>
                    </div>
                    <Button
                      size="lg"
                      isLoading={placeOrderMutation.isPending}
                      onClick={handleCheckout}
                    >
                      Place Order
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </>
        )}
      </main>

      <ItemOptionsModal
        product={customizingProduct}
        globalAddons={globalAddons}
        open={Boolean(customizingProduct)}
        onClose={() => setCustomizingProduct(null)}
        onConfirm={addItem}
      />
    </div>
  );
}
