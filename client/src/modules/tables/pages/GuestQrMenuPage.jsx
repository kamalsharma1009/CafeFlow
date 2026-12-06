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
  SearchInput,
  Select,
  SkeletonCard,
  ThemeToggle,
} from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { cn } from '../../../utils/cn.js';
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
 * Inspired by Reference 3 (Green Matcha Product UI): clean white & forest-green mobile storefront.
 */
export function GuestQrMenuPage() {
  const { token } = useParams();
  const { showToast } = useToast();

  const [cart, setCart] = useState([]);
  const [customizingProduct, setCustomizingProduct] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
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

  const handleCheckout = () => {
    if (cart.length === 0) return;
    setSubmitError('');
    const payload = {
      ...(qrMenu?.qrType === 'GENERAL' ? { type: orderType } : {}),
      idempotencyKey,
      ...(emptyToUndefined(customerName) ? { customerName: customerName.trim() } : {}),
      ...(emptyToUndefined(customerPhone) ? { customerPhone: customerPhone.trim() } : {}),
      ...(emptyToUndefined(notes) ? { notes: notes.trim() } : {}),
      items: cart.map((item) => ({
        productId: item.productId,
        variantId: item.variantId || null,
        quantity: item.quantity,
        addonIds: item.addonIds || [],
        ...(emptyToUndefined(item.notes) ? { notes: item.notes.trim() } : {}),
      })),
    };
    placeOrderMutation.mutate(payload);
  };

  const categories = qrMenu?.menu?.categories || [];
  const globalAddons = qrMenu?.menu?.globalAddons || [];
  const estimatedSubtotal = cart.reduce(
    (sum, item) => sum + Number(item.unitPriceEstimate) * item.quantity,
    0
  );

  const filteredCategories = categories
    .filter((cat) => selectedCategory === 'ALL' || cat.id === selectedCategory)
    .map((cat) => ({
      ...cat,
      products: (cat.products || []).filter((p) =>
        searchQuery.trim()
          ? p.name.toLowerCase().includes(searchQuery.trim().toLowerCase())
          : true
      ),
    }))
    .filter((cat) => cat.products.length > 0);

  return (
    <div className="min-h-screen bg-ivory text-text-primary">
      {/* Editorial Forest & Cream Storefront Header */}
      <header className="sticky top-0 z-30 border-b border-border bg-surface/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand text-brand-foreground">
              <Coffee className="h-5 w-5" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-bold tracking-tight">
                {qrMenu?.cafe?.name || 'CafeFlow Menu'}
              </p>
              <p className="truncate text-xs text-text-secondary">
                {qrMenu?.branch?.name || ''}
                {qrMenu?.table ? ` · Table ${qrMenu.table.tableNumber}` : ' · Express Order'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {cart.length > 0 && (
              <Badge variant="primary" className="tabular-nums">
                {cart.reduce((s, c) => s + c.quantity, 0)} in bag
              </Badge>
            )}
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6">
        {isLoading ? (
          <SkeletonCard />
        ) : isError ? (
          <ErrorState
            title="QR Menu Unavailable"
            message={error?.message || 'This QR code is invalid or has been deactivated.'}
            onRetry={() => refetch()}
          />
        ) : (
          <>
            {trackedOrder && (
              <Card className="border-success/40 bg-success-soft/40">
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-success" />
                      <CardTitle>Order {trackedOrder.orderNumber}</CardTitle>
                    </div>
                    <OrderStatusBadge status={trackedOrder.status} />
                  </div>
                </CardHeader>
                <CardContent className="space-y-3 text-sm">
                  <p className="font-medium tabular-nums">
                    Total: <strong>{formatCurrency(trackedOrder.totalAmount)}</strong>
                  </p>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-text-secondary">
                      Live status updates automatically every 10 seconds.
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => refetchOrderStatus()}
                      isLoading={trackingFetching}
                    >
                      <RefreshCw className="h-3.5 w-3.5" /> Refresh Status
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Reference 3 Storefront Hero Banner */}
            <div className="overflow-hidden rounded-2xl border border-border bg-surface p-6 shadow-card sm:flex sm:items-center sm:justify-between">
              <div>
                <span className="inline-block rounded-full bg-brand-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand dark:text-text-primary">
                  {qrMenu?.table ? `Table ${qrMenu.table.tableNumber}` : 'Freshly Crafted'}
                </span>
                <h1 className="mt-2 font-serif text-2xl font-bold tracking-tight text-text-primary sm:text-3xl">
                  Order Fresh from {qrMenu?.cafe?.name}
                </h1>
                <p className="mt-1 text-sm text-text-secondary">
                  Customize your drink or meal and send it straight to our kitchen.
                </p>
              </div>
              <div className="mt-4 hidden h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-brand text-brand-foreground sm:flex">
                <Coffee className="h-10 w-10" aria-hidden="true" />
              </div>
            </div>

            {/* Search & Category Filter Pills */}
            <div className="space-y-3">
              <SearchInput
                placeholder="Find your favourite..."
                value={searchQuery}
                onChange={setSearchQuery}
              />
              <div className="flex gap-2 overflow-x-auto pb-1">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('ALL')}
                  className={cn(
                    'shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors',
                    selectedCategory === 'ALL'
                      ? 'bg-brand text-brand-foreground'
                      : 'border border-border bg-surface text-text-secondary hover:bg-subtle'
                  )}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={cn(
                      'shrink-0 rounded-full px-4 py-1.5 text-xs font-semibold transition-colors',
                      selectedCategory === cat.id
                        ? 'bg-brand text-brand-foreground'
                        : 'border border-border bg-surface text-text-secondary hover:bg-subtle'
                    )}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            {filteredCategories.map((cat) => (
              <section key={cat.id} className="space-y-3">
                <h2 className="text-lg font-bold tracking-tight text-text-primary">{cat.name}</h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {(cat.products || []).map((product) => (
                    <div
                      key={product.id}
                      className="flex flex-col justify-between rounded-2xl border border-border bg-surface p-4 shadow-card transition-all hover:border-brand/50"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          {product.imageUrl && (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              loading="lazy"
                              className="h-16 w-16 shrink-0 rounded-xl border border-border object-cover"
                            />
                          )}
                          <div className="min-w-0 space-y-1">
                            <div className="flex items-center gap-2">
                              <FoodTypeBadge foodType={product.foodType} showLabel={false} />
                              <span className="truncate font-bold text-text-primary">
                                {product.name}
                              </span>
                            </div>
                            {product.description && (
                              <p className="line-clamp-2 text-xs text-text-secondary">
                                {product.description}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="shrink-0 text-base font-extrabold tabular-nums text-brand dark:text-accent">
                          {formatCurrency(product.variants?.[0]?.price ?? product.basePrice)}
                        </span>
                      </div>

                      <Button
                        size="sm"
                        className="mt-4 w-full"
                        onClick={() => setCustomizingProduct(product)}
                      >
                        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                        Add
                      </Button>
                    </div>
                  ))}
                </div>
              </section>
            ))}

            {cart.length > 0 && (
              <Card className="border-brand/40 shadow-popover">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <ShoppingBag className="h-5 w-5 text-brand" aria-hidden="true" />
                      <CardTitle>Your Order</CardTitle>
                    </div>
                    <Badge variant="primary" className="tabular-nums">
                      {cart.length} item(s)
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {submitError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft/70 p-3 text-xs text-danger-foreground"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                      <span>{submitError}</span>
                    </div>
                  )}

                  <ul className="divide-y divide-border">
                    {cart.map((item) => (
                      <li key={item.key} className="flex items-center justify-between py-2.5 text-sm">
                        <div>
                          <p className="font-semibold">
                            {item.productName}
                            {item.variantName ? ` (${item.variantName})` : ''}
                          </p>
                          <p className="text-xs tabular-nums text-text-secondary">
                            {formatCurrency(item.unitPriceEstimate * item.quantity)}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, -1)}
                            className="rounded-md border border-border p-1"
                            aria-label={`Decrease ${item.productName}`}
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="w-5 text-center text-xs font-bold tabular-nums">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, 1)}
                            className="rounded-md border border-border p-1"
                            aria-label={`Increase ${item.productName}`}
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            onClick={() => updateQty(item.key, -item.quantity)}
                            className="rounded-md p-1 text-danger"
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
                      <p className="text-lg font-bold tabular-nums">
                        {formatCurrency(estimatedSubtotal)}
                      </p>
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
