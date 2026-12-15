import './ui/swalTheme'; // first: themes every SweetAlert before other modules create mixins
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import ErrorBoundary from './ui/ErrorBoundary';
import './styles/effects.css';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <ErrorBoundary onHome={() => { window.location.href = '/'; }}>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);
