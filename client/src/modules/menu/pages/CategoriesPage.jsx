import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FolderTree, Lock, Pencil, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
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
import { useAuth } from '../../../hooks/useAuth.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { CategoryFormModal } from '../components/CategoryFormModal.jsx';
import {
  deleteCategoryRequest,
  listCategoriesRequest,
} from '../services/categoryService.js';

/**
 * Menu Categories management page (`GET/POST/PATCH/DELETE /categories`).
 */
export function CategoriesPage() {
  const { user } = useAuth();
  const isOwner = Boolean(user?.isOwner);
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [includeInactive, setIncludeInactive] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);

  const {
    data: categories = [],
    isLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useQuery({
    queryKey: ['categories', { includeInactive }],
    queryFn: () => listCategoriesRequest({ includeInactive }),
  });

  const deleteMutation = useMutation({
    mutationFn: (categoryId) => deleteCategoryRequest(categoryId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['categories'] }),
        queryClient.invalidateQueries({ queryKey: ['menu'] }),
      ]);
      showToast({
        title: 'Category deleted',
        description: 'The category has been removed.',
        variant: 'info',
      });
    },
    onError: (err) => {
      const normalized = normalizeApiError(err);
      showToast({
        title: 'Cannot delete category',
        description: normalized.message,
        variant: 'error',
      });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Menu Categories
            </h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Group products by category, control display order, and manage visibility.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Link to="/app/menu">
            <Button variant="outline">Manage Products &amp; Add-ons</Button>
          </Link>
          {isOwner && (
            <Button
              onClick={() => {
                setEditingCategory(null);
                setModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add Category
            </Button>
          )}
        </div>
      </div>

      {!isOwner && (
        <div className="flex items-center gap-2.5 rounded-lg border border-border bg-subtle/60 px-4 py-3 text-sm text-text-secondary">
          <Lock className="h-4 w-4 shrink-0 text-text-muted" aria-hidden="true" />
          <span>Only cafe owners can create, edit, or delete menu categories.</span>
        </div>
      )}

      <div className="flex items-center justify-between">
        <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
          <input
            type="checkbox"
            checked={includeInactive}
            onChange={(e) => setIncludeInactive(e.target.checked)}
            className="h-4 w-4 rounded border-border text-brand focus:ring-accent"
          />
          <span>Show inactive categories</span>
        </label>
      </div>

      {isLoading ? (
        <SkeletonTable rows={4} />
      ) : isError ? (
        <ErrorState
          title="Unable to load categories"
          message={error?.message || 'Failed to fetch menu categories.'}
          onRetry={() => refetch()}
          isRetrying={isFetching}
        />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Create your first category (e.g., Hot Coffees, Cold Beverages, Bakery) before adding products."
          action={
            isOwner ? (
              <Button
                onClick={() => {
                  setEditingCategory(null);
                  setModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Create First Category
              </Button>
            ) : null
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Description</TableHead>
              <TableHead>Products</TableHead>
              <TableHead>Sort Order</TableHead>
              <TableHead>Status</TableHead>
              {isOwner && <TableHead className="text-right">Actions</TableHead>}
            </TableRow>
          </TableHeader>
          <TableBody>
            {categories.map((cat) => (
              <TableRow key={cat.id}>
                <TableCell className="font-medium text-text-primary">{cat.name}</TableCell>
                <TableCell className="max-w-xs truncate text-text-secondary">
                  {cat.description || '—'}
                </TableCell>
                <TableCell>{cat._count?.products ?? 0}</TableCell>
                <TableCell>{cat.sortOrder}</TableCell>
                <TableCell>
                  <Badge variant={cat.isActive ? 'success' : 'neutral'}>
                    {cat.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                {isOwner && (
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Edit ${cat.name}`}
                        onClick={() => {
                          setEditingCategory(cat);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Delete ${cat.name}`}
                        disabled={deleteMutation.isPending}
                        onClick={() => deleteMutation.mutate(cat.id)}
                        className="text-danger hover:bg-danger-soft"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Delete
                      </Button>
                    </div>
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {isOwner && (
        <CategoryFormModal
          category={editingCategory}
          open={modalOpen}
          onClose={() => {
            setModalOpen(false);
            setEditingCategory(null);
          }}
        />
      )}
    </div>
  );
}
