import jwt from 'jsonwebtoken';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../config/env.js';

const mockPrisma = {
  user: { findUnique: vi.fn() },
  branch: { findFirst: vi.fn() },
};

vi.mock('../config/prisma.js', () => ({
  prisma: mockPrisma,
}));

const { authenticateSocket, branchRoom, cafeRoom, kitchenRoom } = await import('./index.js');

describe('Socket.IO Authentication & Room Helpers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects connection when no token is provided', async () => {
    const socket = { handshake: { auth: {}, headers: {} }, data: {} };
    const next = vi.fn();

    await authenticateSocket(socket, next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
    expect(next.mock.calls[0][0].message).toContain('Authentication required');
  });

  it('rejects connection when tokenVersion is stale (revoked session)', async () => {
    const token = jwt.sign(
      {
        sub: '33333333-3333-4333-8333-333333333333',
        cafeId: '11111111-1111-4111-8111-111111111111',
        tokenVersion: 1,
      },
      env.JWT_ACCESS_SECRET
    );

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      cafeId: '11111111-1111-4111-8111-111111111111',
      branchId: '22222222-2222-4222-8222-222222222222',
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 2,
      cafe: { id: '11111111-1111-4111-8111-111111111111', isActive: true },
    });

    const socket = { handshake: { auth: { token }, headers: {} }, data: {} };
    const next = vi.fn();

    await authenticateSocket(socket, next);

    expect(next).toHaveBeenCalledWith(expect.any(Error));
    expect(next.mock.calls[0][0].message).toContain('Session revoked');
  });

  it('authenticates valid socket and attaches tenant auth context', async () => {
    const token = jwt.sign(
      {
        sub: '33333333-3333-4333-8333-333333333333',
        cafeId: '11111111-1111-4111-8111-111111111111',
        tokenVersion: 1,
      },
      env.JWT_ACCESS_SECRET
    );

    mockPrisma.user.findUnique.mockResolvedValueOnce({
      id: '33333333-3333-4333-8333-333333333333',
      cafeId: '11111111-1111-4111-8111-111111111111',
      branchId: '22222222-2222-4222-8222-222222222222',
      isOwner: true,
      isPrimaryOwner: true,
      isActive: true,
      tokenVersion: 1,
      cafe: { id: '11111111-1111-4111-8111-111111111111', isActive: true },
    });

    const socket = { handshake: { auth: { token }, headers: {} }, data: {} };
    const next = vi.fn();

    await authenticateSocket(socket, next);

    expect(next).toHaveBeenCalledWith();
    expect(socket.data.auth.cafeId).toBe('11111111-1111-4111-8111-111111111111');
    expect(cafeRoom('c1')).toBe('cafe:c1');
    expect(branchRoom('c1', 'b1')).toBe('branch:c1:b1');
    expect(kitchenRoom('c1', 'b1')).toBe('kitchen:c1:b1');
  });
});

