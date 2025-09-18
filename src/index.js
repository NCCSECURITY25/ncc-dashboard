import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import AdminDashboardApp from './App'; // Inayos ko lang ang pangalan para tugma sa App.js
import reportWebVitals from './reportWebVitals';

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(
  <React.StrictMode>
    <AdminDashboardApp />
  </React.StrictMode>
);

reportWebVitals();