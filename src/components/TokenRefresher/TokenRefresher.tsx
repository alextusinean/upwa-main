import { Outlet, useNavigate } from 'react-router';
import { useEffect, useRef, useState } from 'react';
import { useAtom } from 'jotai';

import { decodeBearerToken, TOKEN_REFRESHER_INTERVAL_MS } from '@/constants';
import * as atoms from '@/atoms';
import * as api from '@/api';

let lastRefreshedAt = 0;

export function TokenRefresher() {
  const [bearerToken, setBearerToken] = useAtom(atoms.bearerToken);
  const [refreshToken, setRefreshToken] = useAtom(atoms.refreshToken);
  const [errorTrigger, setErrorTrigger] = useState<string | null>(null);
  const isRefreshingRef = useRef(false);
  const navigate = useNavigate();

  if (errorTrigger)
    throw new Error(errorTrigger);

  useEffect(() => {
    const checkToken = async () => {
      if (!bearerToken || !refreshToken) {
        navigate('/login');
        return;
      }

      const decodedBearerToken = decodeBearerToken(bearerToken);
      if (decodedBearerToken && !decodedBearerToken.needsRefresh)
        return;

      let loginResponse;
      let shouldReauthenticate = false;
      try {
        loginResponse = await api.refreshToken(refreshToken);
      } catch (e) {
        console.error('TokenRefresher failed: ', e);
        if (e instanceof api.ShouldReauthenticateError)
          shouldReauthenticate = true;
        else
          alert('Autentificare esuata: ' + (e as Error).message);
      }

      if (shouldReauthenticate) {
        setRefreshToken(null);
        navigate('/login');
      } else if (loginResponse) {
        const decodedBearerToken = decodeBearerToken(loginResponse.token);
        if (decodedBearerToken && decodedBearerToken.needsRefresh) {
          console.error('Server gave bearer token that needs refreshing', decodedBearerToken);
          setErrorTrigger('Server gave bearer token that needs refreshing');
        } else {
          setBearerToken(loginResponse.token);
          setRefreshToken(loginResponse.refresh_token);
        }
      }
    };
    const intervalFn = async () => {
      if (isRefreshingRef.current || (Date.now() - lastRefreshedAt) < (TOKEN_REFRESHER_INTERVAL_MS / 4))
        return;

      isRefreshingRef.current = true;
      try {
        await checkToken();
      } catch (e) {
        console.error('TokenRefresher failed: ', e);
      }

      lastRefreshedAt = Date.now();
      isRefreshingRef.current = false;
    };
    const interval = setInterval(intervalFn, TOKEN_REFRESHER_INTERVAL_MS);
    intervalFn();

    return () => clearInterval(interval);
  });

  return <Outlet />;
}
