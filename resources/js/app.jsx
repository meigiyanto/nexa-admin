import React from 'react';
import { createRoot } from 'react-dom/client';
import Dashboard from './pages/Dashboard';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import PasswordResetPage from './pages/PasswordResetPage';
import './bootstrap';
import { I18nProvider } from './i18n';

const currentPath = window.location.pathname.replace(/\/+$/, '') || '/';
const application = currentPath === '/login' ? <LoginPage />
    : currentPath === '/forgot-password' ? <ForgotPasswordPage />
    : currentPath.startsWith('/reset-password/') ? <PasswordResetPage />
    : <Dashboard />;

createRoot(document.getElementById('app')).render(
    <React.StrictMode>
        <I18nProvider>{application}</I18nProvider>
    </React.StrictMode>
);
