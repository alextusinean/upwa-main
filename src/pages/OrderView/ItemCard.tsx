import { Close, CenterFocusStrong, RemoveShoppingCart, SwapHoriz, Info, Check, FlashOn } from '@mui/icons-material';
import { Box, Paper, Stack, Typography } from '@mui/material';
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { useAtom } from 'jotai';

import { checkEAN, makeProxiedUrl, promptQuantity, useBearerToken, usePromptBarcode } from '@/constants';
import { ItemState, OnFlashFunc, Order } from '@/types';
import { FullSizeCentered } from '@/components/styled';
import { pickTranslation } from './utils';
import { useThemeMode } from '@/theme';
import { ItemModal } from './ItemModal';
import { Loading } from '@/components';
import * as socket from '@/socket';
import * as atoms from '@/atoms';
import * as api from '@/api';

interface ItemCardProps {
  order: Order;
  item: ItemState;
  isSelected: boolean;
  setIsSelected: (isSelected: boolean) => void;
  isModal: boolean;
  setIsModal: (isModal: boolean) => void;
}

export type ItemMutation = 'scan' | 'replace';

export const ItemCard: React.FC<ItemCardProps> = ({ order, item, isSelected, setIsSelected, isModal, setIsModal }) => {
  const [canFlashItem, setCanFlashItem] = useAtom(atoms.canFlashItem);
  const [isLoading, setIsLoading] = useState(false);
  const promptBarcode = usePromptBarcode();
  const { isDarkMode } = useThemeMode();
  const bearerToken = useBearerToken();
  const navigate = useNavigate();

  const onMutate = async (mutation: ItemMutation) => {
    setIsSelected(false);
    setIsLoading(true);
    const barcodeResult = await promptBarcode();
    if (!barcodeResult) {
      setIsLoading(false);
      return;
    }

    if (mutation == 'scan') {
      if (!checkEAN(barcodeResult.barcode, item.barcode)) {
        setIsLoading(false);
        alert('Articol incorect!');
        return;
      }

      socket.foundItem(order, item, barcodeResult.barcode, item.initialQuantity.toString());
    } else {
      const quantity = await promptQuantity();
      if (!quantity) {
        setIsLoading(false);
        return;
      }

      if (checkEAN(barcodeResult.barcode, item.barcode)) {
        if (quantity == item.initialQuantity) {
          alert('Produsul scanat este cel dorit. Poti inlocui doar daca doresti sa introduci o alta cantitate decat cea dorita!');
          setIsLoading(false);
          return;
        }

        socket.foundItem(order, item, barcodeResult.barcode, quantity.toString());
      } else {
        try {
          await api.replaceItem(order.id, parseInt(item.order_item_id), barcodeResult.barcode, quantity, bearerToken!);
        } catch (e) {
          if (e instanceof api.ShouldReauthenticateError)
            navigate('/login')
          else {
            console.error('Failed replacing item', e);
            alert('Eroare: ' + (e as Error).message);
            setIsLoading(false);
          }
        }
      }
    }
  };

  const onDelete = () => {
    setIsSelected(false);
    setIsLoading(true);
    socket.unfoundItem(order, item);
  };
  useEffect(() => {
    setIsLoading(false);
  }, [item]);

  const isDivOver = isSelected || isLoading;
  const describedItem = item.replaced_by || item;
  let itemColor: string | undefined = undefined;
  switch (item.picker_state) {
    case 'replaced':
      itemColor = '#ffffa870';
      break;

    case 'unfound':
      itemColor = '#000000';
      break;

    case 'found':
      itemColor = '#90EE9070';
      break;

    case 'new':
      itemColor = '#6fe9ff70';
      break;
  }

  const onFlash: OnFlashFunc = async (ean?: string): Promise<boolean> => {
    setIsSelected(false);
    const eans = describedItem.barcode.split(';');
    if (!ean) {
      if (eans.length > 1) {
        alert('Articolul are mai multe coduri EAN! Te rog alege unul singur.');
        return false;
      }

      ean = eans[0];
    }

    setCanFlashItem(false);
    setIsLoading(true);

    let isSuccess = false;
    try {
      const flashResponse = await fetch('ESPAC_URL/flash?code=' + ean);
      if (!flashResponse.ok) {
        console.error('Failed fetching flash: ', flashResponse.status, flashResponse.statusText);
        alert('Eroare: ' + flashResponse.status + ' ' + flashResponse.statusText);
        setCanFlashItem(true);
      } else
        isSuccess = true;
    } catch (e) {
      console.error('Failed fetching flash: ', e);
      alert('Eroare: ' + (e as Error).message);
      setCanFlashItem(true);
    }

    setIsLoading(false);
    if (isSuccess) {
      setTimeout(() => {
        setCanFlashItem(true);
      }, 2000);
    }

    return isSuccess;
  };

  return (
    <>
      <Paper
        sx={{ width: '100%', position: 'relative' }}
        onClick={() => {
          if (!isDivOver) {
            if (document.activeElement instanceof HTMLElement)
              document.activeElement.blur();
            
            setIsSelected(true);
          }
        }}

      >
        <Stack sx={{ width: '100%', height: '100%', padding: 1 }}>
          <Typography sx={{ width: '100%', fontSize: 7 }} variant='body2' noWrap>
            {pickTranslation(describedItem.product_name_translations)}
          </Typography>
          <Box sx={{ position: 'relative' }}>
            <div
              style={{
                margin: 5,
                backgroundColor: 'white', filter: item.picker_state == 'unfound' ? 'grayscale(100%)' : undefined,
                backgroundRepeat: 'no-repeat', backgroundPosition: 'center',
                backgroundImage: `url(${makeProxiedUrl(describedItem.product_image)})`,
                backgroundSize: 'contain', width: 'auto', height: '100%', aspectRatio: '1 / 1'
              }}
            />
            <Paper
              elevation={5}
              sx={{
                opacity: (describedItem.quantity != 1 || describedItem.quantity != item.initialQuantity) ? 1 : 0,
                position: 'absolute', bottom: 0,
                aspectRatio: '1 / 1', width: 30, height: 30,
                borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                backgroundColor: describedItem.quantity != item.initialQuantity ? '#ffbd72' : undefined,
              }}
            >
              <Typography
                variant='subtitle2'
              >
                {describedItem.quantity}x
              </Typography>
            </Paper>
            {(item.picker_state == 'replaced' || item.picker_state == 'found') && (
              <Paper
                elevation={5}
                sx={{
                  position: 'absolute', bottom: 0, right: 0,
                  aspectRatio: '1 / 1', width: 30, height: 30,
                  borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}
              >
                {item.picker_state == 'found' ? <Check /> : <SwapHoriz />}
              </Paper>
            )}
          </Box>
          <Typography sx={{ fontSize: '8px', width: '100%', marginTop: '7px' }} variant='body2' noWrap>
            {describedItem.price.toFixed(2)} lei {item.notes}
          </Typography>
        </Stack>
        <FullSizeCentered
          sx={{
            backgroundColor: itemColor,
            top: 0, left: 0, opacity: 0.5, borderRadius: 1, position: 'absolute',
          }}
        />
        {isLoading && (
          <Paper
            sx={{
              width: '100%', height: '100%',
              top: 0, left: 0, opacity: 0.5, borderRadius: 1, position: 'absolute',
            }}
          >
            <Loading />
          </Paper>
        )}
        <FullSizeCentered
          sx={{
            position: 'absolute',
            top: 0, left: 0, opacity: isSelected ? 0.9 : 0,
            pointerEvents: isSelected ? 'auto' : 'none',
            backgroundColor: isDarkMode ? 'black' : 'white',
          }}
        >
          <FullSizeCentered direction='row'>
            <FullSizeCentered>
              <Info fontSize='small' onClick={() => { setIsModal(true); setIsSelected(false); }} />
            </FullSizeCentered>
            <FullSizeCentered>
              <Close onClick={() => setIsSelected(false)} />
            </FullSizeCentered>
          </FullSizeCentered>
          <FullSizeCentered direction='row'>
            <FullSizeCentered>
              {item.picker_state != 'unfound' && <RemoveShoppingCart fontSize='small' onClick={() => onDelete()} />}
            </FullSizeCentered>
            <FullSizeCentered>
              {item.picker_state != 'new' && <SwapHoriz onClick={() => onMutate('replace')} />}
            </FullSizeCentered>
          </FullSizeCentered>
          <FullSizeCentered direction='row'>
            <FullSizeCentered>
              <FlashOn sx={{ opacity: canFlashItem ? 1 : 0.5 }} onClick={() => canFlashItem && onFlash()} />
            </FullSizeCentered>
            <FullSizeCentered>
              {item.picker_state != 'found' && item.picker_state != 'new' && <CenterFocusStrong onClick={() => onMutate('scan')} />}
            </FullSizeCentered>
          </FullSizeCentered>
        </FullSizeCentered>
      </Paper>
      {isModal && 
        <ItemModal item={item} doClose={() => setIsModal(false)} onMutate={onMutate} onDelete={onDelete} onFlash={onFlash} />}
    </>
  );
};
