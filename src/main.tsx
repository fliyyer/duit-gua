import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from './App';
import { AuthProvider } from './context/AuthContext';
import '@fontsource-variable/plus-jakarta-sans';
import './index.css';
import './layout.css';
import { registerSW } from 'virtual:pwa-register';

// Register PWA Service Worker with auto update
registerSW({ immediate: true });

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </React.StrictMode>
);
