import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';
import { ThemeModeProvider } from './theme/ThemeModeProvider';
import { NotificationProvider } from './context/NotificationContext';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <ThemeModeProvider>
      <NotificationProvider>
        <App />
      </NotificationProvider>
    </ThemeModeProvider>
  </React.StrictMode>
);
