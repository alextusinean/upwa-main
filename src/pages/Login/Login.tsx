import { Box, Button, TextField } from '@mui/material';
import { useNavigate } from 'react-router';
import { useState } from 'react';
import { useAtom, useSetAtom } from 'jotai';

import * as atoms from '@/atoms';
import { FullSizeCentered } from '@/components/styled';
import { Loading } from '@/components';
import * as api from '@/api';
import logo from './logo.png';
import { useInit } from '@/constants';

export function Login() {
  const setBearerToken = useSetAtom(atoms.bearerToken);
  const [refreshToken, setRefreshToken] = useAtom(atoms.refreshToken);
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  useInit(async () => {
    setBearerToken(null);
    if (refreshToken) {
      let loginResponse;
      try {
        loginResponse = await api.refreshToken(refreshToken);
      } catch(e) {
        console.error('Unable to use refresh token: ', e);
      }

      if (loginResponse) {
        setBearerToken(loginResponse.token);
        setRefreshToken(loginResponse.refresh_token);
        navigate('/');
      } else {
        setRefreshToken(null);
        setIsLoading(false);
      }
    } else
      setIsLoading(false);
  });

  if (isLoading)
    return <Loading />;

  return (
    <form style={{ height: '100%' }}>
      <FullSizeCentered sx={{ padding: 5, paddingBottom: 20 }}>
        <img style={{ height: '20%', marginBottom: 50 }} src={logo} />
        <TextField
          autoComplete='username'
          value={username} onChange={e => setUsername(e.target.value)} disabled={isAuthenticating}
          sx={{ marginBottom: 1 }} fullWidth label='Nume utilizator' variant='outlined'
        />
        <TextField
          autoComplete='current-password'
          value={password} onChange={e => setPassword(e.target.value)} disabled={isAuthenticating}
          sx={{ marginBottom: 2 }} fullWidth label='Parola' variant='outlined' type='password'
        />
        <Button
          type='submit'
          variant='contained' disabled={isAuthenticating}
          onClick={async () => {
            setIsAuthenticating(true);
            let loginResponse;
            try {
              loginResponse = await api.login(username, password);
            } catch (e) {
              alert((e as Error).message);
              console.error('Unable to login: ', e);
            }

            if (loginResponse) {
              setBearerToken(loginResponse.token);
              setRefreshToken(loginResponse.refresh_token);
              navigate('/');
            } else
              setIsAuthenticating(false);
          }}
        >
          Autentificare
        </Button>
        {isAuthenticating && (
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', backgroundColor: 'rgba(255, 255, 255, 0.5)', zIndex: 9999 }}>
            <Loading />
          </Box>
        )}
      </FullSizeCentered>
    </form>
  );
}
