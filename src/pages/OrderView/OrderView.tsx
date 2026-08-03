import { Stack, Typography } from '@mui/material';
import { useParams } from 'react-router';

import { useAuthedQuery, useBearerToken } from '@/constants';
import { FullSizeCentered } from '@/components/styled';
import { OrderAppBar } from './OrderAppBar';
import { ItemGrid } from './ItemGrid';
import { Loading } from '@/components';
import * as api from '@/api';

export function OrderView() {
  const { id } = useParams();

  const bearerToken = useBearerToken();
  const { data: order, error } = useAuthedQuery({
    queryKey: ['order', id],
    queryFn: api.orderShow.bind(null, id!, bearerToken!),
  });

  return (
    <Stack direction='column' sx={{ height: '100%' }}>
      <OrderAppBar order={order} />
      {!order ?
        (error ? <FullSizeCentered><Typography>Eroare</Typography></FullSizeCentered> : <Loading />)
        : <ItemGrid order={order} />}
    </Stack>
  );
}
