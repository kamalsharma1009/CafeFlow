// Set safe test environment defaults before any module imports env.js
process.env.NODE_ENV = 'test';
process.env.PORT = '5001';
process.env.DATABASE_URL =
  process.env.DATABASE_URL || 'postgresql://test:test@localhost:5432/cafeflow_test';
process.env.DIRECT_URL =
  process.env.DIRECT_URL || 'postgresql://test:test@localhost:5432/cafeflow_test';
process.env.JWT_ACCESS_SECRET =
  process.env.JWT_ACCESS_SECRET || 'test-only-super-secret-jwt-key-at-least-32-chars';
process.env.JWT_ACCESS_EXPIRES_IN = '15m';
process.env.REFRESH_TOKEN_TTL_DAYS = '7';
process.env.ALLOWED_ORIGINS = 'http://localhost:3000,http://localhost:5173';
process.env.COOKIE_SAME_SITE = 'lax';
process.env.COOKIE_SECURE = 'false';
