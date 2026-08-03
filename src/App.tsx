import { BrowserRouter, Routes, Route } from 'react-router';
import { ErrorBoundary } from 'react-error-boundary';
import { CssBaseline } from '@mui/material';
import { useAtomValue } from 'jotai';

import { AppPanic, BarcodeScanner, PrivateRoutes, SocketManager, TokenRefresher } from '@/components';
import { NotFound, Home, Login, OrderView, Logout } from '@/pages';
import { OrderFinish } from './pages/OrderView';
import * as atoms from './atoms';
import { useEffect, useRef } from 'react';

function App() {
  const barcodeIsScanning = useAtomValue(atoms.barcodeIsScanning);
  
  const flipFlopRef = useRef(false);
  useEffect(() => {
    if (flipFlopRef.current)
      return;

    flipFlopRef.current = true;
    if (!navigator.mediaDevices)
      return;

    navigator.mediaDevices.getUserMedia({ audio: false, video: true })
      .then(stream => {
        for (const track of stream.getTracks()) {
          track.stop();
        }
      })
      .catch(() => {

      });
  }, []);

  return (
    <ErrorBoundary FallbackComponent={AppPanic}>
      <>
        <CssBaseline />
        <BrowserRouter>
          <Routes>
            <Route
              path='/login'
              element={<Login />}
            />
            <Route element={<PrivateRoutes />}>
              <Route
                path='/logout'
                element={<Logout />}
              />
              <Route element={<TokenRefresher />}>
                <Route element={<SocketManager />}>
                  <Route
                    path='/'
                    element={<Home />}
                  />
                  <Route
                    path='/orders/:id'
                    element={<OrderView />}
                  />
                  <Route
                    path='/orders/:id/finish'
                    element={<OrderFinish />}
                  />
                </Route>
              </Route>
            </Route>
            <Route
              path='*'
              element={<NotFound />}
            />
          </Routes>
        </BrowserRouter>
        {barcodeIsScanning && <BarcodeScanner />}
      </>
    </ErrorBoundary>
  );
}

export default App;
