import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { authenticate, extractBearerToken } from '../../middleware/authenticate.js';
import { verifyAllowedOrigin } from '../../middleware/originGuard.js';
import { authRateLimiter } from '../../middleware/rateLimiter.js';
import { tenantContext } from '../../middleware/tenantContext.js';
import { validate } from '../../middleware/validate.js';
import * as authController from './auth.controller.js';
import { loginSchema, registerCafeSchema } from './auth.validation.js';

const router = Router();

/**
 * Optional Bearer attachment for /logout so either refresh cookie or Bearer `sid` can identify the session.
 */
function optionalBearerAuth(req, _res, next) {
  const token = extractBearerToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
    if (payload && typeof payload === 'object' && payload.sub && payload.sid) {
      req.auth = { userId: payload.sub, sid: payload.sid };
    }
  } catch {
    // Ignore invalid/expired Bearer token on logout; cookie fallback still works.
  }
  return next();
}

router.post(
  '/register-cafe',
  authRateLimiter,
  validate(registerCafeSchema),
  authController.registerCafe
);

router.post('/login', authRateLimiter, validate(loginSchema), authController.login);

router.post('/refresh', authRateLimiter, verifyAllowedOrigin, authController.refresh);

router.post('/logout', verifyAllowedOrigin, optionalBearerAuth, authController.logout);

router.post('/logout-all', authenticate, tenantContext, authController.logoutAll);

router.get('/me', authenticate, tenantContext, authController.me);

export default router;
