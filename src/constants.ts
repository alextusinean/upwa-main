import { useQuery, UseQueryOptions } from '@tanstack/react-query';
import { jwtDecode, JwtPayload } from 'jwt-decode';
import { useAtomValue, useSetAtom } from 'jotai';
import { useCallback, useRef } from 'react';
import { useNavigate } from 'react-router';

import * as atoms from './atoms';
import { ShouldReauthenticateError } from './api';
import { BarcodeResult } from './types';

export const ESPAC_URL = 'ESPAC_URL';

export const BEARER_TOKEN_REFRESH_BEFORE_SEC = 60 * 5;
export const TOKEN_REFRESHER_INTERVAL_MS = 1000 * 60 * 5;

export function makeProxiedUrl(url: string) {
  if (import.meta.env.DEV)
    return url;

  return `${ESPAC_URL}/proxy?url=${url}`;
}

export function useBearerToken() {
  return useAtomValue(atoms.bearerToken);
}

export function useAuthedQuery<T>(options: UseQueryOptions<T>) {
  const navigate = useNavigate();
  const q = useQuery<T>(options);
  if (q.error) {
    console.error(q.error);
    if (q.error instanceof ShouldReauthenticateError)
      navigate('/login');
  }
  
  return q;
}

export function usePromptBarcode() {
  const setIsScanning = useSetAtom(atoms.barcodeIsScanning);
  const setResolver = useSetAtom(atoms.barcodeResolver);

  const promptBarcode = useCallback((): Promise<BarcodeResult | null> => {
    setIsScanning(true);
    return new Promise<BarcodeResult | null>((resolve) => {
      setResolver(() => resolve);
    });
  }, [setIsScanning, setResolver]);

  return promptBarcode;
}

export function useInit(callback: () => void) {
  const initialized = useRef(false);
  if (!initialized.current) {
    initialized.current = true;
    callback();
  }
}

type DecodedBearerToken = JwtPayload & {
  isExpired: boolean;
  needsRefresh: boolean;
  user: {
    id: number;
    first_name: string;
    last_name: string;
  }
}

export function decodeBearerToken(bearerToken: string): DecodedBearerToken | null {
  let decoded: DecodedBearerToken;
  try {
    decoded = jwtDecode(bearerToken);
  } catch (e) {
    console.error('Failed decoding JWT: ', e);
    return null;
  }

  if (!decoded.exp) {
    console.error('JWT doesn\'t have exp', decoded);
    return null;
  }

  decoded.isExpired = decoded.exp <= (Date.now() / 1000);
  decoded.needsRefresh = (decoded.exp - (BEARER_TOKEN_REFRESH_BEFORE_SEC)) <= (Date.now() / 1000);
  return decoded;
}

export function isEANVrac(ean: string) {
  return ean.startsWith('28') || ean.startsWith('29');
}

export function checkEANArray(ean: string, allowedEANs: string[]) {
  const isVrac = isEANVrac(ean);
  if (isVrac)
    ean = ean.slice(0, 7);

  for (let allowedEAN of allowedEANs) {
    if (isVrac)
      allowedEAN = allowedEAN.slice(0, 7);

    if (ean == allowedEAN)
      return true;
  }

  return false;
}

export function checkEAN(ean: string, allowedEANs: string) {
  return checkEANArray(ean, allowedEANs.split(';'));
}

export async function promptQuantity(): Promise<number | null> {
  let promptResult;
  while ((promptResult = prompt('Introdu cantitatea (doar numere intregi)', '1')) != null) {
    if (/^\d+$/.test(promptResult))
      break;
  }

  return !promptResult ? null : parseInt(promptResult);
}
