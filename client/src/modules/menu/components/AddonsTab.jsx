import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Layers, Pencil, Plus, PowerOff } from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  EmptyState,
  ErrorState,
  SkeletonTable,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/index.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { AddonFormModal } from './AddonFormModal.jsx';
import { FoodTypeBadge } from './FoodTypeBadge.jsx';
import { deactivateAddonRequest, listAddonsRequest } from '../services/productService.js';

/**
 * Add-ons management tab rendered inside ProductsPage (`/app/menu`).
 */
export function AddonsTab({ products = [], isOwner }) {
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [includeInactive, setIncludeInactive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAddon, setEditingAddon] = useState(null);

  const {
    data: addons = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['addons', { includeInactive }],
    queryFn: () => listAddonsRequest({ includeInactive }),
  });

  const deactivateMutation = useMutation({
    mutationFn: (addonId) => deactivateAddonRequest(addonId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['addons'] }),
        queryClient.invalidateQueries({ queryKey: ['menu'] }),
      ]);
      showToast({
        title: 'Add-on deactivated',
        description: 'This add-on is now hidden from active menus.',
        variant: 'info',
      });
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      showToast({ title: 'Action failed', description: normalized.message, variant: 'error' });
    },
  });

  const productNameMap = new Map(products.map((p) => [p.id, p.name]));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
            className="h-4 w-4 rounded border-border text-brand"
          />
          <span>Show inactive add-ons</span>
        </label>

        {isOwner && (
          <Button
            size="sm"
            onClick={() => {
              setEditingAddon(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Add-on
          </Button>
        )}
      </div>

      {isLoading ? (
        <SkeletonTable rows={3} />
      ) : isError ? (
        <ErrorState
          title="Unable to load add-ons"
          message={error?.message || 'Failed to fetch menu add-ons.'}
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      ) : addons.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No add-ons yet"
          description="Create global add-ons (like extra shot or cheese) or link them to specific products."
          action={
            isOwner ? (
              <Button
                size="sm"
                onClick={() => {
                  setEditingAddon(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Add-on
              </Button>
            ) : null
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Scope</TableHead>
              <TableHead>Price</TableHead>
              <TableHead>Status</TableHead>
              {isOwner && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {addons.map((addon) => (
              <TableRow key={addon.id}>
                <TableCell className="font-medium text-text-primary">{addon.name}</TableCell>
                <TableCell>
                  <FoodTypeBadge foodType={addon.foodType} />
                </TableCell>
                <TableCell className="text-text-secondary">
                  {addon.productId
                    ? productNameMap.get(addon.productId) || 'Product-specific'
                    : 'Cafe-wide'}
                </TableCell>
                <TableCell>{formatCurrency(addon.price)}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={addon.isActive ? 'success' : 'neutral'}>
                      {addon.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                    {addon.isActive && (
                      <Badge variant={addon.isAvailable ? 'primary' : 'warning'}>
                        {addon.isAvailable ? 'Available' : 'Out of stock'}
                      </Badge>
                    )}
                  </div>
                </TableCell>
                {isOwner && (
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit add-on ${addon.name}`}
                        onClick={() => {
                          setEditingAddon(addon);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      {addon.isActive && (
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label={`Deactivate add-on ${addon.name}`}
                          disabled={deactivateMutation.isPending}
                          onClick={() => deactivateMutation.mutate(addon.id)}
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
      )}

      {isOwner && (
        <AddonFormModal
          addon={editingAddon}
          products={products}
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingAddon(null);
          }}
        />
      )}
    </div>
  );
}
