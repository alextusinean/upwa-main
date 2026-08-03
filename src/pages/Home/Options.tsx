import { Button, Avatar, Typography, FormControl, InputLabel, Select, MenuItem } from '@mui/material';
import { DarkModeOutlined, LightModeOutlined } from '@mui/icons-material';
import { useAtom, useAtomValue } from 'jotai';
import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router';

import * as atoms from '@/atoms';
import { getMediaDevices } from '@/components/BarcodeScanner/utils';
import { decodeBearerToken, usePromptBarcode } from '@/constants';
import { FullSizeCentered } from '@/components/styled';
import { useThemeMode } from '@/theme';

function useUserFullName() {
  const bearerToken = useAtomValue(atoms.bearerToken);
  if (!bearerToken)
    return null;

  const decodedBearerToken = decodeBearerToken(bearerToken);
  if (!decodedBearerToken || !decodedBearerToken.user)
    return null;

  return `${decodedBearerToken.user.first_name} ${decodedBearerToken.user.last_name}`;
}

export function Options() {
  const [cameraDeviceId, setCameraDeviceId] = useAtom(atoms.barcodeCameraDeviceId);
  const [mediaDevices, setMediaDevices] = useState<InputDeviceInfo[]>([]);
  const barcodeLastResult = useAtomValue(atoms.barcodeLastResult);
  const { toggle: toggleTheme, isDarkMode } = useThemeMode();
  const promptBarcode = usePromptBarcode();
  const userFullName = useUserFullName();
  const navigate = useNavigate();

  useEffect(() => {
    getMediaDevices().then(v => setMediaDevices(v));
  }, []);

  return (
    <FullSizeCentered sx={{ paddingX: 5, paddingTop: 5, paddingBottom: 2 }}>
      <Avatar sx={{ width: 96, height: 96 }} />
      <Typography sx={{ marginTop: 1 }}>{userFullName || '?'}</Typography>
      <Button
        sx={{ marginTop: 3 }}
        variant='contained' color='error'
        onClick={() => navigate('/logout')}
      >
        Delogare
      </Button>
      <Button
        fullWidth
        sx={{ marginTop: 'auto' }}
        variant='contained'
        onClick={() => toggleTheme()}
        startIcon={isDarkMode ? <LightModeOutlined /> : <DarkModeOutlined />}
      >
        {isDarkMode ? 'Mod luminos' : 'Mod intunecat'}
      </Button>
      
      <FormControl sx={{ marginTop: 4 }} fullWidth>
        <InputLabel id="options-camera-device-id-label">Camera scanare coduri</InputLabel>
        <Select
          labelId="options-camera-device-id-label"
          id="options-camera-device-id-select"
          value={mediaDevices.some(d => d.deviceId == cameraDeviceId) ? cameraDeviceId : '-'}
          label="Camera scanare coduri"
          onChange={(e) => setCameraDeviceId(e.target.value)}
        >
          <MenuItem value='-'>implicit</MenuItem>
          {mediaDevices.map((device, i) => (
            <MenuItem key={device.deviceId} value={device.deviceId}>
              Camera {i + 1}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      <Button
        fullWidth
        sx={{ marginTop: 1 }}
        variant='contained'
        onClick={async () => {
          await promptBarcode();
        }}
      >
        Test scanare
      </Button>
      <Typography
        sx={{ marginTop: 2 }}
      >
        Ultimul cod scanat: {barcodeLastResult?.barcode || '-'}
      </Typography>
      <Typography
        sx={{ marginTop: 2 }}
      >
        Format: {barcodeLastResult?.format || '-'}
      </Typography>
    </FullSizeCentered>
  );
}
