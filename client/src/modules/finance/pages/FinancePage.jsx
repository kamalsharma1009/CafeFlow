import { useQuery } from '@tanstack/react-query';
import { CreditCard, Plus, RefreshCw } from 'lucide-react';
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
import { EXPENSE_CATEGORIES, getEnumLabel } from '../../../constants/enums.js';
import { useBranch } from '../../../hooks/useBranch.js';
import { formatCurrency } from '../../../utils/formatters.js';
import { ExpenseFormModal } from '../components/ExpenseFormModal.jsx';
import { listExpensesRequest } from '../services/financeService.js';

/**
 * Expenses & Finance Management Page (`/app/finance`).
 */
export function FinancePage() {
  const { currentBranch } = useBranch();
  const branchId = currentBranch?.id;

  const today = new Date().toISOString().slice(0, 10);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

  const [category, setCategory] = useState('');
  const [from, setFrom] = useState(thirtyDaysAgo);
  const [to, setTo] = useState(today);
  const [modalOpen, setModalOpen] = useState(false);

  const { data, isLoading, isFetching, isError, error, refetch } = useQuery({
    queryKey: ['expenses', { branchId, category, from, to }],
    queryFn: () => listExpensesRequest({ branchId, category, from, to }),
  });

  const expenses = data?.expenses || [];
  const totalAmount = data?.totalAmount || '0.00';

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-semibold tracking-tight text-text-primary">
              Finance &amp; Expenses
            </h1>
            {isFetching && !isLoading && (
              <span className="inline-flex items-center gap-1 text-xs text-text-muted">
                <RefreshCw className="h-3 w-3 animate-spin" aria-hidden="true" />
                Refreshing
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-text-secondary">
            Record branch expenses and track operational outflows by category.
          </p>
        </div>

        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add Expense
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 sm:items-end">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-xs uppercase text-text-secondary">Total Expenses</CardTitle>
          </CardHeader>
          <CardContent className="pt-1 text-2xl font-semibold text-brand">
            {formatCurrency(totalAmount)}
          </CardContent>
        </Card>

        <Select
          label="Category"
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          options={[{ value: '', label: 'All Categories' }, ...EXPENSE_CATEGORIES]}
        />

        <Input label="From" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
        <Input label="To" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      </div>

      {isLoading ? (
        <SkeletonTable rows={4} />
      ) : isError ? (
        <ErrorState
          title="Unable to load expenses"
          message={error?.message}
          onRetry={() => refetch()}
        />
      ) : expenses.length === 0 ? (
        <EmptyState
          icon={CreditCard}
          title="No expenses recorded in range"
          description="Log operational expenses like rent, utilities, or supplier bills."
          action={
            <Button onClick={() => setModalOpen(true)}>
              <Plus className="h-4 w-4" aria-hidden="true" />
              Record First Expense
            </Button>
          }
        />
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Title</TableHead>
              <TableHead>Category</TableHead>
              <TableHead>Method</TableHead>
              <TableHead className="text-right">Amount</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {expenses.map((exp) => (
              <TableRow key={exp.id}>
                <TableCell className="text-xs text-text-secondary">
                  {String(exp.expenseDate).slice(0, 10)}
                </TableCell>
                <TableCell>
                  <div>
                    <span className="font-medium text-text-primary">{exp.title}</span>
                    {exp.notes && <p className="text-xs text-text-muted">{exp.notes}</p>}
                  </div>
                </TableCell>
                <TableCell>
                  <Badge variant="neutral">{getEnumLabel(EXPENSE_CATEGORIES, exp.category)}</Badge>
                </TableCell>
                <TableCell className="text-xs text-text-secondary">{exp.paymentMethod}</TableCell>
                <TableCell className="text-right font-semibold">
                  {formatCurrency(exp.amount)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      <ExpenseFormModal open={modalOpen} onClose={() => setModalOpen(false)} />
    </div>
  );
}
