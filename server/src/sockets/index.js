import jwt from 'jsonwebtoken';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { prisma } from '../config/prisma.js';

let ioInstance = null;

export function cafeRoom(cafeId) {
  return `cafe:${cafeId}`;
}

export function branchRoom(cafeId, branchId) {
  return `branch:${cafeId}:${branchId}`;
}

export function kitchenRoom(cafeId, branchId) {
  return `kitchen:${cafeId}:${branchId}`;
}

/**
 * Authenticate a Socket.IO connection using the same Access JWT & tokenVersion rules as REST.
 */
export async function authenticateSocket(socket, next) {
  try {
    const authToken = socket.handshake.auth?.token;
    const headerToken = socket.handshake.headers?.authorization?.startsWith('Bearer ')
      ? socket.handshake.headers.authorization.slice(7).trim()
      : null;

    const token = authToken || headerToken;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    const payload = jwt.verify(token, env.JWT_ACCESS_SECRET);
    if (!payload || typeof payload !== 'object' || !payload.sub || !payload.cafeId) {
      return next(new Error('Invalid token payload'));
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.sub },
      select: {
        id: true,
        cafeId: true,
        branchId: true,
        isOwner: true,
        isPrimaryOwner: true,
        isActive: true,
        tokenVersion: true,
        cafe: { select: { id: true, isActive: true } },
      },
    });

    if (!user || !user.isActive || !user.cafe?.isActive) {
      return next(new Error('Account or cafe inactive'));
    }

    if (user.cafeId !== payload.cafeId || user.tokenVersion !== payload.tokenVersion) {
      return next(new Error('Session revoked'));
    }

    socket.data.auth = {
      userId: user.id,
      cafeId: user.cafeId,
      branchId: user.branchId,
      isOwner: user.isOwner,
      isPrimaryOwner: user.isPrimaryOwner,
    };

    return next();
  } catch {
    return next(new Error('Invalid or expired token'));
  }
}

async function authorizeBranchRoomJoin(socket, branchId) {
  const auth = socket.data.auth;
  if (!auth || !branchId) return false;

  if (auth.branchId && auth.branchId !== branchId && !auth.isOwner) {
    return false;
  }

  const branch = await prisma.branch.findFirst({
    where: { id: branchId, cafeId: auth.cafeId, isActive: true },
    select: { id: true },
  });

  return Boolean(branch);
}

/**
 * Initialize Socket.IO on the HTTP server.
 * @param {import('node:http').Server} httpServer
 */
export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.allowedOriginsList.includes(origin)) return callback(null, true);
        return callback(new Error('Origin not allowed by Socket.IO CORS'));
      },
      credentials: true,
    },
  });

  io.use(authenticateSocket);

  io.on('connection', (socket) => {
    const { cafeId, branchId, userId } = socket.data.auth;

    socket.join(cafeRoom(cafeId));
    if (branchId) {
      socket.join(branchRoom(cafeId, branchId));
      socket.join(kitchenRoom(cafeId, branchId));
    }

    socket.on('join:branch', async (targetBranchId, ack) => {
      const allowed = await authorizeBranchRoomJoin(socket, targetBranchId);
      if (!allowed) {
        if (typeof ack === 'function') ack({ success: false, message: 'Forbidden branch' });
        return;
      }
      socket.join(branchRoom(cafeId, targetBranchId));
      if (typeof ack === 'function') ack({ success: true, room: branchRoom(cafeId, targetBranchId) });
    });

    socket.on('join:kitchen', async (targetBranchId, ack) => {
      const allowed = await authorizeBranchRoomJoin(socket, targetBranchId);
      if (!allowed) {
        if (typeof ack === 'function') ack({ success: false, message: 'Forbidden kitchen' });
        return;
      }
      socket.join(kitchenRoom(cafeId, targetBranchId));
      if (typeof ack === 'function') ack({ success: true, room: kitchenRoom(cafeId, targetBranchId) });
    });

    socket.on('disconnect', () => {
      logger.info('Socket disconnected', { userId, cafeId });
    });
  });

  ioInstance = io;
  return io;
}

export function getIO() {
  return ioInstance;
}

/**
 * Broadcast newly created order to authorized branch & kitchen rooms.
 */
export function emitOrderCreated(order) {
  if (!ioInstance || !order) return;

  const payload = {
    orderId: order.id,
    orderNumber: order.orderNumber,
    branchId: order.branchId,
    tableId: order.tableId ?? null,
    source: order.source,
    type: order.type,
    status: order.status,
    paymentStatus: order.paymentStatus,
    totalAmount: order.totalAmount,
    items: order.items ?? [],
    createdAt: order.createdAt,
  };

  ioInstance
    .to(branchRoom(order.cafeId, order.branchId))
    .to(kitchenRoom(order.cafeId, order.branchId))
    .emit('order:created', payload);
}

/**
 * Broadcast order status transition to authorized branch & kitchen rooms.
 */
export function emitOrderStatusUpdated(order, fromStatus) {
  if (!ioInstance || !order) return;

  const payload = {
    orderId: order.id,
    orderNumber: order.orderNumber,
    branchId: order.branchId,
    tableId: order.tableId ?? null,
    fromStatus,
    status: order.status,
    updatedAt: order.updatedAt,
  };

  ioInstance
    .to(branchRoom(order.cafeId, order.branchId))
    .to(kitchenRoom(order.cafeId, order.branchId))
    .emit('order:status_updated', payload);
}

