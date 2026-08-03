import { atomWithStorage } from 'jotai/utils';
import { atom } from 'jotai';

import { BarcodeResolver, BarcodeResult } from './types';
import { ThemeMode } from '@/theme/types';

const upwaAtomWithStorage = <T>(key: string, value: T) =>
    atomWithStorage((import.meta.env.DEV ? 'dev-' : '') + key, value, undefined, { getOnInit: true });

export const themeMode = upwaAtomWithStorage('themeMode', ThemeMode.LIGHT);

export const bearerToken = upwaAtomWithStorage<string | null>('bearerToken', null);
export const refreshToken = upwaAtomWithStorage<string | null>('refreshToken', null);

export const socketIsConnected = atom(false);
export const canFlashItem = atom(true);

export const barcodeIsScanning = atom(false);
export const barcodeLastResult = atom<BarcodeResult | null>(null);
export const barcodeResolver = atom<BarcodeResolver | null>(null);
export const barcodeCameraDeviceId = upwaAtomWithStorage<string | null>('cameraDeviceId', '-');
