import { useQuery } from '@tanstack/react-query';
import { PackageCheck, Pencil, Plus, RefreshCw, Truck } from 'lucide-react';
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
import { useBranch } from '../../../hooks/useBranch.js';
import { cn } from '../../../utils/cn.js';
import { formatCurrency, formatDateTime } from '../../../utils/formatters.js';
import { listIngredientsRequest } from '../../inventory/services/inventoryService.js';
import { PurchaseOrderModal } from '../components/PurchaseOrderModal.jsx';
import { ReceiveGoodsModal } from '../components/ReceiveGoodsModal.jsx';
import { SupplierFormModal } from '../components/SupplierFormModal.jsx';
import {
  listPurchaseOrdersRequest,
  listSuppliersRequest,
} from '../services/supplierService.js';

const PO_STATUS_VARIANT = {
  ORDERED: 'warning',
  PARTIALLY_RECEIVED: 'accent',
  RECEIVED: 'success',
  CANCELLED: 'danger',
};

/**
 * Suppliers & Purchase Orders (GRN) Management Page (`/app/suppliers`).
 */
export function SuppliersAndPurchasesPage() {
  const { currentBranch } = useBranch();
  const branchId = currentBranch?.id;

  const [activeTab, setActiveTab] = useState('purchases');
  const [supplierModalOpen, setSupplierModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [poModalOpen, setPoModalOpen] = useState(false);
  const [receivingPo, setReceivingPo] = useState(null);

  const {
    data: suppliers = [],
    isLoading: supLoading,
    isError: supError,
    error: supErrObj,
    refetch: refetchSuppliers,
  } = useQuery({
    queryKey: ['suppliers'],
    queryFn: listSuppliersRequest,
  });

  const {
    data: purchaseOrders = [],
    isLoading: poLoading,
    isFetching: poFetching,
    isError: poError,
    error: poErrObj,
    refetch: refetchPos,
  } = useQuery({
    queryKey: ['purchase-orders', { branchId }],
    queryFn: () => listPurchaseOrdersRequest({ branchId }),
  });

  const { data: ingredients = [] } = useQuery({
    queryKey: ['ingredients', { branchId }],
    queryFn: () => listIngredientsRequest({ branchId }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Suppliers &amp; Purchases
            </h1>
            {poFetching && !poLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Manage vendor directory, issue purchase orders, and record goods receipts into stock.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setEditingSupplier(null);
              setSupplierModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Supplier
          </Button>
          <Button
            disabled={suppliers.length === 0 || ingredients.length === 0}
            onClick={() => setPoModalOpen(true)}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Create Purchase Order
          </Button>
        </div>
      </div>

      <div role="tablist" className="flex gap-2 border-b border-border">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'purchases'}
          onClick={() => setActiveTab('purchases')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'purchases'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          )}
        >
          Purchase Orders ({purchaseOrders.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'suppliers'}
          onClick={() => setActiveTab('suppliers')}
          className={cn(
            'px-4 py-2.5 text-sm font-medium border-b-2 transition-colors',
            activeTab === 'suppliers'
              ? 'border-brand text-brand'
              : 'border-transparent text-text-secondary hover:text-text-primary'
          )}
        >
          Suppliers ({suppliers.length})
        </button>
      </div>

      {activeTab === 'purchases' ? (
        poLoading ? (
          <SkeletonTable rows={4} />
        ) : poError ? (
          <ErrorState
            title="Unable to load purchase orders"
            message={poErrObj?.message}
            onRetry={() => refetchPos()}
          />
        ) : purchaseOrders.length === 0 ? (
          <EmptyState
            icon={PackageCheck}
            title="No purchase orders yet"
            description="Create a supplier and branch ingredients, then issue a purchase order."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>PO #</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchaseOrders.map((po) => (
                <TableRow key={po.id}>
                  <TableCell className="font-mono text-xs font-semibold">
                    {po.poNumber || po.id.slice(0, 8)}
                  </TableCell>
                  <TableCell className="font-medium">{po.supplier?.name || '—'}</TableCell>
                  <TableCell className="text-xs text-text-secondary">
                    {(po.items || [])
                      .map((i) => `${i.ingredient?.name || 'Item'} (${i.receivedQty ?? 0}/${i.orderedQty})`)
                      .join(', ')}
                  </TableCell>
                  <TableCell className="font-medium">{formatCurrency(po.totalAmount)}</TableCell>
                  <TableCell>
                    <Badge variant={PO_STATUS_VARIANT[po.status] || 'neutral'}>
                      {po.status?.replace('_', ' ')}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-xs text-text-secondary">
                    {formatDateTime(po.createdAt)}
                  </TableCell>
                  <TableCell className="text-right">
                    {po.status !== 'RECEIVED' && po.status !== 'CANCELLED' && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setReceivingPo(po)}
                      >
                        <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        Receive Goods
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      ) : supLoading ? (
        <SkeletonTable rows={3} />
      ) : supError ? (
        <ErrorState
          title="Unable to load suppliers"
          message={supErrObj?.message}
          onRetry={() => refetchSuppliers()}
        />
      ) : suppliers.length === 0 ? (
        <EmptyState
          icon={Truck}
          title="No suppliers registered"
          description="Add your coffee roasters, dairy vendors, and packaging suppliers."
          action={
            <Button
              onClick={() => {
                setEditingSupplier(null);
                setSupplierModalOpen(true);
              }}
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Add First Supplier
            </Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Supplier</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>GSTIN</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {suppliers.map((sup) => (
              <TableRow key={sup.id}>
                <TableCell>
                  <div>
                    <span className="font-medium text-text-primary">{sup.name}</span>
                    {sup.address && <p className="text-xs text-text-muted">{sup.address}</p>}
                  </div>
                </TableCell>
                <TableCell className="text-xs text-text-secondary">
                  {[sup.contactName, sup.phone, sup.email].filter(Boolean).join(' • ') || '—'}
                </TableCell>
                <TableCell className="font-mono text-xs text-text-secondary">
                  {sup.gstin || '—'}
                </TableCell>
                <TableCell>
                  <Badge variant={sup.isActive ? 'success' : 'neutral'}>
                    {sup.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                </TableCell>
                <TableCell className="text-right">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setEditingSupplier(sup);
                      setSupplierModalOpen(true);
                    }}
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    Edit
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <SupplierFormModal
        supplier={editingSupplier}
        open={supplierModalOpen}
        onClose={() => {
          setSupplierModalOpen(false);
          setEditingSupplier(null);
        }}
      />

      <PurchaseOrderModal
        suppliers={suppliers}
        ingredients={ingredients}
        open={poModalOpen}
        onClose={() => setPoModalOpen(false)}
      />

      <ReceiveGoodsModal
        purchaseOrder={receivingPo}
        open={Boolean(receivingPo)}
        onClose={() => setReceivingPo(null)}
      />
    </div>
  );
}
