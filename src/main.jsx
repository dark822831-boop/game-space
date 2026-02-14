import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

const forwardToServer = (payload) => {
  try {
    fetch('/__client-log', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch (_) {}
};

const stringifyArgs = (args) => {
  return args
    .map((a) => {
      if (a instanceof Error) return a.stack || a.message || String(a);
      if (typeof a === 'string') return a;
      try {
        return JSON.stringify(a);
      } catch {
        return String(a);
      }
    })
    .join(' ');
};

(['log', 'warn', 'error']).forEach((level) => {
  const original = console[level];
  console[level] = (...args) => {
    try {
      forwardToServer({
        level,
        message: stringifyArgs(args),
        url: window.location.href,
      });
    } catch (_) {}
    return original.apply(console, args);
  };
});

window.addEventListener('error', (event) => {
  forwardToServer({
    level: 'pageerror',
    message: event.message || 'window.error',
    stack: event.error?.stack || '',
    url: window.location.href,
  });
});

window.addEventListener('unhandledrejection', (event) => {
  const reason = event.reason;
  forwardToServer({
    level: 'unhandledrejection',
    message:
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
          ? reason
          : 'unhandledrejection',
    stack: reason instanceof Error ? reason.stack || '' : '',
    url: window.location.href,
  });
});

async function bootstrap() {
  const moduleImports = import.meta.glob('./modules/**/index.ts');
  await Promise.all(Object.values(moduleImports).map((importFn) => importFn()));

  ReactDOM.createRoot(document.getElementById('root')).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>
  );
}

bootstrap();