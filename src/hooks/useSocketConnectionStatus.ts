import { useEffect, useState } from 'react';
import { socketService } from '../services/socketService';

export type SocketConnectionStatus = 'connecting' | 'connected' | 'disconnected';

export const useSocketConnectionStatus = (): SocketConnectionStatus => {
  const [status, setStatus] = useState<SocketConnectionStatus>(() => {
    const currentSocket = socketService.getSocket();
    return currentSocket?.connected ? 'connected' : 'connecting';
  });

  useEffect(() => {
    const currentSocket = socketService.getSocket();
    if (currentSocket?.connected) {
      setStatus('connected');
    }

    const handleConnected = () => setStatus('connected');
    const handleDisconnected = () => setStatus('disconnected');

    socketService.on('connect', handleConnected);
    socketService.on('reconnect', handleConnected);
    socketService.on('disconnect', handleDisconnected);
    socketService.on('connect_error', handleDisconnected);

    return () => {
      socketService.off('connect', handleConnected);
      socketService.off('reconnect', handleConnected);
      socketService.off('disconnect', handleDisconnected);
      socketService.off('connect_error', handleDisconnected);
    };
  }, []);

  return status;
};
