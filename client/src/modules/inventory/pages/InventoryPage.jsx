import { useQuery } from '@tanstack/react-query';
import {
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Package,
  Plus,
  RefreshCw,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  Select,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/index.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { cn } from '../../../utils/cn.js';
import { formatDateTime } from '../../../utils/formatters.js';
import { CreateIngredientModal } from '../components/CreateIngredientModal.jsx';
import { StockActionModal } from '../components/StockActionModal.jsx';
import {
  listIngredientsRequest,
  listStockMovementsRequest,
} from '../services/inventoryService.js';

/**
 * Concurrency-Safe Inventory Management Page (`/app/inventory`).
 */
export function InventoryPage() {
  const { currentBranch } = useBranch();
  const branchId = currentBranch?.id;

  const [activeTab, setActiveTab] = useState('stock');
  const [lowStockOnly, setLowStockOnly] = useState(false);
  const [includeInactive, setIncludeInactive] = useState(false);

  const [movementIngredientId, setMovementIngredientId] = useState('');
  const [movementPage, setMovementPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [actionModal, setActionModal] = useState({ open: false, mode: 'adjustment', ingredientId: '' });

  const {
    data: ingredients = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['ingredients', { branchId, lowStockOnly, includeInactive }],
    queryFn: () => listIngredientsRequest({ branchId, lowStockOnly, includeInactive }),
  });

  const {
    data: movementsData,
    isLoading: movLoading,
    isError: movError,
    error: movErrObj,
    refetch: refetchMovements,
  } = useQuery({
    queryKey: ['stock-movements', { branchId, ingredientId: movementIngredientId, page: movementPage }],
    queryFn: () =>
      listStockMovementsRequest({
        branchId,
        ingredientId: movementIngredientId || undefined,
        page: movementPage,
        limit: 30,
      }),
    enabled: activeTab === 'movements',
  });

  const movements = movementsData?.items || [];
  const pagination = movementsData?.pagination || { page: 1, totalPages: 1 };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Inventory</h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Track on-hand, reserved, and available ingredient quantities
            {currentBranch ? ` for ${currentBranch.name}` : ''}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={ingredients.length === 0}
            onClick={() =>
              setActionModal({ open: true, mode: 'wastage', ingredientId: ingredients[0]?.id || '' })
            }
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            Record Wastage
          </Button>
          <Button
            variant="outline"
            disabled={ingredients.length === 0}
            onClick={() =>
              setActionModal({ open: true, mode: 'adjustment', ingredientId: ingredients[0]?.id || '' })
            }
          >
            <ArrowUpDown className="h-4 w-4" aria-hidden="true" />
            Adjust Stock
          </Button>
          <Button onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Ingredient
          </Button>
        </div>
      </div>

      <div role="tablist" className="flex gap-2 border-b border-border">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'stock'}
          onClick={() => setActiveTab('stock')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'stock'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          )}
        >
          Stock Levels
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'movements'}
          onClick={() => setActiveTab('movements')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'movements'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          )}
        >
          Movements Ledger
        </button>
      </div>

      {activeTab === 'stock' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-6">
            <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={lowStockOnly}
                onChange={(e) => setLowStockOnly(e.target.checked)}
                className="h-4 w-4 rounded border-border text-brand"
              />
              <span>Low-stock alerts only</span>
            </label>
            <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
              <input
                type="checkbox"
                checked={includeInactive}
                onChange={(e) => setIncludeInactive(e.target.checked)}
                className="h-4 w-4 rounded border-border text-brand"
              />
              <span>Show inactive ingredients</span>
            </label>
          </div>

          {isLoading ? (
            <SkeletonTable rows={4} />
          ) : isError ? (
            <ErrorState
              title="Unable to load inventory"
              message={error?.message}
              onRetry={() => refetch()}
            />
          ) : ingredients.length === 0 ? (
            <EmptyState
              icon={Package}
              title="No ingredients found"
              description="Add ingredients to monitor branch stock and link them to menu recipes."
              action={
                <Button onClick={() => setCreateOpen(true)}>
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  Add First Ingredient
                </Button>
              }
            />
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Ingredient</TableHead>
                  <TableHead>Unit</TableHead>
                  <TableHead>On Hand</TableHead>
                  <TableHead>Reserved</TableHead>
                  <TableHead>Available</TableHead>
                  <TableHead>Reorder Level</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ingredients.map((ing) => (
                  <TableRow key={ing.id}>
                    <TableCell>
                      <div>
                        <span className="font-medium text-text-primary">{ing.name}</span>
                        {ing.sku && <p className="text-xs font-mono text-text-muted">{ing.sku}</p>}
                      </div>
                    </TableCell>
                    <TableCell className="text-xs font-medium text-text-secondary">
                      {ing.unit}
                    </TableCell>
                    <TableCell>{Number(ing.onHandQty).toFixed(3)}</TableCell>
                    <TableCell className="text-text-secondary">
                      {Number(ing.reservedQty).toFixed(3)}
                    </TableCell>
                    <TableCell className="font-semibold">
                      {Number(ing.availableQty).toFixed(3)}
                    </TableCell>
                    <TableCell className="text-text-secondary">
                      {Number(ing.reorderLevel).toFixed(3)}
                    </TableCell>
                    <TableCell>
                      {ing.isLowStock ? (
                        <Badge variant="danger">Low Stock</Badge>
                      ) : (
                        <Badge variant="success">Healthy</Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() =>
                          setActionModal({ open: true, mode: 'adjustment', ingredientId: ing.id })
                        }
                      >
                        Adjust
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="max-w-xs">
            <Select
              aria-label="Filter movements by ingredient"
              value={movementIngredientId}
              onChange={(e) => {
                setMovementIngredientId(e.target.value);
                setMovementPage(1);
              }}
              options={[
                { value: '', label: 'All Ingredients' },
                ...ingredients.map((i) => ({ value: i.id, label: i.name })),
              ]}
            />
          </div>

          {movLoading ? (
            <SkeletonTable rows={4} />
          ) : movError ? (
            <ErrorState
              title="Unable to load movements"
              message={movErrObj?.message}
              onRetry={() => refetchMovements()}
            />
          ) : movements.length === 0 ? (
            <EmptyState
              icon={ArrowUpDown}
              title="No stock movements recorded"
              description="Adjustments, order reservations, consumption, and wastage appear here."
            />
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Ingredient</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Qty Delta</TableHead>
                    <TableHead>Balance After</TableHead>
                    <TableHead>Notes</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {movements.map((mov) => (
                    <TableRow key={mov.id}>
                      <TableCell className="text-xs text-text-secondary">
                        {formatDateTime(mov.createdAt)}
                      </TableCell>
                      <TableCell className="font-medium">
                        {mov.ingredient?.name || '—'}
                      </TableCell>
                      <TableCell>
                        <Badge variant="neutral">{mov.type}</Badge>
                      </TableCell>
                      <TableCell className="font-mono text-xs">
                        {mov.quantityDelta} {mov.ingredient?.unit || ''}
                      </TableCell>
                      <TableCell className="font-mono text-xs">{mov.balanceAfter}</TableCell>
                      <TableCell className="text-xs text-text-secondary">
                        {mov.notes || '—'}
                      </TableCell>
                    </TableRow>
                  ))}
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
                      disabled={movementPage <= 1}
                      onClick={() => setMovementPage((p) => Math.max(1, p - 1))}
                    >
                      <ChevronLeft className="h-4 w-4" /> Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={movementPage >= pagination.totalPages}
                      onClick={() => setMovementPage((p) => p + 1)}
                    >
                      Next <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}

      <CreateIngredientModal open={createOpen} onClose={() => setCreateOpen(false)} />
      <StockActionModal
        mode={actionModal.mode}
        ingredients={ingredients}
        initialIngredientId={actionModal.ingredientId}
        open={actionModal.open}
        onClose={() => setActionModal((prev) => ({ ...prev, open: false }))}
      />
    </div>
  );
}
