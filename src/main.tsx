import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

// Ignore external browser-extension message-passing noise inside preview iframes
const isExtensionMessagingError = (reason: unknown): boolean => {
  const msg =
    typeof reason === 'string'
      ? reason
      : reason instanceof Error
        ? reason.message
        : typeof reason === 'object' && reason !== null && 'message' in reason
          ? String((reason as {message: unknown}).message)
          : '';
  return msg.includes('Could not establish connection. Receiving end does not exist.');
};

window.addEventListener(
  'unhandledrejection',
  (event) => {
    if (isExtensionMessagingError(event.reason)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true
);

window.addEventListener(
  'error',
  (event) => {
    if (isExtensionMessagingError(event.error ?? event.message)) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  },
  true
);

createRoot(document.getElementById('root')!).render(<App />);
