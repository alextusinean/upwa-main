import { useQueryClient } from '@tanstack/react-query';
import { Check, Close } from '@mui/icons-material';
import { Typography, Paper } from '@mui/material';
import { useNavigate } from 'react-router';
import { useAtomValue } from 'jotai';
import React from 'react';

import { FullSizeCentered } from '@/components/styled';
import { makeProxiedUrl } from '@/constants';
import * as atoms from '@/atoms';
import { useThemeMode } from '@/theme';
import { Order } from '@/types';
import * as api from '@/api';
import { Loading } from '@/components';

interface OrderCardProps {
  order: Order;
  isSelected?: boolean;
  setIsSelected?: (isSelected: boolean) => void;
  isLoading?: boolean;
  setIsLoading?: (isLoading: boolean) => void;
  isAccepted?: boolean;
  setIsAccepted?: (isAccepted: boolean) => void;
}

export const OrderCard: React.FC<OrderCardProps> = ({
  order,
  isSelected, setIsSelected,
  isAccepted, setIsAccepted,
  isLoading, setIsLoading,
}) => {
  const bearerToken = useAtomValue(atoms.bearerToken);
  const { isDarkMode } = useThemeMode();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const isDivOver = isSelected || isAccepted || isLoading;

  return (
    <Paper
      sx={{ width: '100%', height: 150, position: 'relative' }}
      onClick={() => {
        if (!setIsSelected) {
          navigate('/orders/' + order.id);
          return;
        }

        if (isDivOver)
          return;

        setIsSelected(true);
      }}
      
    >
      <FullSizeCentered sx={{ padding: 1 }}>
        <Typography sx={{ fontSize: 12 }} variant='body2'>{order.initial_order_item_count} produs{order.initial_order_item_count != 1 ? 'e' : ''}</Typography>
        <div
          style={{
            margin: 5,
            backgroundImage: `url(${makeProxiedUrl(order.channel.image_path)})`,
            backgroundSize: 'contain', width: 'auto', height: '100%', aspectRatio: '1 / 1'
          }}
        />
        <Typography variant='subtitle2'>{order.channel_courier_code || order.order_code}</Typography>
      </FullSizeCentered>
      <FullSizeCentered
        sx={{
          position: 'absolute', top: 0, left: 0,
          opacity: isDivOver ? 0.9 : 0,
          pointerEvents: isDivOver ? 'auto' : 'none',
          backgroundColor: isDarkMode ? 'black' : 'white'
        }}
      >
        {isLoading ? <Loading /> : (isAccepted ? (
          <FullSizeCentered
            sx={{ background: isDarkMode ? 'green' : '#90EE90' }}
          >
            <Check />
          </FullSizeCentered>
        ) : (
          <>
            <FullSizeCentered sx={{ background: isDarkMode ? 'red' : '#FF7F7F', height: '65%' }} onClick={() => setIsSelected!(false)}>
              <Close />
            </FullSizeCentered>
            <FullSizeCentered
              sx={{ background: isDarkMode ? 'green' : '#90EE90', height: '35%' }}
              onClick={async () => {
                setIsLoading!(true);
                try {
                  await api.allocatePicker(order.id, bearerToken!);
                  await queryClient.invalidateQueries({ queryKey: ['activeOrders'] });
                  setIsAccepted!(true);
                  setIsLoading!(false);
                } catch (e) {
                  if (e instanceof api.ShouldReauthenticateError)
                    navigate('/login');
                  else
                    alert((e as Error).message);
                }

                setIsLoading!(false);
              }}
            >
              <Check />
              <Typography sx={{ color: isDarkMode ? 'white' : 'black', fontSize: 10 }} variant='subtitle2'>Accepta comanda</Typography>
            </FullSizeCentered>
          </>
        ))}
      </FullSizeCentered>
    </Paper>
  );
};
