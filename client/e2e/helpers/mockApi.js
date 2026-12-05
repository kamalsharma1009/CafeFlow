/**
 * Deterministic mock API router for Playwright E2E tests.
 * Simulates CafeFlow backend responses without requiring a live PostgreSQL instance.
 */
export async function setupMockCafeFlowApi(page, initialState = {}) {
  const state = {
    authenticated: initialState.authenticated ?? false,
    user: initialState.user ?? {
      id: '33333333-3333-4333-8333-333333333333',
      cafeId: '11111111-1111-4111-8111-111111111111',
      branchId: '22222222-2222-4222-8222-222222222222',
      fullName: 'Aarav Sharma',
      email: 'aarav@brewco.in',
      phone: null,
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
    },
    cafe: initialState.cafe ?? {
      id: '11111111-1111-4111-8111-111111111111',
      name: 'Brew & Co',
      slug: 'brew-co-e2e',
      businessCategory: 'CAFE',
      operatingStructure: 'MULTI_BRANCH',
      gstin: null,
      taxMode: 'NO_GST',
      currency: 'INR',
      timezone: 'Asia/Kolkata',
      isActive: true,
      createdAt: '2026-12-01T10:00:00.000Z',
      updatedAt: '2026-12-01T10:00:00.000Z',
      _count: { branches: 1, users: 1 },
    },
    branches: initialState.branches ?? [
      {
        id: '22222222-2222-4222-8222-222222222222',
        cafeId: '11111111-1111-4111-8111-111111111111',
        name: 'Main Branch',
        code: 'MAIN',
        phone: '9876543210',
        address: 'MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        pincode: '560001',
        isMain: true,
        isActive: true,
        createdAt: '2026-12-01T10:00:00.000Z',
        updatedAt: '2026-12-01T10:00:00.000Z',
      },
    ],
  };

  await page.route('**/api/v1/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^\/api\/v1/, '');
    const method = request.method();

    const json = (status, body) =>
      route.fulfill({
        status,
        contentType: 'application/json',
        body: JSON.stringify(body),
      });

    if (path === '/auth/refresh' && method === 'POST') {
      if (!state.authenticated) {
        return json(401, {
          success: false,
          message: 'Refresh token is missing.',
          errors: [],
        });
      }
      return json(200, {
        success: true,
        data: {
          accessToken: 'e2e-access-token',
          user: state.user,
          cafe: state.cafe,
          branch: state.branches[0],
        },
        message: 'Session refreshed.',
      });
    }

    if (path === '/auth/login' && method === 'POST') {
      const body = request.postDataJSON();
      if (body.email !== 'aarav@brewco.in' || body.password !== 'Password@123') {
        return json(401, {
          success: false,
          message: 'Invalid email or password.',
          errors: [],
        });
      }
      state.authenticated = true;
      return json(200, {
        success: true,
        data: {
          accessToken: 'e2e-access-token',
          user: state.user,
          cafe: state.cafe,
          branch: state.branches[0],
        },
        message: 'Logged in successfully.',
      });
    }

    if (path === '/auth/register-cafe' && method === 'POST') {
      const body = request.postDataJSON();
      state.authenticated = true;
      state.cafe = {
        ...state.cafe,
        name: body.cafeName,
        businessCategory: body.businessCategory,
        operatingStructure: body.operatingStructure,
        taxMode: body.taxMode,
        gstin: body.gstin || null,
      };
      state.branches[0] = {
        ...state.branches[0],
        name: body.mainBranchName,
        city: body.city || null,
      };
      state.user = {
        ...state.user,
        fullName: body.ownerName,
        email: body.email,
      };

      return json(201, {
        success: true,
        data: {
          accessToken: 'e2e-reg-token',
          user: state.user,
          cafe: state.cafe,
          branch: state.branches[0],
        },
        message: 'Cafe registered successfully.',
      });
    }

    if (path === '/auth/logout' && method === 'POST') {
      state.authenticated = false;
      return json(200, { success: true, data: {}, message: 'Logged out.' });
    }

    if (path === '/cafes/current' && method === 'GET') {
      return json(200, {
        success: true,
        data: {
          cafe: {
            ...state.cafe,
            _count: { branches: state.branches.length, users: 1 },
          },
        },
        message: 'Cafe profile retrieved.',
      });
    }

    if (path === '/cafes/current' && method === 'PATCH') {
      const body = request.postDataJSON();
      state.cafe = {
        ...state.cafe,
        ...body,
        updatedAt: new Date().toISOString(),
      };
      return json(200, {
        success: true,
        data: { cafe: state.cafe },
        message: 'Cafe profile updated.',
      });
    }

    if (path === '/branches' && method === 'GET') {
      return json(200, {
        success: true,
        data: { branches: state.branches },
        message: 'Branches retrieved.',
      });
    }

    if (path === '/suppliers' && method === 'GET') {
      return json(200, {
        success: true,
        data: { suppliers: [] },
        message: 'Suppliers retrieved.',
      });
    }

    if (path === '/purchases' && method === 'GET') {
      return json(200, {
        success: true,
        data: { purchaseOrders: [] },
        message: 'Purchase orders retrieved.',
      });
    }

    if (path === '/inventory/ingredients' && method === 'GET') {
      return json(200, {
        success: true,
        data: { ingredients: [] },
        message: 'Ingredients retrieved.',
      });
    }

    if (path === '/branches' && method === 'POST') {
      const body = request.postDataJSON();
      const newBranch = {
        id: `bbbbbbbb-bbbb-4bbb-8bbb-00000000000${state.branches.length + 1}`,
        cafeId: state.cafe.id,
        name: body.name,
        code: body.code,
        phone: body.phone || null,
        address: body.address || null,
        city: body.city || null,
        state: body.state || null,
        pincode: body.pincode || null,
        isMain: false,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      state.branches.push(newBranch);
      return json(201, {
        success: true,
        data: { branch: newBranch },
        message: 'Branch created.',
      });
    }

    if (path.startsWith('/branches/') && method === 'GET') {
      const branchId = path.replace('/branches/', '');
      const branch = state.branches.find((b) => b.id === branchId);
      if (!branch) {
        return json(404, { success: false, message: 'Branch not found.', errors: [] });
      }
      return json(200, { success: true, data: { branch }, message: 'Branch retrieved.' });
    }

    if (path.startsWith('/branches/') && method === 'PATCH') {
      const branchId = path.replace('/branches/', '');
      const idx = state.branches.findIndex((b) => b.id === branchId);
      if (idx === -1) {
        return json(404, { success: false, message: 'Branch not found.', errors: [] });
      }
      const body = request.postDataJSON();
      state.branches[idx] = {
        ...state.branches[idx],
        ...body,
        updatedAt: new Date().toISOString(),
      };
      return json(200, {
        success: true,
        data: { branch: state.branches[idx] },
        message: 'Branch updated.',
      });
    }

    return json(404, { success: false, message: `Unhandled mock route: ${method} ${path}` });
  });

  return state;
}
