import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Minus,
  Plus,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SkeletonCard,
} from '../../../components/ui/index.js';
import { ORDER_TYPES } from '../../../constants/enums.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { cn } from '../../../utils/cn.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { FoodTypeBadge } from '../../menu/components/FoodTypeBadge.jsx';
import { getActiveMenuRequest } from '../../menu/services/productService.js';
import { listTablesRequest } from '../../tables/services/tableService.js';
import { ItemOptionsModal } from '../components/ItemOptionsModal.jsx';
import { PaymentModal } from '../components/PaymentModal.jsx';
import { buildCreateOrderPayload, createOrderRequest } from '../services/orderService.js';

function createIdempotencyKey() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ord-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * POS Billing Terminal (`/app/pos`).
 * Loads active menu from GET /menu, builds cart, submits POST /orders with
 * client-generated idempotencyKey (server-authoritative pricing), and opens PaymentModal.
 */
export function PosTerminalPage() {
  const { currentBranch } = useBranch();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [selectedCategoryId, setSelectedCategoryId] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [customizingProduct, setCustomizingProduct] = useState(null);

  const [cart, setCart] = useState([]);
  const [orderType, setOrderType] = useState('DINE_IN');
  const [tableId, setTableId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [notes, setNotes] = useState('');
  const [idempotencyKey, setIdempotencyKey] = useState(createIdempotencyKey);
  const [orderError, setOrderError] = useState('');
  const [createdOrderForPayment, setCreatedOrderForPayment] = useState(null);

  const {
    data: menuData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['menu'],
    queryFn: getActiveMenuRequest,
  });

  const { data: tables = [] } = useQuery({
    queryKey: ['tables', { branchId: currentBranch?.id }],
    queryFn: () => listTablesRequest({ branchId: currentBranch?.id }),
    enabled: Boolean(currentBranch?.id),
  });

  const categories = useMemo(() => menuData?.categories || [], [menuData]);
  const globalAddons = useMemo(() => menuData?.globalAddons || [], [menuData]);

  const visibleProducts = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = [];

    for (const cat of categories) {
      if (selectedCategoryId !== 'ALL' && cat.id !== selectedCategoryId) continue;
      for (const product of cat.products || []) {
        if (
          query &&
          !product.name.toLowerCase().includes(query) &&
          !(product.sku || '').toLowerCase().includes(query)
        ) {
          continue;
        }
        list.push({ ...product, categoryName: cat.name });
      }
    }
    return list;
  }, [categories, selectedCategoryId, searchQuery]);

  const addItemToCart = (newItem) => {
    setOrderError('');
    setIdempotencyKey(createIdempotencyKey());
    setCart((prev) => {
      const addonKey = [...(newItem.addonIds || [])].sort().join(',');
      const matchIndex = prev.findIndex(
        (item) =>
          item.productId === newItem.productId &&
          (item.variantId || null) === (newItem.variantId || null) &&
          [...(item.addonIds || [])].sort().join(',') === addonKey &&
          (item.notes || '') === (newItem.notes || '')
      );

      if (matchIndex >= 0) {
        const next = [...prev];
        next[matchIndex] = {
          ...next[matchIndex],
          quantity: Math.min(100, next[matchIndex].quantity + newItem.quantity),
        };
        return next;
      }

      return [...prev, { ...newItem, key: `${Date.now()}-${Math.random()}` }];
    });
  };

  const handleProductClick = (product) => {
    const hasVariants = (product.variants?.length || 0) > 0;
    const hasAddons = (product.addons?.length || 0) + globalAddons.length > 0;
    if (hasVariants || hasAddons) {
      setCustomizingProduct(product);
      return;
    }

    addItemToCart({
      productId: product.id,
      productName: product.name,
      variantId: null,
      variantName: null,
      addonIds: [],
      addonNames: [],
      unitPriceEstimate: Number(product.basePrice),
      quantity: 1,
      notes: '',
    });
  };

  const updateCartQuantity = (key, delta) => {
    setIdempotencyKey(createIdempotencyKey());
    setCart((prev) =>
      prev
        .map((item) =>
          item.key === key ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const removeCartItem = (key) => {
    setIdempotencyKey(createIdempotencyKey());
    setCart((prev) => prev.filter((item) => item.key !== key));
  };

  const estimatedSubtotal = cart.reduce(
    (sum, item) => sum + Number(item.unitPriceEstimate) * item.quantity,
    0
  );

  const createOrderMutation = useMutation({
    mutationFn: (payload) => createOrderRequest(payload),
    onSuccess: async (order) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['orders'] }),
        queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] }),
      ]);
      setCart([]);
      setTableId('');
      setCustomerName('');
      setCustomerPhone('');
      setNotes('');
      setOrderError('');
      setIdempotencyKey(createIdempotencyKey());
      setCreatedOrderForPayment(order);

      showToast({
        title: `Order ${order.orderNumber} created`,
        description: `Total ${formatCurrency(order.totalAmount)} calculated by server.`,
        variant: 'success',
      });
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      setOrderError(normalized.message);
    },
  });

  const handlePlaceOrder = () => {
    if (cart.length === 0) return;
    setOrderError('');

    const payload = buildCreateOrderPayload({
      branchId: currentBranch?.id,
      tableId,
      source: 'POS',
      type: orderType,
      idempotencyKey,
      customerName,
      customerPhone,
      notes,
      items: cart,
    });

    createOrderMutation.mutate(payload);
  };

  const tableOptions = [
    { value: '', label: 'No table selected' },
    ...tables.map((t) => ({
      value: t.id,
      label: `Table ${t.tableNumber} (${t.status})`,
    })),
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">POS Billing</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Build counter orders, send to kitchen, and record split or full payments.
          </p>
        </div>
        {currentBranch && <Badge variant="primary">Branch: {currentBranch.name}</Badge>}
      </div>

      {isLoading ? (
        <SkeletonCard />
      ) : isError ? (
        <ErrorState
          title="Unable to load POS menu"
          message={error?.message || 'Failed to fetch active menu.'}
          onRetry={() => refetch()}
        />
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left: Menu Catalog */}
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('ALL')}
                className={cn(
                  'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                  selectedCategoryId === 'ALL'
                    ? 'border-brand bg-brand text-brand-foreground'
                    : 'border-border bg-surface text-text-secondary hover:bg-subtle'
                )}
              >
                All Items
              </button>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategoryId(cat.id)}
                  className={cn(
                    'rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors',
                    selectedCategoryId === cat.id
                      ? 'border-brand bg-brand text-brand-foreground'
                      : 'border-border bg-surface text-text-secondary hover:bg-subtle'
                  )}
                >
                  {cat.name}
                </button>
              ))}
            </div>

            <Input
              aria-label="Search menu items"
              placeholder="Search items by name or SKU..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              rightElement={<Search className="h-4 w-4 text-text-muted" aria-hidden="true" />}
            />

            {visibleProducts.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="No matching menu items"
                description="Add active products in Menu & Catalog or adjust your search filter."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {visibleProducts.map((product) => {
                  const defaultVariant =
                    product.variants?.find((v) => v.isDefault) || product.variants?.[0];
                  const displayPrice = defaultVariant ? defaultVariant.price : product.basePrice;

                  return (
                    <Card
                      key={product.id}
                      className="flex flex-col justify-between p-4 transition-colors hover:border-brand/50"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <FoodTypeBadge foodType={product.foodType} showLabel={false} />
                            <h3 className="text-sm font-semibold text-text-primary">
                              {product.name}
                            </h3>
                          </div>
                          <span className="text-sm font-semibold text-brand">
                            {formatCurrency(displayPrice)}
                          </span>
                        </div>
                        <p className="text-xs text-text-muted">{product.categoryName}</p>
                        {product.variants?.length > 0 && (
                          <p className="text-[11px] text-text-secondary">
                            {product.variants.length} variant(s)
                          </p>
                        )}
                      </div>

                      <div className="mt-4 flex items-center gap-2">
                        <Button
                          size="sm"
                          className="flex-1"
                          onClick={() => handleProductClick(product)}
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          Add
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          aria-label={`Customize ${product.name}`}
                          onClick={() => setCustomizingProduct(product)}
                        >
                          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                        </Button>
                      </div>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Active Cart & Checkout */}
          <div className="lg:col-span-5">
            <Card className="sticky top-20">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Current Order Cart</CardTitle>
                  <Badge variant="neutral">{cart.length} line(s)</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {orderError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-md border border-danger/40 bg-danger-soft/70 p-3 text-xs text-danger-foreground"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                    <span>{orderError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Select
                    label="Order Type"
                    options={ORDER_TYPES}
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value)}
                  />
                  {orderType === 'DINE_IN' && (
                    <Select
                      label="Dining Table"
                      options={tableOptions}
                      value={tableId}
                      onChange={(e) => setTableId(e.target.value)}
                    />
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="rounded-lg border border-dashed border-border py-8 text-center text-sm text-text-secondary">
                    Select menu items on the left to build an order.
                  </div>
                ) : (
                  <ul className="divide-y divide-border rounded-lg border border-border">
                    {cart.map((item) => (
                      <li key={item.key} className="flex items-start justify-between gap-2 p-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-text-primary truncate">
                            {item.productName}
                            {item.variantName ? ` (${item.variantName})` : ''}
                          </p>
                          {item.addonNames?.length > 0 && (
                            <p className="text-xs text-text-secondary">
                              + {item.addonNames.join(', ')}
                            </p>
                          )}
                          {item.notes && (
                            <p className="text-[11px] text-text-muted">Note: {item.notes}</p>
                          )}
                          <p className="mt-1 text-xs font-medium text-text-secondary">
                            {formatCurrency(item.unitPriceEstimate * item.quantity)}
                          </p>
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            aria-label={`Decrease quantity of ${item.productName}`}
                            onClick={() => updateCartQuantity(item.key, -1)}
                            className="rounded border border-border p-1 hover:bg-subtle"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="w-6 text-center text-xs font-semibold">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            aria-label={`Increase quantity of ${item.productName}`}
                            onClick={() => updateCartQuantity(item.key, 1)}
                            className="rounded border border-border p-1 hover:bg-subtle"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Remove ${item.productName}`}
                            onClick={() => removeCartItem(item.key)}
                            className="ml-1 rounded p-1 text-danger hover:bg-danger-soft"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Input
                    label="Customer Name (Optional)"
                    placeholder="Walk-in guest"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                  />
                  <Input
                    label="Customer Phone (Optional)"
                    placeholder="9876543210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                  />
                </div>

                <Input
                  label="Order Notes (Optional)"
                  placeholder="Pack cutlery separately"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />

                <div className="rounded-md bg-subtle/50 p-3 text-sm space-y-1">
                  <div className="flex justify-between font-medium text-text-primary">
                    <span>Estimated Subtotal</span>
                    <span>{formatCurrency(estimatedSubtotal)}</span>
                  </div>
                  <p className="text-[11px] text-text-muted">
                    Exact GST &amp; final total are calculated strictly by the backend on submission.
                  </p>
                </div>

                <Button
                  className="w-full"
                  size="lg"
                  disabled={cart.length === 0 || createOrderMutation.isPending}
                  isLoading={createOrderMutation.isPending}
                  onClick={handlePlaceOrder}
                >
                  Place Order &amp; Collect Payment
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>
      )}

      <ItemOptionsModal
        product={customizingProduct}
        globalAddons={globalAddons}
        open={Boolean(customizingProduct)}
        onClose={() => setCustomizingProduct(null)}
        onConfirm={addItemToCart}
      />

      <PaymentModal
        order={createdOrderForPayment}
        open={Boolean(createdOrderForPayment)}
        onClose={() => setCreatedOrderForPayment(null)}
      />
    </div>
  );
}
