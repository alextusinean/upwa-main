import { Box, Button, Grid, Paper, Typography } from '@mui/material';
import { useQueryClient } from '@tanstack/react-query';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Add } from '@mui/icons-material';
import { useAtomValue } from 'jotai';

import { promptQuantity, useAuthedQuery, useBearerToken, usePromptBarcode } from '@/constants';
import { FullSizeCentered } from '@/components/styled';
import { ItemState, Order } from '@/types';
import { METI_RANK } from '@/metiOrder';
import { Loading } from '@/components';
import { ItemCard } from './ItemCard';
import * as socket from '@/socket';
import * as atoms from '@/atoms';
import * as api from '@/api';

function calculateItemOrderPriority(item: ItemState) {
  const prefix = item.meti_code.slice(0, 2);
  if (!(prefix in METI_RANK))
    return 99;

  return METI_RANK[prefix];
}

function itemSorter(itemA: ItemState, itemB: ItemState) {
  const pa = calculateItemOrderPriority(itemA);
  const pb = calculateItemOrderPriority(itemB);
  if (pa != pb)
    return pb - pa;

  return itemB.meti_code.localeCompare(itemA.meti_code);
}

interface ItemGridProps {
  order: Order;
  items: ItemState[];
}

function ItemCardAdd({ order, items }: ItemGridProps) {
  const [isLoading, setIsLoading] = useState(false);
  const promptBarcode = usePromptBarcode();
  const queryClient = useQueryClient();
  const bearerToken = useBearerToken();
  const navigate = useNavigate();

  useEffect(() => {
    setIsLoading(false);
  }, [items]);

  return (
    <Paper
      sx={{ width: '100%', height: '100%', py: 4 }}
      onClick={async () => {
        setIsLoading(true);

        const barcodeResult = await promptBarcode();
        if (!barcodeResult) {
          setIsLoading(false);
          return;
        }

        const quantity = await promptQuantity();
        if (!quantity) {
          setIsLoading(false);
          return;
        }

        try {
          await api.addExtraItem(order.id, barcodeResult.barcode, quantity, bearerToken!);
        } catch (e) {
          if (e instanceof api.ShouldReauthenticateError)
            navigate('/login')
          else {
            console.error('Failed adding extra item', e);
            alert('Eroare: ' + (e as Error).message);
            setIsLoading(false);
          }
        }

        queryClient.invalidateQueries({ queryKey: ['externalOrderItems', order.external_id] });
      }}
    >
      {isLoading ? <Loading /> : (
        <FullSizeCentered>
          <Add />
        </FullSizeCentered>
      )}
    </Paper>
  );
}

const ItemGridBody: React.FC<ItemGridProps> = ({ order, items }) => {
  const [selectedItemId, setSelectedItemId] = React.useState<number | null>(null);
  const [modalItemId, setModalItemId] = React.useState<number | null>(null);
  const [isLoading, setIsLoading] = React.useState(false);
  const queryClient = useQueryClient();
  const bearerToken = useBearerToken();
  const navigate = useNavigate();

  return (
    <>
      <Box sx={{ padding: 2, marginTop: 9, marginBottom: 8, paddingBottom: 15 }}>
        <Grid sx={{ width: '100%', height: '100%' }} columns={{ xs: 3, sm: 4, md: 5 }} spacing={2} container>
          {[
              ...items.filter(i => i.picker_state != 'new').sort(itemSorter),
              ...items.filter(i => i.picker_state == 'new').sort(itemSorter)
            ].map(item => (
              <Grid key={item.order_item_id} size={1}>
                <ItemCard
                  item={item} order={order} 
                  isSelected={selectedItemId == item.product_id}
                  setIsSelected={isSelected => setSelectedItemId(isSelected ? item.product_id : null)}
                  isModal={modalItemId == item.product_id}
                  setIsModal={isModal => setModalItemId(isModal ? item.product_id : null)}
                />
              </Grid>
            ))
          }
          <Grid size={1}>
            <ItemCardAdd order={order} items={items} />
          </Grid>
        </Grid>
      </Box>
      {order.picker_state != 'complete' && !items.some(i => !i.picker_state) && (
        <Button
          variant='contained'
          sx={{
            width: '80%', position: 'fixed',
            bottom: 23, left: '50%',
            transform: 'translateX(-50%)'
          }}
          onClick={async () => {
            setIsLoading(true);
            try {
              await api.generateSelfScanCode(order.id, bearerToken!);
            } catch (e) {
              if (e instanceof api.ShouldReauthenticateError) {
                navigate('/login');
              } else {
                console.error('Failed generating self scan code', e);
                alert('Eroare: ' + (e as Error).message);
              }

              setIsLoading(false);
              return;
            }

            queryClient.invalidateQueries({ queryKey: ['order', order.id.toString()] })
              .then(() => navigate('finish'));
          }}
        >
          Genereaza coduri
        </Button>
      )}
      {isLoading && (
        <Paper sx={{ width: '100%', height: '100%', position: 'fixed', top: 0, left: 0, opacity: 0.5 }}>
          <Loading />
        </Paper>
      )}
    </>
  );
};

export const ItemGrid: React.FC<{ order: Order }> = ({ order }) => {
  const bearerToken = useBearerToken();
  const { data: items, error } = useAuthedQuery({
    queryKey: ['externalOrderItems', order.external_id],
    queryFn: api.externalOrderItems.bind(null, order.external_id, bearerToken!),
  });

  const socketIsConnected = useAtomValue(atoms.socketIsConnected);
  useEffect(() => {
    if (socketIsConnected)
      socket.joinOrder(order);
  }, [socketIsConnected, order]);

  if (!items) {
    if (error) {
      return (
        <FullSizeCentered>
          <Typography>Eroare</Typography>
        </FullSizeCentered>
      );
    } else
      return <Loading />;
  }
  
  return <ItemGridBody order={order} items={items.data} />;
};
