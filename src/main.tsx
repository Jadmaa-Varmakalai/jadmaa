import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Recover cleanly from stale dynamic chunk 404s after a new deployment
if (typeof window !== 'undefined') {
  window.addEventListener('vite:preloadError', () => {
    const key = 'jadmaa_chunk_reload';
    if (!sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1');
      window.location.reload();
    }
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
