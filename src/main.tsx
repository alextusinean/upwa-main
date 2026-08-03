import * as Sentry from '@sentry/react';

import './index.css';

// `root` contains the main dependencies and providers of the base app
//  - React, ReactDom, Jotai, ThemeProvider, etc.)
// App contains the main structure of the base app

// These are the two main chunks that are used to render the core structure of the app
// Importing them with Promise.all (by using HTTP/2/3 multiplexing) we can load them in parallel
// and achieve the best possible performance

Sentry.init({
  environment: import.meta.env.MODE,
  dsn: 'DNS_URL',
  sendDefaultPii: true,
  integrations: [
    Sentry.consoleLoggingIntegration({ levels: ['log', 'warn', 'error'] }),
    Sentry.replayIntegration({ maskAllInputs: false, maskAllText: false, blockAllMedia: false }),
    Sentry.browserTracingIntegration(),
    Sentry.browserProfilingIntegration()
  ],
  enableLogs: true,
  
  replaysSessionSampleRate: 1.0,
  replaysOnErrorSampleRate: 1.0,

  tracesSampleRate: 1.0,
  tracePropagationTargets: ['TRACE_PROPAGATION_TARGETS'],
  profileSessionSampleRate: 1.0
});

Promise.all([import('@/root'), import('@/App')]).then(([{ default: render }, { default: App }]) => {
  render(App);
});
