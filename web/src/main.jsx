import React from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { LangProvider } from './i18n.jsx';
import { AuthProvider } from './auth.jsx';
import './styles.css';
import { SITE } from './config.js';

// Google Analytics: only loaded when VITE_GA_ID is configured.
if (SITE.gaId) {
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(SITE.gaId)}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() { window.dataLayer.push(arguments); };
  window.gtag('js', new Date());
  window.gtag('config', SITE.gaId);
}
createRoot(document.getElementById('root')).render(
  <React.StrictMode><BrowserRouter basename={import.meta.env.BASE_URL.replace(/\/$/, '')}><LangProvider><AuthProvider><App /></AuthProvider></LangProvider></BrowserRouter></React.StrictMode>
);
