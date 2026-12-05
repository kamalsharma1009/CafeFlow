import { useQuery } from '@tanstack/react-query';
import { BookOpen, Lock, Pencil, Plus, RefreshCw } from 'lucide-react';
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
import { useAuth } from '../../../hooks/useAuth.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { listIngredientsRequest } from '../../inventory/services/inventoryService.js';
import { listProductsRequest } from '../../menu/services/productService.js';
import { RecipeFormModal } from '../components/RecipeFormModal.jsx';
import { listRecipesRequest } from '../services/recipeService.js';

/**
 * Recipes & Ingredient Costing Page (`/app/recipes`).
 */
export function RecipesPage() {
  const { user } = useAuth();
  const isOwner = Boolean(user?.isOwner);
  const { currentBranch } = useBranch();

  const [productFilterId, setProductFilterId] = useState('');
  const [includeInactive, setIncludeInactive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRecipe, setEditingRecipe] = useState(null);

  const { data: productData } = useQuery({
    queryKey: ['products', { page: 1, limit: 100 }],
    queryFn: () => listProductsRequest({ page: 1, limit: 100 }),
  });

  const { data: ingredients = [] } = useQuery({
    queryKey: ['ingredients', { branchId: currentBranch?.id }],
    queryFn: () => listIngredientsRequest({ branchId: currentBranch?.id }),
  });

  const {
    data: recipes = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['recipes', { productId: productFilterId, includeInactive }],
    queryFn: () =>
      listRecipesRequest({
        productId: productFilterId || undefined,
        includeInactive,
      }),
  });

  const products = productData?.items || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">Recipes</h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Link menu items to branch ingredients for automatic reservation and consumption.
          </p>
        </div>

        {isOwner && (
          <Button
            onClick={() => {
              setEditingRecipe(null);
              setModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Recipe
          </Button>
        )}
      </div>

      {!isOwner && (
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-subtle/60 px-4 py-3 text-sm text-text-secondary">
          <Lock className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          <span>Only cafe owners can create or modify recipes.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="w-full max-w-xs">
          <Select
            aria-label="Filter recipes by product"
            value={productFilterId}
            onChange={(e) => setProductFilterId(e.target.value)}
            options={[
              { value: '', label: 'All Products' },
              ...products.map((p) => ({ value: p.id, label: p.name })),
            ]}
          />
        </div>

        <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
            className="h-4 w-4 rounded border-border text-brand"
          />
          <span>Show inactive recipes</span>
        </label>
      </div>

      {isLoading ? (
        <SkeletonTable rows={4} />
      ) : isError ? (
        <ErrorState
          title="Unable to load recipes"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : recipes.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No recipes defined yet"
          description="Create recipes so kitchen orders automatically reserve and deduct ingredient stock."
          action={
            isOwner ? (
              <Button
                onClick={() => {
                  setEditingRecipe(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create First Recipe
              </Button>
            ) : null
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product / Variant</TableHead>
              <TableHead>Ingredients</TableHead>
              <TableHead>Notes</TableHead>
              <TableHead>Status</TableHead>
              {isOwner && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {recipes.map((recipe) => (
              <TableRow key={recipe.id}>
                <TableCell>
                  <div>
                    <span className="font-medium text-text-primary">
                      {recipe.product?.name || '—'}
                    </span>
                    <p className="text-xs text-text-secondary">
                      {recipe.variant?.name ? `Variant: ${recipe.variant.name}` : 'Base Product'}
                    </p>
                  </div>
                </TableCell>
                <TableCell>
                  <ul className="space-y-0.5 text-xs text-text-secondary">
                    {(recipe.items || []).map((item) => (
                      <li key={item.id}>
                        {item.ingredient?.name}:{' '}
                        <strong className="text-text-primary">
                          {Number(item.quantity).toFixed(3)} {item.ingredient?.unit}
                        </strong>
                      </li>
                    ))}
                  </ul>
                </TableCell>
                <TableCell className="max-w-xs truncate text-xs text-text-secondary">
                  {recipe.notes || '—'}
                </TableCell>
                <TableCell>
                  <Badge variant={recipe.isActive ? 'success' : 'neutral'}>
                    {recipe.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                {isOwner && (
                  <TableCell className="text-right">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Edit recipe for ${recipe.product?.name}`}
                      onClick={() => {
                        setEditingRecipe(recipe);
                        setModalOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {isOwner && (
        <RecipeFormModal
          recipe={editingRecipe}
          products={products}
          ingredients={ingredients}
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingRecipe(null);
          }}
        />
      )}
    </div>
  );
}
