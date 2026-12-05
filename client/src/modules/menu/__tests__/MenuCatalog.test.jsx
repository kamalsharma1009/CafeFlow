import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastContainer } from '../../../components/ui/index.js';
import { AuthProvider } from '../../../context/AuthContext.jsx';
import { ThemeProvider } from '../../../context/ThemeContext.jsx';
import { ToastProvider } from '../../../context/ToastContext.jsx';
import * as categoryService from '../services/categoryService.js';
import * as productService from '../services/productService.js';
import { CategoriesPage } from '../pages/CategoriesPage.jsx';
import { ProductsPage } from '../pages/ProductsPage.jsx';

vi.mock('../services/categoryService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listCategoriesRequest: vi.fn(),
    createCategoryRequest: vi.fn(),
    updateCategoryRequest: vi.fn(),
    deleteCategoryRequest: vi.fn(),
  };
});

vi.mock('../services/productService.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    listProductsRequest: vi.fn(),
    createProductRequest: vi.fn(),
    updateProductRequest: vi.fn(),
    deactivateProductRequest: vi.fn(),
    addVariantRequest: vi.fn(),
    updateVariantRequest: vi.fn(),
    deleteVariantRequest: vi.fn(),
    listAddonsRequest: vi.fn(),
    createAddonRequest: vi.fn(),
    updateAddonRequest: vi.fn(),
    deactivateAddonRequest: vi.fn(),
  };
});

const ownerAuth = {
  accessToken: 'owner-token',
  isInitializing: false,
  user: { id: 'u1', fullName: 'Aarav', email: 'aarav@brew.in', isOwner: true },
  cafe: { id: 'c1', name: 'Brew & Co' },
  branch: { id: 'b1', name: 'Main Branch' },
};

const sampleCategories = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    name: 'Hot Coffees',
    description: 'Espresso classics',
    sortOrder: 1,
    isActive: true,
    _count: { products: 2 },
  },
];

const sampleProducts = [
  {
    id: '22222222-2222-4222-8222-222222222222',
    categoryId: sampleCategories[0].id,
    category: { id: sampleCategories[0].id, name: 'Hot Coffees' },
    name: 'Cappuccino',
    sku: 'COF-CAP',
    foodType: 'VEG',
    basePrice: '160.00',
    taxRate: '5.00',
    isAvailable: true,
    isActive: true,
    variants: [
      { id: 'v1', name: 'Regular', price: '160.00', isDefault: true, isAvailable: true },
    ],
  },
];

function renderMenuRoute(initialEntries = ['/app/categories']) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider initialAuth={ownerAuth}>
            <MemoryRouter initialEntries={initialEntries}>
              <Routes>
                <Route path="/app/categories" element={<CategoriesPage />} />
                <Route path="/app/menu" element={<ProductsPage />} />
              </Routes>
            </MemoryRouter>
            <ToastContainer />
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

describe('Menu & Catalog (Categories, Products, Variants, Add-ons)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists categories, creates a new category, and shows error toast when delete returns 409', async () => {
    const user = userEvent.setup();
    categoryService.listCategoriesRequest.mockResolvedValue(sampleCategories);
    categoryService.createCategoryRequest.mockResolvedValueOnce({
      id: '11111111-1111-4111-8111-111111111112',
      name: 'Bakery',
      sortOrder: 2,
      isActive: true,
    });
    categoryService.deleteCategoryRequest.mockRejectedValueOnce({
      __isNormalizedApiError: true,
      status: 409,
      message: 'Cannot delete category with existing products.',
    });

    renderMenuRoute(['/app/categories']);

    expect(await screen.findByText('Hot Coffees')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add category/i }));
    await user.type(screen.getByLabelText(/category name/i), 'Bakery');
    await user.click(screen.getByRole('button', { name: /create category/i }));

    await waitFor(() => {
      expect(categoryService.createCategoryRequest).toHaveBeenCalledWith({
        name: 'Bakery',
        sortOrder: 0,
        isActive: true,
      });
    });

    await user.click(screen.getByRole('button', { name: /delete hot coffees/i }));
    expect(await screen.findByText('Cannot delete category with existing products.')).toBeInTheDocument();
  });

  it('lists products, creates a product with inline variant, and manages add-ons', async () => {
    const user = userEvent.setup();
    categoryService.listCategoriesRequest.mockResolvedValue(sampleCategories);
    productService.listProductsRequest.mockResolvedValue({
      items: sampleProducts,
      pagination: { page: 1, limit: 20, total: 1, totalPages: 1 },
    });
    productService.createProductRequest.mockResolvedValueOnce({
      id: '22222222-2222-4222-8222-222222222223',
      name: 'Iced Latte',
    });
    productService.listAddonsRequest.mockResolvedValue([
      {
        id: 'a1',
        productId: null,
        name: 'Extra Espresso Shot',
        price: '45.00',
        foodType: 'VEG',
        isAvailable: true,
        isActive: true,
      },
    ]);
    productService.createAddonRequest.mockResolvedValueOnce({
      id: 'a2',
      name: 'Oat Milk',
    });

    renderMenuRoute(['/app/menu']);

    expect(await screen.findByText('Cappuccino')).toBeInTheDocument();
    expect(screen.getByText('₹160.00')).toBeInTheDocument();

    // Create product with inline variant
    await user.click(screen.getByRole('button', { name: /add product/i }));
    await user.type(screen.getByLabelText(/product name/i), 'Iced Latte');
    await user.type(screen.getByLabelText(/base price/i), '190');
    await user.click(screen.getByRole('button', { name: /add variant/i }));
    await user.type(screen.getByLabelText(/variant name/i), 'Tall');
    await user.type(screen.getByLabelText(/^price \(₹\)/i), '190');
    await user.click(screen.getByRole('button', { name: /create product/i }));

    await waitFor(() => {
      expect(productService.createProductRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          categoryId: sampleCategories[0].id,
          name: 'Iced Latte',
          basePrice: 190,
          variants: [
            expect.objectContaining({
              name: 'Tall',
              price: 190,
              isDefault: true,
            }),
          ],
        })
      );
    });

    // Switch to Add-ons tab and create cafe-wide add-on
    await user.click(screen.getByRole('tab', { name: /add-ons/i }));
    expect(await screen.findByText('Extra Espresso Shot')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /add add-on/i }));
    await user.type(screen.getByLabelText(/add-on name/i), 'Oat Milk');
    await user.type(screen.getByLabelText(/price \(₹\)/i), '60');
    await user.click(screen.getByRole('button', { name: /create add-on/i }));

    await waitFor(() => {
      expect(productService.createAddonRequest).toHaveBeenCalledWith(
        expect.objectContaining({
          productId: null,
          name: 'Oat Milk',
          price: 60,
        })
      );
    });
  });
});
