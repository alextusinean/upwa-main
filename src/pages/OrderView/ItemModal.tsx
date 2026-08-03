import { CenterFocusStrong, Close, RemoveShoppingCart, SwapHoriz, ContentCopy, FlashOn } from '@mui/icons-material';
import { Box, IconButton, Modal, Paper, Stack, Tooltip, Typography } from '@mui/material';
import { useRef, useState } from 'react';
import { useAtomValue } from 'jotai';

import { ItemState, OnFlashFunc } from '@/types';
import { makeProxiedUrl } from '@/constants';
import { pickTranslation } from './utils';
import { ItemMutation } from './ItemCard';
import * as atoms from '@/atoms';

interface ItemDetailsProps {
  item: ItemState;
  replaced?: boolean;
  strikethrough?: boolean;
  onFlash: OnFlashFunc;
}

function CopyHelper({ barcode }: { barcode: string }) {
  const [isOpen, setIsOpen] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(null);

  return (
    <Tooltip
      title='Copiat!'
      open={isOpen}
      placement='left'
    >
      <IconButton
        onClick={() => {
          if (timeout.current)
            clearTimeout(timeout.current);

          try {
            navigator.clipboard.writeText(barcode);
          } catch (e) {
            console.error(e);
          }

          setIsOpen(true);
          timeout.current = setTimeout(() => setIsOpen(false), 1000);
        }}
      >
        <ContentCopy fontSize='small' />
      </IconButton>
    </Tooltip>
  );
}

function FlashHelper({ barcode, onFlash }: { barcode: string, onFlash: OnFlashFunc }) {
  const canFlashItem = useAtomValue(atoms.canFlashItem);
  const [isOpen, setIsOpen] = useState(false);
  const timeout = useRef<ReturnType<typeof setTimeout>>(null);

  return (
    <Tooltip
      title='Luminat!'
      open={isOpen}
      placement='right'
    >
      <IconButton
        disabled={!canFlashItem}
        onClick={async () => {
          if (timeout.current)
            clearTimeout(timeout.current);

          if (await onFlash(barcode)) {
            setIsOpen(true);
            timeout.current = setTimeout(() => setIsOpen(false), 1000);
          }
        }}
      >
        <FlashOn fontSize='small' />
      </IconButton>
    </Tooltip>
  );
}

