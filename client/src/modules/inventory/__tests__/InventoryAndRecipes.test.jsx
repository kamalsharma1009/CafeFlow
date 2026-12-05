import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { BranchProvider } from '../../../context/BranchContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as productService from '../../menu/services/productService.js';
import * as recipeService from '../../recipes/services/recipeService.js';
import { RecipesPage } from '../../recipes/pages/RecipesPage.jsx';
import * as inventoryService from '../services/inventoryService.js';
import { InventoryPage } from '../pages/InventoryPage.jsx';

vi.mock('../../branches/services/branchService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listBranchesRequest: vi.fn().mockResolvedValue([]) };
});

vi.mock('../../menu/services/productService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return { ...actual, listProductsRequest: vi.fn() };
});

vi.mock('../services/inventoryService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listIngredientsRequest: vi.fn(),
    createIngredientRequest: vi.fn(),
    createStockAdjustmentRequest: vi.fn(),
    recordWastageRequest: vi.fn(),
    listStockMovementsRequest: vi.fn(),
  };
});

vi.mock('../../recipes/services/recipeService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listRecipesRequest: vi.fn(),
    createRecipeRequest: vi.fn(),
    updateRecipeRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch', code: 'MAIN' },
};

function renderInvOrRecipes(initialEntries) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={ownerAuth}>
            <BranchProvider>
              <MemoryRouter initialEntries={initialEntries}>
                <Routes>
                  <Route path="/app/inventory" element={<InventoryPage />} />
                  <Route path="/app/recipes" element={<RecipesPage />} />
                </Routes>
              </MemoryRouter>
              <ToastContainer />
            </BranchProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

const ING_ID = '11111111-1111-4111-8111-111111111111';
const PROD_ID = '22222222-2222-4222-8222-222222222222';

describe('Inventory & Recipes', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('displays ingredients with low-stock badges, creates ingredient, adjusts stock, and views movements', async () => {
    const user = userEvent.setup();
    inventoryService.listIngredientsRequest.mockResolvedValue([
      {
        id: ING_ID,
        name: 'Arabica Beans',
        sku: 'ING-01',
        unit: 'GRAM',
        onHandQty: '250.000',
        reservedQty: '50.000',
        availableQty: '200.000',
        reorderLevel: '300.000',
        isLowStock: true,
      },
    ]);
    inventoryService.createIngredientRequest.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111112',
      name: 'Whole Milk',
    });
    inventoryService.createStockAdjustmentRequest.mockResolvedValueOnce({ ok: true });
    inventoryService.listStockMovementsRequest.mockResolvedValueOnce({
      items: [
        {
          id: 'm1',
          type: 'ADJUSTMENT_IN',
          quantityDelta: '500.000',
          balanceAfter: '750.000',
          notes: 'Morning delivery',
          createdAt: '2026-12-05T09:00:00.000Z',
          ingredient: { name: 'Arabica Beans', unit: 'GRAM' },
        },
      ],
      pagination: { page: 1, totalPages: 1 },
    });

    renderInvOrRecipes(['/app/inventory']);

    expect(await screen.findByText('Arabica Beans')).toBeInTheDocument();
    expect(screen.getByText('Low Stock')).toBeInTheDocument();
    expect(screen.getByText('200.000')).toBeInTheDocument();

    // Create ingredient
    await user.click(screen.getByRole('button', { name: /add ingredient/i }));
    await user.type(screen.getByLabelText(/ingredient name/i), 'Whole Milk');
    await user.click(screen.getByRole('button', { name: /create ingredient/i }));
    await waitFor(() => {
      expect(inventoryService.createIngredientRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          branchId: 'b1',
          name: 'Whole Milk',
          unit: 'GRAM',
        })
      );
    });

    // Adjust stock
    await user.click(screen.getByRole('button', { name: /^adjust$/i }));
    await user.type(screen.getByLabelText(/^quantity/i), '500');
    await user.type(screen.getByLabelText(/reason/i), 'Morning delivery');
    await user.click(screen.getByRole('button', { name: /submit adjustment/i }));
    await waitFor(() => {
      expect(inventoryService.createStockAdjustmentRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          ingredientId: ING_ID,
          adjustmentType: 'INCREASE',
          quantity: 500,
          reason: 'Morning delivery',
        })
      );
    });

    // Movements ledger tab
    await user.click(screen.getByRole('tab', { name: /movements ledger/i }));
    expect(await screen.findByText('Morning delivery')).toBeInTheDocument();
    expect(screen.getByText('ADJUSTMENT_IN')).toBeInTheDocument();
  });

  it('lists and creates product recipes', async () => {
    const user = userEvent.setup();
    productService.listProductsRequest.mockResolvedValue({
      items: [{ id: PROD_ID, name: 'Espresso', variants: [] }],
      pagination: { page: 1, totalPages: 1 },
    });
    inventoryService.listIngredientsRequest.mockResolvedValue([
      { id: ING_ID, name: 'Arabica Beans', unit: 'GRAM' },
    ]);
    recipeService.listRecipesRequest.mockResolvedValue([
      {
        id: 'r1',
        productId: PROD_ID,
        variantId: null,
        notes: 'Single shot',
        isActive: true,
        product: { id: PROD_ID, name: 'Espresso' },
        variant: null,
        items: [{ id: 'ri1', ingredientId: ING_ID, quantity: '18.000', ingredient: { name: 'Arabica Beans', unit: 'GRAM' } }],
      },
    ]);
    recipeService.createRecipeRequest.mockResolvedValueOnce({ id: 'r2' });

    renderInvOrRecipes(['/app/recipes']);

    expect(await screen.findByText(/18\.000 GRAM/)).toBeInTheDocument();
    expect(within(screen.getByRole('table')).getByText('Espresso')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /create recipe/i }));
    const dialog = screen.getByRole('dialog');
    await user.type(within(dialog).getByLabelText(/^quantity/i), '20');
    await user.click(within(dialog).getByRole('button', { name: /^create recipe$/i }));

    await waitFor(() => {
      expect(recipeService.createRecipeRequest).toHaveBeenCalledWith({
        productId: PROD_ID,
        isActive: true,
        items: [{ ingredientId: ING_ID, quantity: 20 }],
      });
    });
  });
});
