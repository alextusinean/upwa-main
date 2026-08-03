import { Box, Typography, Grid, Stack, IconButton } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { Refresh } from '@mui/icons-material';

import { FullSizeCentered } from '@/components/styled';
import { OrderCard } from './OrderCard';
import { Order, OrdersResponse } from '@/types';
import * as api from '@/api';
import { useAuthedQuery, useBearerToken } from '@/constants';
import { useQueryClient, UseQueryResult } from '@tanstack/react-query';
import { Loading } from '@/components';

const OrdersGrid: React.FC<{ orders: Order[], withConfirmation?: boolean }> = ({ orders, withConfirmation }) => {
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [acceptedOrderIds, setAcceptedOrderIds] = useState<number[]>([]);
  const [loadingOrderIds, setLoadingOrderIds] = useState<number[]>([]);

  useEffect(() => {
    if (!withConfirmation)
      return;

    setAcceptedOrderIds([]);
    setLoadingOrderIds([]);
  }, [withConfirmation, orders]);

  return (
    <Grid sx={{ width: '100%' }} columns={{ xs: 3, sm: 4, md: 5 }} spacing={2} container>
      {orders.map(order => (
        <Grid size={1} key={order.id}>
          {!withConfirmation ? <OrderCard order={order} /> : (
            <OrderCard
              order={order}
              isSelected={selectedOrderId == order.id}
              isAccepted={acceptedOrderIds.includes(order.id)}
              isLoading={loadingOrderIds.includes(order.id)}
              setIsSelected={isSelected => setSelectedOrderId(isSelected ? order.id : null)}
              setIsAccepted={isAccepted =>
                setAcceptedOrderIds(isAccepted ? [...acceptedOrderIds, order.id] : acceptedOrderIds.filter(i => i != order.id))
              }
              setIsLoading={isLoading =>
                setLoadingOrderIds(isLoading ? [...loadingOrderIds, order.id] : loadingOrderIds.filter(i => i != order.id))
              }
            />
          )}
        </Grid>
      ))}
    </Grid>
  );
}

const ActiveOrders: React.FC<{ hasReceivedOrders: boolean }> = ({ hasReceivedOrders }) => {
  const bearerToken = useBearerToken();
  const { data, error } = useAuthedQuery({
    queryKey: ['activeOrders'],
    queryFn: api.activeOrders.bind(null, bearerToken!),
  });

  if (error)
    return <Typography>Eroare</Typography>;

  if (!data)
    return <Loading />;

  const activeOrders = data._embedded.items;
  if (activeOrders.length == 0)
    return (
      <>
        <Typography>momentan nimic</Typography>
        {hasReceivedOrders && <Typography>ce mai astepti? accepta una!!</Typography>}
      </>
    );

  return <OrdersGrid orders={activeOrders} />;
};

const ReceivedOrders: React.FC<{ query: UseQueryResult<OrdersResponse, Error> }> = ({ query: { data, error } }) => {
  if (error)
    return <Typography>Eroare</Typography>;

  if (!data)
    return <Loading />;

  const receivedOrders = data._embedded.items;
  if (receivedOrders.length == 0)
    return <Typography>nu sunt</Typography>;

  return <OrdersGrid orders={receivedOrders} withConfirmation />;
};

export function Orders() {
  const bearerToken = useBearerToken();
  const queryClient = useQueryClient();
  const receivedQuery = useAuthedQuery({
    queryKey: ['receivedOrders'],
    queryFn: api.receivedOrders.bind(null, bearerToken!),
  });

  return (
    <Box sx={{ paddingTop: 3, paddingBottom: 2, paddingX: 2 }}>
      <Typography sx={{ fontWeight: '700' }} variant='h5'>Comenzile mele</Typography>
      <FullSizeCentered sx={{ marginTop: 1 }}>
        <ActiveOrders hasReceivedOrders={!!receivedQuery.data && receivedQuery.data._embedded.items.length > 0} />
      </FullSizeCentered>
      <Stack direction='row' sx={{ marginTop: 3, alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography sx={{ fontWeight: '700' }} variant='h5'>Comenzi in asteptare</Typography>
        <IconButton onClick={() => queryClient.invalidateQueries({ queryKey: ['receivedOrders'] })}>
          <Refresh />
        </IconButton>
      </Stack>
      <FullSizeCentered sx={{ marginTop: 2, width: '100%' }}>
        <ReceivedOrders query={receivedQuery} />
      </FullSizeCentered>
    </Box>
  );
}