function ItemDetails({ item, replaced, strikethrough, onFlash }: ItemDetailsProps) {
  const showInitialQuantity = item.picker_state == 'new' || (item.picker_state != 'replaced' && item.picker_state != 'unfound' && item.initialQuantity != item.quantity);
  const initialQuantity = item.picker_state == 'new' ? 0 : item.initialQuantity;
  return (
    <Box sx={{ position: 'relative', overflowY: 'scroll', boxSizing: 'border-box', height: '100%' }}>
      <Stack direction='row'>
        {showInitialQuantity && (
          <>
            <Typography variant='h5' sx={{ textDecoration: 'line-through' }}>
              {initialQuantity}x
            </Typography>
            <Typography variant='h5'>&nbsp;</Typography>
          </>
        )}
        <Typography variant='h5' sx={{ textDecoration: strikethrough ? 'line-through' : 'none' }}>
          {strikethrough ? item.initialQuantity : item.quantity}x
        </Typography>
        <Typography variant='h5' sx={{ textDecoration: strikethrough ? 'line-through' : 'none' }}>
          &nbsp;{item.price} lei
        </Typography>
        {replaced && (
          <Typography variant='h5'>
            &nbsp;INLOCUIT
          </Typography>
        )}
      </Stack>
      <Typography variant='body2' sx={{ fontSize: 15, textDecoration: strikethrough ? 'line-through' : 'none', wordBreak: 'break-word' }}>
        {pickTranslation(item.category)} - {item.meti_code}
      </Typography>
      <Typography id='modal-order-item-title' variant='h6' sx={{ fontSize: 15, textDecoration: strikethrough ? 'line-through' : 'none' }}>
        {pickTranslation(item.product_name_translations)}
      </Typography>
      <Typography variant='body2' sx={{ textDecoration: strikethrough ? 'line-through' : 'none' }}>
        {item.notes}
      </Typography>
      <div
        style={{
          margin: 5,
          backgroundColor: 'white', /* filter: strikethrough ? 'grayscale(100%)' : 'none', */
          backgroundRepeat: 'no-repeat', backgroundPosition: 'center',
          backgroundImage: `url(${makeProxiedUrl(item.product_image)})`,
          backgroundSize: 'contain', width: 'auto', height: '100%', aspectRatio: '1 / 1'
        }}
      />
      <Typography variant='body2' sx={{ marginTop: 2, textDecoration: strikethrough ? 'line-through' : 'none' }}>
        Coduri EAN:
      </Typography>
      <Stack spacing={1}>
        {item.barcode.split(';').map((barcode: string, index: number) => (
          <Stack key={index} direction='row' sx={{ alignItems: 'center' }} spacing={1}>
            <Typography variant='body2' sx={{ textDecoration: strikethrough ? 'line-through' : 'none' }}>
              -&nbsp;
            </Typography>
            <Typography variant='body2' sx={{ textDecoration: strikethrough ? 'line-through' : 'none' }}>
              {barcode}
            </Typography>
            <CopyHelper barcode={barcode} />
            <FlashHelper barcode={barcode} onFlash={onFlash} />
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

function ItemModalBody({ item, onFlash }: { item: ItemState, onFlash: OnFlashFunc }) {
  if (item.picker_state == 'replaced') {
    return (
      <>
        <ItemDetails item={item} onFlash={onFlash} replaced strikethrough />
        <SwapHoriz fontSize='large' sx={{ alignSelf: 'center', marginY: 1 }} />
        <ItemDetails item={item.replaced_by!} onFlash={onFlash} />
      </>
    );
  }

  return <ItemDetails item={item} onFlash={onFlash} strikethrough={item.picker_state == 'unfound'} />;
}

interface ItemModalProps {
  item: ItemState | null;
  doClose: () => void;
  onMutate: (mutation: ItemMutation) => void;
  onDelete: () => void;
  onFlash: OnFlashFunc;
}

export const ItemModal: React.FC<ItemModalProps> = ({ item, doClose, onMutate, onDelete, onFlash }) => {
  return (
    <Modal
      open={!!item}
      onClose={doClose}
      aria-labelledby='modal-order-item-title'
    >
      {item ? (
        <Paper
          sx={{
            position: 'fixed', top: '50%', left: '50%',
            transform: 'translate(-50%, -50%)', width: '90%', maxHeight: '75%',
            boxShadow: 24, p: 3, pt: 5, display: 'flex', flexDirection: 'column'
          }}
        >
          <Box sx={{ flexShrink: 0, paddingBottom: 1 }}>
            <Close sx={{ position: 'absolute', top: 10, right: 10 }} onClick={doClose} />
            <Stack direction='row' sx={{ alignItems: 'center', justifyContent: 'space-around', marginBottom: 2, width: '100%' }} spacing={2}>
              {item.picker_state != 'unfound' && (
                <IconButton onClick={() => { doClose(); onDelete(); }}>
                  <RemoveShoppingCart fontSize='large' />
                </IconButton>
              )}
              {item.picker_state != 'new' && (
                <IconButton onClick={() => { doClose(); onMutate('replace') }}>
                  <SwapHoriz fontSize='large' />
                </IconButton>
              )}
              {item.picker_state != 'found' && item.picker_state != 'new' && (
                <IconButton onClick={() => { doClose(); onMutate('scan') }}>
                  <CenterFocusStrong fontSize='large' />
                </IconButton>
              )}
            </Stack>
          </Box>
          <ItemModalBody item={item} onFlash={onFlash} />
        </Paper>
      ) : <></>}
    </Modal>
  );
};
