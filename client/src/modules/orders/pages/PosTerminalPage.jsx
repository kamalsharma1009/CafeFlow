import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle,
  Coffee,
  Minus,
  Plus,
  ShoppingBag,
  SlidersHorizontal,
  Trash2,
} from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  SearchInput,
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
 * POS Billing Terminal (`/app/pos`) inspired by Green Grounds Coffee POS.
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

  const totalProductCount = useMemo(
    () => categories.reduce((sum, cat) => sum + (cat.products?.length || 0), 0),
    [categories]
  );

  const cartQtyByProduct = useMemo(() => {
    const map = new Map();
    for (const item of cart) {
      map.set(item.productId, (map.get(item.productId) || 0) + item.quantity);
    }
    return map;
  }, [cart]);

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
        queryClient.invalidateQueries({ queryKey: ['customers'] }),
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
    <div className="space-y-5">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-text-primary">POS Billing</h1>
          <p className="text-sm text-text-secondary">
            Fast counter ordering, kitchen dispatch, and split or full settlement.
          </p>
        </div>
        {currentBranch && (
          <Badge variant="primary" className="self-start sm:self-auto">
            {currentBranch.name}
          </Badge>
        )}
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
          {/* Left/Center: Category Strip, Search & Clean Product Grid */}
          <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            <SearchInput
              aria-label="Search menu items"
              placeholder="Search items by name or SKU..."
              value={searchQuery}
              onChange={setSearchQuery}
            />

            {/* Category Cards (Reference 1 style) */}
            <div className="flex gap-2.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategoryId('ALL')}
                className={cn(
                  'min-w-[130px] shrink-0 rounded-xl border p-3 text-left transition-all',
                  selectedCategoryId === 'ALL'
                    ? 'border-brand bg-brand text-brand-foreground shadow-card'
                    : 'border-border bg-surface text-text-primary hover:border-brand/40'
                )}
              >
                <span
                  className={cn(
                    'inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold',
                    selectedCategoryId === 'ALL'
                      ? 'bg-white/15 text-white'
                      : 'bg-brand-soft text-brand dark:text-text-primary'
                  )}
                >
                  Available
                </span>
                <p className="mt-2 truncate text-sm font-bold">All Items</p>
                <p
                  className={cn(
                    'text-xs tabular-nums',
                    selectedCategoryId === 'ALL' ? 'text-white/80' : 'text-text-muted'
                  )}
                >
                  {totalProductCount} items
                </p>
              </button>

              {categories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                const count = cat.products?.length || 0;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategoryId(cat.id)}
                    className={cn(
                      'min-w-[140px] shrink-0 rounded-xl border p-3 text-left transition-all',
                      isSelected
                        ? 'border-brand bg-brand text-brand-foreground shadow-card'
                        : 'border-border bg-surface text-text-primary hover:border-brand/40'
                    )}
                  >
                    <span
                      className={cn(
                        'inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold',
                        isSelected
                          ? 'bg-white/15 text-white'
                          : 'bg-brand-soft text-brand dark:text-text-primary'
                      )}
                    >
                      Available
                    </span>
                    <p className="mt-2 truncate text-sm font-bold">{cat.name}</p>
                    <p
                      className={cn(
                        'text-xs tabular-nums',
                        isSelected ? 'text-white/80' : 'text-text-muted'
                      )}
                    >
                      {count} items
                    </p>
                  </button>
                );
              })}
            </div>

            {visibleProducts.length === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="No matching menu items"
                description="Add active products in Menu & Catalog or adjust your search filter."
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {visibleProducts.map((product) => {
                  const defaultVariant =
                    product.variants?.find((v) => v.isDefault) || product.variants?.[0];
                  const displayPrice = defaultVariant ? defaultVariant.price : product.basePrice;
                  const inCartQty = cartQtyByProduct.get(product.id) || 0;

                  return (
                    <div
                      key={product.id}
                      className={cn(
                        'group relative flex flex-col justify-between rounded-xl border bg-surface p-4 shadow-card transition-all hover:border-brand/60',
                        inCartQty > 0 ? 'border-brand/70 ring-1 ring-brand/20' : 'border-border'
                      )}
                    >
                      {inCartQty > 0 && (
                        <span className="absolute right-3 top-3 flex h-6 min-w-[24px] items-center justify-center rounded-full bg-brand px-1.5 text-xs font-bold tabular-nums text-brand-foreground">
                          {inCartQty}
                        </span>
                      )}

                      <div className="flex items-start gap-3">
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-ivory text-brand dark:text-accent">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Coffee className="h-5 w-5" aria-hidden="true" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1 pr-6">
                          <div className="flex items-center gap-1.5">
                            <FoodTypeBadge foodType={product.foodType} showLabel={false} />
                            <span className="truncate text-[11px] text-text-muted">
                              {product.categoryName}
                            </span>
                          </div>
                          <h3 className="mt-0.5 truncate text-sm font-semibold text-text-primary">
                            {product.name}
                          </h3>
                          {product.variants?.length > 0 && (
                            <p className="mt-0.5 text-[11px] text-text-secondary">
                              {product.variants.length} variant(s)
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="mt-4 flex items-center justify-between gap-2 pt-2 border-t border-border/60">
                        <span className="text-base font-bold tabular-nums text-text-primary">
                          {formatCurrency(displayPrice)}
                        </span>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`Customize ${product.name}`}
                            onClick={() => setCustomizingProduct(product)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-border bg-ivory text-text-secondary hover:bg-subtle hover:text-text-primary transition-colors"
                          >
                            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                          </button>
                          <Button
                            size="sm"
                            className="h-8 rounded-lg px-3"
                            onClick={() => handleProductClick(product)}
                          >
                            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                            Add
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Order Ticket & Checkout Panel */}
          <div className="lg:col-span-5 xl:col-span-4">
            <div className="sticky top-20 rounded-2xl border border-border bg-surface p-5 shadow-card space-y-4">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <div>
                  <h2 className="text-base font-bold text-text-primary">Current Order Ticket</h2>
                  <p className="text-xs text-text-muted">{cart.length} line(s) in ticket</p>
                </div>
                {cart.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCart([])}
                    className="text-xs font-medium text-danger hover:underline"
                  >
                    Clear
                  </button>
                )}
              </div>

              {orderError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-lg border border-danger/40 bg-danger-soft/70 p-3 text-xs text-danger-foreground"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
                  <span>{orderError}</span>
                </div>
              )}

              {/* Segmented Order Type Pills */}
              <div className="space-y-2.5">
                <div className="grid grid-cols-3 gap-1 rounded-lg border border-border bg-ivory p-1">
                  {ORDER_TYPES.map((t) => (
                    <button
                      key={t.value}
                      type="button"
                      onClick={() => setOrderType(t.value)}
                      className={cn(
                        'rounded-md py-1.5 text-xs font-semibold transition-colors',
                        orderType === t.value
                          ? 'bg-brand text-brand-foreground shadow-card'
                          : 'text-text-secondary hover:text-text-primary'
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>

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
                <div className="rounded-xl border border-dashed border-border bg-ivory/60 py-8 text-center text-sm text-text-secondary">
                  Select menu items on the left to build an order.
                </div>
              ) : (
                <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-xl border border-border bg-ivory/40">
                  {cart.map((item) => (
                    <li key={item.key} className="flex items-start justify-between gap-2 p-3">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-text-primary">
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
                        <p className="mt-1 text-xs font-semibold tabular-nums text-text-secondary">
                          {formatCurrency(item.unitPriceEstimate * item.quantity)}
                        </p>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          aria-label={`Decrease quantity of ${item.productName}`}
                          onClick={() => updateCartQuantity(item.key, -1)}
                          className="rounded-md border border-border bg-surface p-1 hover:bg-subtle"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="w-6 text-center text-xs font-bold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          aria-label={`Increase quantity of ${item.productName}`}
                          onClick={() => updateCartQuantity(item.key, 1)}
                          className="rounded-md border border-border bg-surface p-1 hover:bg-subtle"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          aria-label={`Remove ${item.productName}`}
                          onClick={() => removeCartItem(item.key)}
                          className="ml-1 rounded-md p-1 text-danger hover:bg-danger-soft"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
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

              <div className="rounded-xl border border-border bg-ivory p-3.5 text-sm space-y-1">
                <div className="flex justify-between font-bold tabular-nums text-text-primary">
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
            </div>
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
