import { asyncHandler } from '../../utils/asyncHandler.js';
import { sendSuccess } from '../../utils/apiResponse.js';
import * as authService from './auth.service.js';

function getRequestMeta(req) {
  return {
    userAgent: req.headers['user-agent'],
    ipAddress: req.ip,
  };
}

export const registerCafe = asyncHandler(async (req, res) => {
  const result = await authService.registerCafe(req.validated.body, getRequestMeta(req));

  res.cookie(
    authService.REFRESH_COOKIE_NAME,
    result.rawRefreshToken,
    authService.getRefreshCookieOptions()
  );

  return sendSuccess(
    res,
    {
      accessToken: result.accessToken,
      user: result.user,
      cafe: result.cafe,
      branch: result.branch,
    },
    'Cafe registered successfully.',
    201
  );
});

export const login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.validated.body, getRequestMeta(req));

  res.cookie(
    authService.REFRESH_COOKIE_NAME,
    result.rawRefreshToken,
    authService.getRefreshCookieOptions()
  );

  return sendSuccess(
    res,
    {
      accessToken: result.accessToken,
      user: result.user,
      cafe: result.cafe,
      branch: result.branch,
    },
    'Logged in successfully.'
  );
});

export const refresh = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[authService.REFRESH_COOKIE_NAME];
  const result = await authService.refreshSession(rawRefreshToken, getRequestMeta(req));

  res.cookie(
    authService.REFRESH_COOKIE_NAME,
    result.rawRefreshToken,
    authService.getRefreshCookieOptions()
  );

  return sendSuccess(
    res,
    {
      accessToken: result.accessToken,
      user: result.user,
      cafe: result.cafe,
      branch: result.branch,
    },
    'Session refreshed.'
  );
});

export const logout = asyncHandler(async (req, res) => {
  const rawRefreshToken = req.cookies?.[authService.REFRESH_COOKIE_NAME];
  await authService.logoutCurrentSession({
    rawRefreshToken,
    auth: req.auth,
  });

  res.clearCookie(authService.REFRESH_COOKIE_NAME, authService.getClearRefreshCookieOptions());

  return sendSuccess(res, {}, 'Logged out successfully.');
});

export const logoutAll = asyncHandler(async (req, res) => {
  await authService.logoutAllSessions(req.auth.userId);
  res.clearCookie(authService.REFRESH_COOKIE_NAME, authService.getClearRefreshCookieOptions());

  return sendSuccess(res, {}, 'All sessions have been revoked.');
});

export const me = asyncHandler(async (req, res) => {
  const data = await authService.getCurrentUser(req.auth.userId, req.auth.cafeId);
  return sendSuccess(res, data, 'Authenticated user profile.');
});
