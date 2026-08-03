import { useNavigate } from 'react-router';
import { useAtom, useSetAtom } from 'jotai';

import { decodeBearerToken, useInit } from '@/constants';
import { Loading } from '@/components';
import * as atoms from '@/atoms';
import * as api from '@/api';

export function Logout() {
  const [bearerToken, setBearerToken] = useAtom(atoms.bearerToken);
  const setRefreshToken = useSetAtom(atoms.refreshToken);
  const navigate = useNavigate();

  useInit(() => {
    const logout = async () => {
      if (bearerToken) {
        const decodedBearerToken = decodeBearerToken(bearerToken);
        if (decodedBearerToken && !decodedBearerToken.isExpired) {
          let loggedOut = false;
          try {
            await api.logout(bearerToken);
            loggedOut = true;
          } catch (e) {
            if (e instanceof api.ShouldReauthenticateError)
              loggedOut = true;

            console.error('Failed logging out: ', e);
          }

          let shouldRetry;
          if (!loggedOut)
            shouldRetry = confirm('Nu s-a putut deloga. Reincerc?');

          if (loggedOut || !shouldRetry) {
            setBearerToken(null);
            setRefreshToken(null);
            navigate('/login');
          } else
            logout();
        }
      }
    };

    logout();
  });

  return <Loading />;
}
