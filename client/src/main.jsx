import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter } from 'react-router-dom';
import { queryClient } from './api/queryClient.js';
import './styles.css';
import './index.css';
import './luxury-theme.css';
import './workspace-glass.css';
import './premium-finish.css';
import './valora.css';
import './vip-extras.css';
import './room-view.css';
import './room-showcase.css';
import './chatbot.css';
// Loaded last so the dashboard theme wins over the older workspace layers.
import './workspace-glass.css';
import './workspace-valora.css';
import './invoice.css';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </React.StrictMode>,
);

// Fade out the splash screen from index.html once the app has mounted,
// keeping it up long enough for its intro animation to play, then letting
// the curtain exit finish before it is removed.
const splash = document.getElementById('splash');
if (splash) {
  const minShowMs = 3000;
  setTimeout(() => {
    splash.classList.add('splash-hide');
    setTimeout(() => splash.remove(), 1500);
  }, Math.max(0, minShowMs - performance.now()));
}
