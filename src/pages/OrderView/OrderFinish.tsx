import { Button, Fab, Paper, Stack, Tab, Tabs, TextField, Typography } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router';
import Barcode from 'react-barcode';
import React, { useEffect, useState } from 'react';

import { useAuthedQuery, useBearerToken } from '@/constants';
import { Centered, FullSizeCentered } from '@/components/styled';
import { OrderAppBar } from './OrderAppBar';
import { Loading } from '@/components';
import { Order } from '@/types';
import * as api from '@/api';

import './finish.css';
import { PrintRounded } from '@mui/icons-material';

function computeOrderCode(order: Order) {
  let output = '';
  switch (order.channel.external_code) {
    case 'glovo':
      output += 'G';
      break;

    case 'tazz':
      output += 'Z';
      break;

    case 'wolt':
      output += 'W';
      break;

    case 'bolt':
      output += 'L';
      break;
  }

  if (output.length != 0)
    output += '#';

  if (!order.channel_courier_code) {
    output += order.external_id;
    output += '#';
    output += order.order_code;
  } else {
    output += order.order_code;
    output += '#';
    output += order.channel_courier_code;
  }

  return output;
}

function CodePrintButton({ barcode }: { barcode: string }) {
  const [canPrint, setCanPrint] = useState(true);

  return (
    <Fab
      color='primary'
      sx={{ position: 'absolute', top: -30 }}
      disabled={!canPrint}
      onClick={() => {
        setCanPrint(false);
        setTimeout(() => {
          setCanPrint(true);
        }, 2000);

        fetch('ESPAC_URL/print?code=' + encodeURIComponent(barcode))
          .catch(e => {
            console.error('Failed printing: ', e);
            alert('Eroare: ' + e.message);
          })
      }}
    >
      <PrintRounded />
    </Fab>
  );
}

interface OrderFinishBodyProps {
  order?: Order;
  error: Error | null;
  isPending: boolean;
}

export const OrderFinishBody: React.FC<OrderFinishBodyProps> = ({ order, isPending, error }) => {
  const [finalTotal, setFinalTotal] = useState<string>('');
  const [currentTab, setCurrentTab] = useState('order');
  const [isLoading, setIsLoading] = useState(false);
  const bearerToken = useBearerToken();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  useEffect(() => {
    if (!isPending && order)
      setFinalTotal(order.items_total.toFixed(2));
  }, [isPending, order]);

  if (!order) {
    if (error) {
      return (
        <FullSizeCentered>
          <Typography>Eroare</Typography>
        </FullSizeCentered>
      );
    } else
      return <Loading />;
  }

  const barcodeData = currentTab == 'order' ? computeOrderCode(order) : (order.self_scan_barcode || '');
  return (
    <>
      <Stack direction='column' sx={{ padding: 2, marginTop: 10 }}>
        <TextField
          sx={{ marginX: 2, marginBottom: 2 }}
          label='Suma finala' type='number' value={finalTotal}

          onChange={e => setFinalTotal(e.target.value)}
          onBlur={() => {
            if (finalTotal)
              setFinalTotal(Number(finalTotal).toFixed(2));
          }}
          disabled={!order.channel.with_final_payment}
        />
        <Centered>
          <Tabs value={currentTab} onChange={(_, newValue) => setCurrentTab(newValue)}>
            <Tab value='order' label='Comanda' />
            <Tab value='products' label='Produse' disabled={!order.self_scan_barcode} />
          </Tabs>
        </Centered>
        <Stack direction='row' sx={{ width: '100%', alignItems: 'center', justifyContent: 'flex-end', position: 'relative' }}>
          <CodePrintButton barcode={barcodeData} />
        </Stack>
        <div style={{ marginTop: 25, width: '100%', height: '100%' }}>
          <Barcode
            className='finishBarcode'
            value={barcodeData} format='CODE128'
            height={currentTab == 'order' ? 200 : 100}
          />
        </div>
      </Stack>
      <Button
        variant='contained'
        sx={{
          width: '80%', position: 'fixed',
          bottom: 23, left: '50%',
          transform: 'translateX(-50%)'
        }}
        onClick={async () => {
          setIsLoading(true);
          if (order.channel.with_final_payment) {
            if (isNaN(Number(finalTotal))) {
              console.error('Failed setting final amount (NaN): ', finalTotal);
              alert('Suma finala este invalida!');
              setIsLoading(false);
              return;
            }

            try {
              await api.setFinalAmount(order.id, Number(finalTotal), bearerToken!);
            } catch (e) {
              if (e instanceof api.ShouldReauthenticateError) {
                navigate('/login');
              } else {
                console.error('Failed setting final amount', e);
                alert('Eroare: ' + (e as Error).message);
              }
        
              setIsLoading(false);
              return;
            }
          }

          try {
            await api.finishOrder(order.id, bearerToken!);
          } catch (e) {
            if (e instanceof api.ShouldReauthenticateError) {
              navigate('/login');
            } else {
              console.error('Failed finishing picking', e);
              alert('Eroare: ' + (e as Error).message);
            }
        
            setIsLoading(false);
            return;
          }
        
          await queryClient.invalidateQueries({ queryKey: ['activeOrders'] });
          navigate('/');
        }}
        disabled={!finalTotal}
      >
        Finalizeaza
      </Button>
      {isLoading && (
        <Paper sx={{ width: '100%', height: '100%', position: 'absolute', top: 0, left: 0, opacity: 0.5 }}>
          <Loading />
        </Paper>
      )}
    </>
  );
};

export function OrderFinish() {
  const { id } = useParams();

  const bearerToken = useBearerToken();
  const { data: order, isPending, error } = useAuthedQuery({
    queryKey: ['order', id],
    queryFn: api.orderShow.bind(null, id!, bearerToken!),
  });

  return (
    <Stack direction='column' sx={{ height: '100%', display: 'flex', justifyContent: 'stretch' }}>
      <OrderAppBar order={order} disableThreeDots />
      <OrderFinishBody order={order} isPending={isPending} error={error} />
    </Stack>
  );
}
