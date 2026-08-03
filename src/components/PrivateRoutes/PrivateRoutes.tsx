import { Navigate, Outlet } from 'react-router';
import { useAtomValue } from 'jotai';

import { decodeBearerToken } from '@/constants';
import * as atoms from '@/atoms';

export function PrivateRoutes() {
  const bearerToken = useAtomValue(atoms.bearerToken);
  
  let authenticated = false;
  if (bearerToken) {
    const decodedBearerToken = decodeBearerToken(bearerToken);
    if (decodedBearerToken && !decodedBearerToken.isExpired)
      authenticated = true;
  }

  if (!authenticated)
    return <Navigate to='/login' />;

  return (
    <Outlet />
  );
}
