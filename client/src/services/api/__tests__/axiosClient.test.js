import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { axiosClient } from '../axiosClient.js';
import {
  getAccessToken,
  resetTokenManager,
  setAccessToken,
  setAuthCallbacks,
} from '../../../utils/tokenManager.js';

function createAxiosHttpError(config, status, data) {
  const err = new Error(`Request failed with status ${status}`);
  err.config = config;
  err.response = {
    status,
    data,
    headers: {},
    config,
  };
  return err;
}

function createNetworkError(config, code = 'ERR_NETWORK') {
  const err = new Error('Network Error');
  err.config = config;
  err.code = code;
  return err;
}

describe('axiosClient & Single-Flight Refresh Interceptor', () => {
  const originalAdapter = axiosClient.defaults.adapter;

  beforeEach(() => {
    resetTokenManager();
  });

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
    vi.restoreAllMocks();
  });

  it('attaches Bearer accessToken from in-memory tokenManager on protected requests', async () => {
    setAccessToken('token-abc');
    const adapterSpy = vi.fn(async (config) => ({
      data: { success: true, data: { ok: true } },
      status: 200,
      statusText: 'OK',
      headers: {},
      config,
    }));
    axiosClient.defaults.adapter = adapterSpy;

    const res = await axiosClient.get('/cafes/current');
    expect(res.status).toBe(200);
    expect(adapterSpy).toHaveBeenCalledTimes(1);
    expect(adapterSpy.mock.calls[0][0].headers.Authorization).toBe('Bearer token-abc');
  });

  it('refreshes once on 401 and retries the original request with the new token', async () => {
    setAccessToken('expired-token');
    const onSessionUpdated = vi.fn();
    setAuthCallbacks({ onSessionUpdated });

    let protectedCalls = 0;
    let refreshCalls = 0;

    axiosClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1;
        return {
          data: {
            success: true,
            data: {
              accessToken: 'fresh-token',
              user: { id: 'u1' },
              cafe: { id: 'c1' },
              branch: { id: 'b1' },
            },
          },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      }

      protectedCalls += 1;
      if (config.headers.Authorization === 'Bearer expired-token') {
        throw createAxiosHttpError(config, 401, {
          success: false,
          message: 'Invalid or expired access token.',
        });
      }

      return {
        data: { success: true, data: { cafe: { id: 'c1' } } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const res = await axiosClient.get('/cafes/current');
    expect(res.data.data.cafe.id).toBe('c1');
    expect(refreshCalls).toBe(1);
    expect(protectedCalls).toBe(2);
    expect(getAccessToken()).toBe('fresh-token');
    expect(onSessionUpdated).toHaveBeenCalledTimes(1);
  });

  it('coalesces simultaneous 401 responses into a single POST /auth/refresh call', async () => {
    setAccessToken('expired-token');

    let refreshCalls = 0;
    axiosClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1;
        await new Promise((resolve) => setTimeout(resolve, 25));
        return {
          data: {
            success: true,
            data: {
              accessToken: 'shared-fresh-token',
              user: { id: 'u1' },
              cafe: { id: 'c1' },
              branch: null,
            },
          },
          status: 200,
          statusText: 'OK',
          headers: {},
          config,
        };
      }

      if (config.headers.Authorization === 'Bearer expired-token') {
        throw createAxiosHttpError(config, 401, {
          success: false,
          message: 'Expired',
        });
      }

      return {
        data: { success: true, data: { url: config.url } },
        status: 200,
        statusText: 'OK',
        headers: {},
        config,
      };
    };

    const [r1, r2, r3] = await Promise.all([
      axiosClient.get('/cafes/current'),
      axiosClient.get('/branches'),
      axiosClient.get('/auth/me'),
    ]);

    expect(refreshCalls).toBe(1);
    expect(r1.data.data.url).toBe('/cafes/current');
    expect(r2.data.data.url).toBe('/branches');
    expect(r3.data.data.url).toBe('/auth/me');
  });

  it('clears token and notifies expiry once without retry loop when refresh returns 401', async () => {
    setAccessToken('expired-token');
    const onSessionExpired = vi.fn();
    setAuthCallbacks({ onSessionExpired });

    let refreshCalls = 0;
    axiosClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        refreshCalls += 1;
        throw createAxiosHttpError(config, 401, {
          success: false,
          message: 'Refresh token expired.',
        });
      }

      throw createAxiosHttpError(config, 401, {
        success: false,
        message: 'Access token expired.',
      });
    };

    await expect(
      Promise.all([axiosClient.get('/cafes/current'), axiosClient.get('/branches')])
    ).rejects.toMatchObject({ status: 401, isUnauthorized: true });

    expect(refreshCalls).toBe(1);
    expect(getAccessToken()).toBeNull();
    expect(onSessionExpired).toHaveBeenCalledTimes(1);
  });

  it('does not retry /auth/refresh itself when called directly and returning 401', async () => {
    let refreshCalls = 0;
    axiosClient.defaults.adapter = async (config) => {
      refreshCalls += 1;
      throw createAxiosHttpError(config, 401, {
        success: false,
        message: 'Refresh token missing.',
      });
    };

    await expect(
      axiosClient.post('/auth/refresh', {}, { skipAuth: true, skipAuthRefresh: true })
    ).rejects.toMatchObject({ status: 401 });

    expect(refreshCalls).toBe(1);
  });

  it('treats network failure during refresh as a network error rather than expired session', async () => {
    setAccessToken('valid-or-stale-token');
    const onSessionExpired = vi.fn();
    setAuthCallbacks({ onSessionExpired });

    axiosClient.defaults.adapter = async (config) => {
      if (config.url?.includes('/auth/refresh')) {
        throw createNetworkError(config);
      }
      throw createAxiosHttpError(config, 401, { success: false, message: 'Expired' });
    };

    await expect(axiosClient.get('/cafes/current')).rejects.toMatchObject({
      isNetworkError: true,
      status: null,
    });

    expect(onSessionExpired).not.toHaveBeenCalled();
    expect(getAccessToken()).toBe('valid-or-stale-token');
  });
});
