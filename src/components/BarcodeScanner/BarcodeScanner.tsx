import { Paper, Typography, Fab, Button, TextField, Stack } from '@mui/material';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useState, useEffect, useRef } from 'react';
import { Check, Close } from '@mui/icons-material';

import { BarcodeResolver, BarcodeResult } from '@/types';
import { FullSizeCentered } from '@/components/styled';
import { BarcodeScannerWrapper } from './wrapper';
import { getDeviceIdToUse } from './utils';
import * as atoms from '@/atoms';

interface BarcodeScannerBodyProps {
  deviceId: string;
  onScan: BarcodeResolver;
}

const BarcodeScannerBody = ({ deviceId, onScan }: BarcodeScannerBodyProps) => {
  const mountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!mountRef.current)
      return;

    const scanner = new BarcodeScannerWrapper({
      container: mountRef.current, deviceId: deviceId,
      resolutionScale: 3,
      onDetect: result =>
        onScan({ barcode: result.data, format: result.symbol }),
    });

    scanner.start();

    return () => {
      scanner.stop();
    };
  }, [deviceId, onScan]);

  return <div ref={mountRef} style={{ width: '100%', height: '100%', backgroundColor: 'black' }} />;
};

export function BarcodeScanner() {
  const [barcodeResolver, setBarcodeResolver] = useAtom(atoms.barcodeResolver);
  const setBarcodeLastResult = useSetAtom(atoms.barcodeLastResult);
  const setIsBarcodeScanning = useSetAtom(atoms.barcodeIsScanning);

  const [computedCameraDeviceId, setComputedCameraDeviceId] = useState<string | null>(null);
  const cameraDeviceId = useAtomValue(atoms.barcodeCameraDeviceId);

  const [manualBarcode, setManualBarcode] = useState('');
  const [isManual, setIsManual] = useState(false);

  const complete = (barcodeResult: BarcodeResult | null) => {
    setBarcodeLastResult(barcodeResult);
    setIsBarcodeScanning(false);
    setTimeout(() => {
      barcodeResolver?.(barcodeResult);
      setBarcodeResolver(null);
    }, 1);
  };

  useEffect(() => {
    getDeviceIdToUse(cameraDeviceId).then(d => setComputedCameraDeviceId(d));
  }, [cameraDeviceId]);

  return (
    <Paper
      sx={{
        position: 'fixed', top: 0, bottom: 0, left: 0, right: 0,
        width: '100%', height: '100%', zIndex: 9998
      }}
    >
      <Stack direction='row' spacing={2} sx={{ position: 'absolute', zIndex: 9999, top: 28, right: 15 }}>
        {isManual && manualBarcode.trim() && (
          <Fab
            size='small'
            color='success'
            onClick={() => {
              complete({ barcode: manualBarcode.trim(), format: 'MANUAL' });
            }}
          >
            <Check />
          </Fab>
        )}
        <Fab size='small' onClick={() => complete(null)}>
          <Close />
        </Fab>
      </Stack>
      <FullSizeCentered>
        {computedCameraDeviceId && <BarcodeScannerBody deviceId={computedCameraDeviceId} onScan={complete} />}
        {!computedCameraDeviceId && <Typography>nu ai nicio camera :(</Typography>}

        {isManual && (
          <Paper sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', zIndex: 9998 }}>
            <TextField
              label='Cod de bare' variant='outlined'
              value={manualBarcode} type='number' autoFocus
              onChange={e => setManualBarcode(e.target.value)}
              sx={{
                position: 'absolute',
                top: 25, left: 15,
                width: '60%'
              }}
            />
          </Paper>
        )}
        <Button
          variant='contained'
          sx={{
            position: 'absolute', bottom: 23, left: '50%',
            transform: 'translateX(-50%)', width: '80%',
            zIndex: 9999,
          }}
          onClick={() => {
            setManualBarcode('');
            setIsManual(!isManual);
          }}
        >
          {isManual ? 'Scaneaza': 'Tasteaza manual'}
        </Button>
      </FullSizeCentered>
    </Paper>
  );
}
