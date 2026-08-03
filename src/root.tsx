import { ComponentType, StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { Provider as JotaiProvider } from 'jotai';

import ThemeProvider from '@/theme/Provider';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

declare const __APP_VERSION__: string;

const w = `alex@tusinean.ro alex@tusinean.ro alex@tusinean.ro alex@tusinean.ro v${__APP_VERSION__} alex@tusinean.ro alex@tusinean.ro alex@tusinean.ro alex@tusinean.ro`;
document.getElementById('root-w1')!.innerText = w;
document.getElementById('root-w2')!.innerText = w;

const container = document.getElementById('root') as HTMLElement;
const root = createRoot(container);

const queryClient = new QueryClient();

function render(App: ComponentType) {
  root.render(
    <StrictMode>
      <JotaiProvider>
        <ThemeProvider>
          <QueryClientProvider client={queryClient}>
            <App />
          </QueryClientProvider>
        </ThemeProvider>
      </JotaiProvider>
    </StrictMode>,
  );
}

export default render;
