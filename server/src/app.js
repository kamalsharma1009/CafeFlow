import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import authRoutes from './modules/auth/auth.routes.js';
import branchesRoutes from './modules/branches/branches.routes.js';
import cafesRoutes from './modules/cafes/cafes.routes.js';
import categoriesRoutes from './modules/categories/categories.routes.js';
import customersRoutes from './modules/customers/customers.routes.js';
import dashboardRoutes from './modules/dashboard/dashboard.routes.js';
import financeRoutes from './modules/finance/finance.routes.js';
import inventoryRoutes from './modules/inventory/inventory.routes.js';
import invoicesRoutes from './modules/invoices/invoices.routes.js';
import kitchenRoutes from './modules/kitchen/kitchen.routes.js';
import ordersRoutes from './modules/orders/orders.routes.js';
import paymentsRoutes from './modules/payments/payments.routes.js';
import permissionsRoutes from './modules/permissions/permissions.routes.js';
import { addonsRouter, menuRouter, productsRouter } from './modules/products/products.routes.js';
import purchasesRoutes from './modules/purchases/purchases.routes.js';
import { publicQrRouter, qrRouter } from './modules/qr/qr.routes.js';
import recipesRoutes from './modules/recipes/recipes.routes.js';
import reportsRoutes from './modules/reports/reports.routes.js';
import subscriptionsRoutes from './modules/subscriptions/subscriptions.routes.js';
import suppliersRoutes from './modules/suppliers/suppliers.routes.js';
import tablesRoutes from './modules/tables/tables.routes.js';
import usersRoutes from './modules/users/users.routes.js';
import { sendError, sendSuccess } from './utils/apiResponse.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(
    cors({
      origin(origin, callback) {
        // Allow non-browser clients (curl, Postman, Supertest) with no Origin header
        if (!origin) return callback(null, true);
        if (env.allowedOriginsList.includes(origin)) return callback(null, true);
        return callback(new Error(`Origin ${origin} not allowed by CORS`));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(
    express.json({
      limit: '1mb',
      verify: (req, _res, buf) => {
        req.rawBody = buf;
      },
    })
  );
  app.use(cookieParser());
  app.use('/api/v1', apiRateLimiter);

  app.get('/api/v1/health', async (_req, res) => {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return sendSuccess(
        res,
        {
          status: 'ok',
          database: 'connected',
          environment: env.NODE_ENV,
          timestamp: new Date().toISOString(),
        },
        'CafeFlow API is healthy.'
      );
    } catch {
      return sendError(res, 'Database connection failed.', 503);
    }
  });

  app.use('/api/v1/auth', authRoutes);
  app.use('/api/v1/cafes', cafesRoutes);
  app.use('/api/v1/branches', branchesRoutes);
  app.use('/api/v1/categories', categoriesRoutes);
  app.use('/api/v1/products', productsRouter);
  app.use('/api/v1/addons', addonsRouter);
  app.use('/api/v1/menu', menuRouter);
  app.use('/api/v1/orders', ordersRoutes);
  app.use('/api/v1/payments', paymentsRoutes);
  app.use('/api/v1/tables', tablesRoutes);
  app.use('/api/v1/qr', qrRouter);
  app.use('/api/v1/public/qr', publicQrRouter);
  app.use('/api/v1/kitchen', kitchenRoutes);
  app.use('/api/v1/recipes', recipesRoutes);
  app.use('/api/v1/inventory', inventoryRoutes);
  app.use('/api/v1/customers', customersRoutes);
  app.use('/api/v1/invoices', invoicesRoutes);
  app.use('/api/v1/dashboard', dashboardRoutes);
  app.use('/api/v1/reports', reportsRoutes);
  app.use('/api/v1/suppliers', suppliersRoutes);
  app.use('/api/v1/purchases', purchasesRoutes);
  app.use('/api/v1/finance', financeRoutes);
  app.use('/api/v1/permissions', permissionsRoutes);
  app.use('/api/v1/users', usersRoutes);
  app.use('/api/v1/subscriptions', subscriptionsRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
