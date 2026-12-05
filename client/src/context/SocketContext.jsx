import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAuth } from '../hooks/useAuth.js';
import { useBranch } from '../hooks/useBranch.js';
import { useToast } from '../hooks/useToast.js';
import { createCafeFlowSocket } from '../services/socket/socketClient.js';
import { SocketContext } from './contexts.js';

/**
 * Real-time Socket.IO provider.
 * Connects using the in-memory JWT accessToken, joins the selected branch & kitchen
 * rooms, refreshes auth on token rotation, and invalidates order/KDS caches on events.
 */
export function SocketProvider({ children }) {
  const { accessToken, isAuthenticated } = useAuth();
  const { currentBranch } = useBranch();
  const { showToast } = useToast();
  const queryClient = useQueryClient();

  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef(null);

  useEffect(() => {
    if (!isAuthenticated || !accessToken) {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setIsConnected(false);
      return undefined;
    }

    const socket = createCafeFlowSocket(accessToken);
    socketRef.current = socket;

    const handleConnect = () => {
      setIsConnected(true);
      if (currentBranch?.id) {
        socket.emit('join:branch', currentBranch.id);
        socket.emit('join:kitchen', currentBranch.id);
      }
    };

    const handleDisconnect = () => {
      setIsConnected(false);
    };

    const handleOrderCreated = (payload) => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
      if (payload?.orderNumber) {
        showToast({
          title: `New Order ${payload.orderNumber}`,
          description: `${payload.source || 'Order'} received.`,
          variant: 'info',
        });
      }
    };

    const handleOrderStatusUpdated = () => {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['kitchen-orders'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard-summary'] });
    };

    socket.on('connect', handleConnect);
    socket.on('disconnect', handleDisconnect);
    socket.on('order:created', handleOrderCreated);
    socket.on('order:status_updated', handleOrderStatusUpdated);

    return () => {
      socket.off('connect', handleConnect);
      socket.off('disconnect', handleDisconnect);
      socket.off('order:created', handleOrderCreated);
      socket.off('order:status_updated', handleOrderStatusUpdated);
      socket.disconnect();
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
    };
  }, [isAuthenticated, accessToken, currentBranch?.id, queryClient, showToast]);

  const value = useMemo(
    () => ({
      isConnected,
      socket: socketRef.current,
    }),
    [isConnected]
  );

  return <SocketContext.Provider value={value}>{children}</SocketContext.Provider>;
}
