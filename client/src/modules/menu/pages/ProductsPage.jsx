import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  Layers,
  Lock,
  Pencil,
  Plus,
  PowerOff,
  RefreshCw,
  Search,
  UtensilsCrossed,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Input,
  Select,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/index.js';
import { FOOD_TYPES } from '../../../constants/enums.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import { cn } from '../../../utils/cn.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { AddonsTab } from '../components/AddonsTab.jsx';
import { FoodTypeBadge } from '../components/FoodTypeBadge.jsx';
import { ProductFormModal } from '../components/ProductFormModal.jsx';
import { VariantsManagerModal } from '../components/VariantsManagerModal.jsx';
import { listCategoriesRequest } from '../services/categoryService.js';
import {
  deactivateProductRequest,
  listProductsRequest,
  updateProductRequest,
} from '../services/productService.js';

/**
 * Menu & Catalog page combining searchable/paginated Products, Variants manager, and Add-ons.
 */
export function ProductsPage() {
  const { user } = useAuth();
  const isOwner = Boolean(user?.isOwner);
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [activeTab, setActiveTab] = useState('products');
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [foodType, setFoodType] = useState('');
  const [isAvailableFilter, setIsAvailableFilter] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [page, setPage] = useState(1);

  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [variantsProductId, setVariantsProductId] = useState(null);

  const { data: categories = [] } = useQuery({
    queryKey: ['categories', { includeInactive: true }],
    queryFn: () => listCategoriesRequest({ includeInactive: true }),
  });

  const {
    data: productData,
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: [
      'products',
      {
        categoryId,
        foodType,
        search,
        isAvailable: isAvailableFilter,
        includeInactive,
        page,
      },
    ],
    queryFn: () =>
      listProductsRequest({
        categoryId,
        foodType,
        search,
        isAvailable: isAvailableFilter,
        includeInactive,
        page,
        limit: 20,
      }),
  });

  const products = productData?.items || [];
  const pagination = productData?.pagination || { page: 1, totalPages: 1, total: 0 };
  const variantsProduct = products.find((p) => p.id === variantsProductId) || null;

  const availabilityMutation = useMutation({
    mutationFn: ({ productId, isAvailable }) =>
      updateProductRequest({ productId, payload: { isAvailable } }),
    onSuccess: async (updated) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['menu'] }),
      ]);
      showToast({
        title: updated.isAvailable ? 'Marked available' : 'Marked unavailable',
        description: `${updated.name} availability updated.`,
        variant: 'info',
      });
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      showToast({ title: 'Update failed', description: normalized.message, variant: 'error' });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (productId) => deactivateProductRequest(productId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['products'] }),
        queryClient.invalidateQueries({ queryKey: ['menu'] }),
      ]);
      showToast({
        title: 'Product deactivated',
        description: 'Product removed from active ordering.',
        variant: 'info',
      });
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      showToast({ title: 'Action failed', description: normalized.message, variant: 'error' });
    },
  });

  const categoryFilterOptions = [
    { value: '', label: 'All Categories' },
    ...categories.map((c) => ({ value: c.id, label: c.name })),
  ];

  const foodTypeFilterOptions = [{ value: '', label: 'All Food Types' }, ...FOOD_TYPES];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Menu &amp; Catalog
            </h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Manage menu products, size variants, pricing, GST rates, and add-ons.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/app/categories">
            <Button variant="outline">Categories</Button>
          </Link>
          {isOwner && activeTab === 'products' && (
            <Button
              disabled={categories.length === 0}
              title={categories.length === 0 ? 'Create a category first' : undefined}
              onClick={() => {
                setEditingProduct(null);
                setProductModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Product
            </Button>
          )}
        </div>
      </div>

      {!isOwner && (
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-subtle/60 px-4 py-3 text-sm text-text-secondary">
          <Lock className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          <span>Only cafe owners can create, edit, or deactivate menu items.</span>
        </div>
      )}

      <div role="tablist" aria-label="Menu sections" className="flex gap-2 border-b border-border">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'products'}
          onClick={() => setActiveTab('products')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'products'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          )}
        >
          Products &amp; Variants
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'addons'}
          onClick={() => setActiveTab('addons')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'addons'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          )}
        >
          Add-ons
        </button>
      </div>

      {activeTab === 'addons' ? (
        <AddonsTab products={products} isOwner={isOwner} />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="relative">
              <Input
                aria-label="Search products"
                placeholder="Search by name or SKU..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                rightElement={<Search className="h-4 w-4 text-text-muted" aria-hidden="true" />}
              />
            </div>

            <Select
              aria-label="Filter by category"
              options={categoryFilterOptions}
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
            />

            <Select
              aria-label="Filter by food type"
              options={foodTypeFilterOptions}
              value={foodType}
              onChange={(e) => {
                setFoodType(e.target.value);
                setPage(1);
              }}
            />

            <Select
              aria-label="Filter by availability"
              value={isAvailableFilter}
              onChange={(e) => {
                setIsAvailableFilter(e.target.value);
                setPage(1);
              }}
              options={[
                { value: '', label: 'All Availability' },
                { value: 'true', label: 'Available Only' },
                { value: 'false', label: 'Unavailable Only' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between">
            <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => {
                  setIncludeInactive(e.target.checked);
                  setPage(1);
                }}
                className="h-4 w-4 rounded border-border text-brand"
              />
              <span>Show inactive products</span>
            </label>
            <p className="text-xs text-text-muted">{pagination.total} item(s)</p>
          </div>

          {isLoading ? (
            <SkeletonTable rows={5} />
          ) : isError ? (
            <ErrorState
              title="Unable to load products"
              message={error?.message || 'Failed to fetch menu products.'}
              onRetry={() => refetch()}
              isRetrying={isFetching}
            />
          ) : products.length === 0 ? (
            <EmptyState
              icon={UtensilsCrossed}
              title="No products found"
              description={
                categories.length === 0
                  ? 'Create a category first, then add your cafe products.'
                  : 'Try adjusting your filters or add a new menu product.'
              }
              action={
                categories.length === 0 ? (
                  <Link to="/app/categories">
                    <Button>Go to Categories</Button>
                  </Link>
                ) : isOwner ? (
                  <Button
                    onClick={() => {
                      setEditingProduct(null);
                      setProductModalOpen(true);
                    }}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    Add Product
                  </Button>
                ) : null
              }
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Product</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Base Price</TableHead>
                    <TableHead>Variants</TableHead>
                    <TableHead>Availability</TableHead>
                    <TableHead>Status</TableHead>
                    {isOwner && <TableHead className="text-right">Actions</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-ivory text-text-muted">
                            {product.imageUrl ? (
                              <img
                                src={product.imageUrl}
                                alt={product.name}
                                loading="lazy"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <UtensilsCrossed className="h-4 w-4" aria-hidden="true" />
                            )}
                          </div>
                          <div className="space-y-0.5">
                            <div className="flex items-center gap-2">
                              <FoodTypeBadge foodType={product.foodType} showLabel={false} />
                              <span className="font-medium text-text-primary">{product.name}</span>
                            </div>
                            {product.sku && (
                              <p className="text-xs font-mono text-text-muted">{product.sku}</p>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell className="text-text-secondary">
                        {product.category?.name || '—'}
                      </TableCell>
                      <TableCell>
                        <div>
                          <span className="font-medium">{formatCurrency(product.basePrice)}</span>
                          <span className="ml-1.5 text-xs text-text-muted">
                            +{Number(product.taxRate || 0)}% GST
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        {isOwner ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setVariantsProductId(product.id)}
                          >
                            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                            {product.variants?.length || 0} variant(s)
                          </Button>
                        ) : (
                          <span className="text-xs text-text-secondary">
                            {product.variants?.length || 0} variant(s)
                          </span>
                        )}
                      </TableCell>
                      <TableCell>
                        {isOwner ? (
                          <button
                            type="button"
                            disabled={availabilityMutation.isPending}
                            onClick={() =>
                              availabilityMutation.mutate({
                                productId: product.id,
                                isAvailable: !product.isAvailable,
                              })
                            }
                            aria-label={`Toggle availability for ${product.name}`}
                          >
                            <Badge variant={product.isAvailable ? 'primary' : 'warning'}>
                              {product.isAvailable ? 'Available' : 'Out of Stock'}
                            </Badge>
                          </button>
                        ) : (
                          <Badge variant={product.isAvailable ? 'primary' : 'warning'}>
                            {product.isAvailable ? 'Available' : 'Out of Stock'}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant={product.isActive ? 'success' : 'neutral'}>
                          {product.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      {isOwner && (
                        <TableCell className="text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Button
                              variant="ghost"
                              size="sm"
                              aria-label={`Edit ${product.name}`}
                              onClick={() => {
                                setEditingProduct(product);
                                setProductModalOpen(true);
                              }}
                            >
                              <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                            {product.isActive && (
                              <Button
                                variant="ghost"
                                size="sm"
                                aria-label={`Deactivate ${product.name}`}
                                disabled={deactivateMutation.isPending}
                                onClick={() => deactivateMutation.mutate(product.id)}
                                className="text-danger hover:bg-danger-soft"
                              >
                                <PowerOff className="h-3.5 w-3.5" aria-hidden="true" />
                                Deactivate
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {pagination.totalPages > 1 && (
                <div className="flex items-center justify-between pt-2">
                  <p className="text-xs text-text-secondary">
                    Page {pagination.page} of {pagination.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page <= 1}
                      onClick={() => setPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={page >= pagination.totalPages}
                      onClick={() => setPage((p) => p + 1)}
                    >
                      Next
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {isOwner && (
        <>
          <ProductFormModal
            product={editingProduct}
            categories={categories}
            open={productModalOpen}
            onClose={() => {
              setProductModalOpen(false);
              setEditingProduct(null);
            }}
          />
          <VariantsManagerModal
            product={variantsProduct}
            open={Boolean(variantsProduct)}
            onClose={() => setVariantsProductId(null)}
          />
        </>
      )}
    </div>
  );
}
