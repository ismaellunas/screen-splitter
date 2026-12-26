import React from 'react';
import ReactDOM from 'react-dom/client';
import { App } from '../App';
import { installMockApiIfNeeded } from '../mockApi';
import './globals.css';

// Only installs a mock when window.screenSplit is absent (i.e. previewing in a
// plain browser, outside Electron). Inside the real app, preload already set it.
installMockApiIfNeeded();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
