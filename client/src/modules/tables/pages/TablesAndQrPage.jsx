import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Armchair,
  Pencil,
  Plus,
  PowerOff,
  QrCode,
  RefreshCw,
  RotateCw,
} from 'lucide-react';
import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
  ErrorState,
  SkeletonCard,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '../../../components/ui/index.js';
import { useAuth } from '../../../hooks/useAuth.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { useToast } from '../../../hooks/useToast.js';
import { normalizeApiError } from '../../../utils/errorNormalizer.js';
import { QrCodeModal } from '../components/QrCodeModal.jsx';
import { QrPreviewModal } from '../components/QrPreviewModal.jsx';
import { TableFormModal } from '../components/TableFormModal.jsx';
import {
  listQrCodesRequest,
  rotateQrTokenRequest,
  updateQrCodeRequest,
} from '../services/qrService.js';
import {
  deactivateTableRequest,
  listTablesRequest,
} from '../services/tableService.js';

const TABLE_STATUS_VARIANT = {
  AVAILABLE: 'success',
  OCCUPIED: 'danger',
  RESERVED: 'warning',
  MAINTENANCE: 'neutral',
};

/**
 * Dining Tables & QR Management page (`/app/tables`).
 */
export function TablesAndQrPage() {
  const { user } = useAuth();
  const isOwner = Boolean(user?.isOwner);
  const { currentBranch } = useBranch();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [includeInactive, setIncludeInactive] = useState(false);
  const [tableModalOpen, setTableModalOpen] = useState(false);
  const [editingTable, setEditingTable] = useState(null);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [previewQr, setPreviewQr] = useState(null);

  const branchId = currentBranch?.id;

  const {
    data: tables = [],
    isLoading: tablesLoading,
    isError: tablesError,
    error: tablesErrObj,
    refetch: refetchTables,
  } = useQuery({
    queryKey: ['tables', { branchId, includeInactive }],
    queryFn: () => listTablesRequest({ branchId, includeInactive }),
  });

  const {
    data: qrCodes = [],
    isLoading: qrLoading,
    isError: qrError,
    error: qrErrObj,
    refetch: refetchQr,
  } = useQuery({
    queryKey: ['qr-codes', { branchId }],
    queryFn: () => listQrCodesRequest({ branchId }),
  });

  const deactivateTableMutation = useMutation({
    mutationFn: (tableId) => deactivateTableRequest(tableId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['tables'] });
      showToast({ title: 'Table deactivated', variant: 'info' });
    },
    onError: (err) => {
      showToast({
        title: 'Action failed',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    },
  });

  const toggleQrMutation = useMutation({
    mutationFn: ({ qrId, isActive }) =>
      updateQrCodeRequest({ qrId, payload: { isActive } }),
    onSuccess: async (updated) => {
      await queryClient.invalidateQueries({ queryKey: ['qr-codes'] });
      showToast({
        title: updated.isActive ? 'QR activated' : 'QR deactivated',
        variant: 'info',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Update failed',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    },
  });

  const rotateMutation = useMutation({
    mutationFn: (qrId) => rotateQrTokenRequest(qrId),
    onSuccess: async (rotated) => {
      await queryClient.invalidateQueries({ queryKey: ['qr-codes'] });
      setPreviewQr(rotated);
      showToast({
        title: 'QR token rotated',
        description: 'Previous QR code is now invalid. Print or share the new QR.',
        variant: 'warning',
      });
    },
    onError: (err) => {
      showToast({
        title: 'Rotate failed',
        description: normalizeApiError(err).message,
        variant: 'error',
      });
    },
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
            Tables &amp; QR Ordering
          </h1>
          <p className="mt-1 text-sm text-text-secondary">
            Manage dining floor tables and contactless guest QR codes
            {currentBranch ? ` for ${currentBranch.name}` : ''}.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            onClick={() => {
              setEditingTable(null);
              setTableModalOpen(true);
            }}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add Table
          </Button>
          {isOwner && (
            <Button onClick={() => setQrModalOpen(true)}>
              <QrCode className="h-4 w-4" aria-hidden="true" />
              Generate QR
            </Button>
          )}
        </div>
      </div>

      {/* Floor Tables Section */}
      <section aria-label="Dining Tables" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">Dining Tables</h2>
          <label className="inline-flex items-center gap-2 text-sm text-text-secondary cursor-pointer">
            <input
              type="checkbox"
              checked={includeInactive}
              onChange={(e) => setIncludeInactive(e.target.checked)}
              className="h-4 w-4 rounded border-border text-brand"
            />
            <span>Show inactive tables</span>
          </label>
        </div>

        {tablesLoading ? (
          <SkeletonCard />
        ) : tablesError ? (
          <ErrorState
            title="Unable to load dining tables"
            message={tablesErrObj?.message}
            onRetry={() => refetchTables()}
          />
        ) : tables.length === 0 ? (
          <EmptyState
            icon={Armchair}
            title="No dining tables configured"
            description="Add tables to track seating status and generate table-specific QR ordering codes."
            action={
              <Button
                onClick={() => {
                  setEditingTable(null);
                  setTableModalOpen(true);
                }}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add First Table
              </Button>
            }
          />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {tables.map((table) => (
              <Card key={table.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <CardTitle>Table {table.tableNumber}</CardTitle>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        Capacity: {table.capacity} guests
                      </p>
                    </div>
                    <Badge variant={TABLE_STATUS_VARIANT[table.status] || 'neutral'}>
                      {table.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex items-center justify-between pt-3">
                  <Badge variant={table.isActive ? 'primary' : 'neutral'}>
                    {table.isActive ? 'Active' : 'Inactive'}
                  </Badge>
                  <div className="flex items-center gap-1.5">
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Edit table ${table.tableNumber}`}
                      onClick={() => {
                        setEditingTable(table);
                        setTableModalOpen(true);
                      }}
                    >
                      <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                      Edit
                    </Button>
                    {table.isActive && (
                      <Button
                        variant="ghost"
                        size="sm"
                        aria-label={`Deactivate table ${table.tableNumber}`}
                        onClick={() => deactivateTableMutation.mutate(table.id)}
                        className="text-danger hover:bg-danger-soft"
                      >
                        <PowerOff className="h-3.5 w-3.5" aria-hidden="true" />
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </section>

      {/* QR Codes Section */}
      <section aria-label="QR Codes" className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-text-primary">Guest Ordering QR Codes</h2>
          <Button variant="ghost" size="sm" onClick={() => refetchQr()}>
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            Refresh
          </Button>
        </div>

        {qrLoading ? (
          <SkeletonCard />
        ) : qrError ? (
          <ErrorState
            title="Unable to load QR codes"
            message={qrErrObj?.message}
            onRetry={() => refetchQr()}
          />
        ) : qrCodes.length === 0 ? (
          <EmptyState
            icon={QrCode}
            title="No QR codes generated yet"
            description="Generate Table or Counter QR codes so guests can scan and order directly."
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Label / Target</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {qrCodes.map((qr) => (
                <TableRow key={qr.id}>
                  <TableCell>
                    <div>
                      <span className="font-medium text-text-primary">
                        {qr.label || (qr.table ? `Table ${qr.table.tableNumber}` : 'Counter QR')}
                      </span>
                      {qr.table && (
                        <p className="text-xs text-text-secondary">
                          Table {qr.table.tableNumber}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge variant="neutral">{qr.type}</Badge>
                  </TableCell>
                  <TableCell>
                    <Badge variant={qr.isActive ? 'success' : 'danger'}>
                      {qr.isActive ? 'Active' : 'Inactive'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => setPreviewQr(qr)}>
                        <QrCode className="h-3.5 w-3.5" aria-hidden="true" />
                        Preview
                      </Button>
                      {isOwner && (
                        <>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() =>
                              toggleQrMutation.mutate({ qrId: qr.id, isActive: !qr.isActive })
                            }
                          >
                            {qr.isActive ? 'Disable' : 'Enable'}
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label={`Rotate QR ${qr.id}`}
                            onClick={() => rotateMutation.mutate(qr.id)}
                          >
                            <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                            Rotate
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </section>

      <TableFormModal
        table={editingTable}
        open={tableModalOpen}
        onClose={() => {
          setTableModalOpen(false);
          setEditingTable(null);
        }}
      />

      {isOwner && (
        <QrCodeModal
          tables={tables}
          open={qrModalOpen}
          onClose={() => setQrModalOpen(false)}
        />
      )}

      <QrPreviewModal
        qr={previewQr}
        open={Boolean(previewQr)}
        onClose={() => setPreviewQr(null)}
      />
    </div>
  );
}
