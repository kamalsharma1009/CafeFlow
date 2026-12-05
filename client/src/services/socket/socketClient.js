import { io } from 'socket.io-client';

function getSocketOrigin() {
  const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';
  return apiBase.replace(/\/api\/v1\/?$/, '');
}

/**
 * Create a Socket.IO client configured for CafeFlow JWT + credentialed handshake.
 * @param {string} accessToken
 */
export function createCafeFlowSocket(accessToken) {
  return io(getSocketOrigin(), {
    auth: { token: accessToken },
    withCredentials: true,
    transports: ['websocket', 'polling'],
  });
}
