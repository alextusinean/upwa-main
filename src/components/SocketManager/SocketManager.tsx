import { useQueryClient } from '@tanstack/react-query';
import { Outlet, useNavigate } from 'react-router';
import { Paper } from '@mui/material';
import { useEffect } from 'react';
import { useAtom } from 'jotai';

import { OrderItemsResponse } from '@/types';
import { useInit } from '@/constants';
import { Loading } from '../Loading';
import { socket } from '@/socket';
import * as atoms from '@/atoms';
import * as api from '@/api';

export function SocketManager() {
  const [socketIsConnected, setSocketIsConnected] = useAtom(atoms.socketIsConnected);
  const [bearerToken, setBearerToken] = useAtom(atoms.bearerToken);

  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useInit(() => {
    if (!bearerToken)
        return;
  
    api.userProfile(bearerToken)
      .then(user => {
        if (user.status == 'online')
          return;
  
        api.changeStatus('online', bearerToken);
      })
      .catch(e => {
        if (e instanceof api.ShouldReauthenticateError)
          navigate('/login');
      });
  });

  useEffect(() => {
    const onConnect = () => {
      socket.emit('authenticate', { token: bearerToken });
    };

    const onAuthenticated = () => {
      setSocketIsConnected(true);
    };

    const onUnauthorized = () => {
      setBearerToken(null);
      navigate('/login');
    };

    const onReadOrderItemsFromOthers = (items: OrderItemsResponse) => {
      queryClient.setQueryData(['externalOrderItems', items.orderId], items);
    };

    const onOrderHasBeenUpdated = async () => {
      await queryClient.invalidateQueries({ queryKey: ['activeOrders'] });
      await queryClient.invalidateQueries({ queryKey: ['receivedOrders'] });
    };

    const onDisconnect = () => {
      setSocketIsConnected(false);
    };

    socket.on('connect', onConnect);
    socket.on('authenticated', onAuthenticated);
    socket.on('unauthorized', onUnauthorized);
    socket.on('readOrderItemsFromOthers', onReadOrderItemsFromOthers);
    socket.on('orderHasBeenUpdated', onOrderHasBeenUpdated);
    socket.on('disconnect', onDisconnect);
    socket.connect();

    return () => {
      socket.disconnect();
      socket.off('connect', onConnect);
      socket.off('authenticated', onAuthenticated);
      socket.off('unauthorized', onUnauthorized);
      socket.off('readOrderItemsFromOthers', onReadOrderItemsFromOthers);
      socket.off('orderHasBeenUpdated', onOrderHasBeenUpdated);
      socket.off('disconnect', onDisconnect);
    };
  }, [bearerToken, setBearerToken, setSocketIsConnected, navigate, queryClient]);

  return (
    <>
      <Outlet />

      {(!import.meta.env.DEV && !socketIsConnected) && (
        <Paper
          style={{
            position: 'fixed', width: '100%', height: '100%',
            top: 0, left: 0, zIndex: 999999,
            opacity: 0.5
          }}
        >
          <Loading />
        </Paper>
      )}
    </>
  );
}
