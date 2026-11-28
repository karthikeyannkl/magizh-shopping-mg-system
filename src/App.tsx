import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/common/Navbar';
import { UnifiedUserPortal } from './components/user/UnifiedUserPortal';
import { AdminPanel } from './components/admin/AdminPanel';
import { AdminLogin } from './components/admin/AdminLogin';
import { LoginPage } from './components/auth/LoginPage';
import { RegisterPage } from './components/auth/RegisterPage';

export function App() {
  const { user, admin } = useAuth();
  const [currentView, setCurrentView] = useState<'user' | 'admin' | 'register' | 'login'>('user');
  const [detectedSponsorId, setDetectedSponsorId] = useState<string | undefined>(undefined);

  // Parse URL on load (e.g. /join/MG00001, /join?ref=MG00001, /admin, /user)
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const pathname = window.location.pathname.toLowerCase();
    const searchParams = new URLSearchParams(window.location.search);
    const refParam = searchParams.get('ref') || searchParams.get('sponsor');

    // Handle Referral Link: /join/:refCode or /join?ref=...
    if (pathname.startsWith('/join') || refParam) {
      let code = refParam;
      if (!code && pathname.startsWith('/join/')) {
        const parts = window.location.pathname.split('/');
        if (parts.length >= 3 && parts[2]) {
          code = parts[2];
        }
      }

      if (code) {
        const cleanCode = code.trim().toUpperCase();
        setDetectedSponsorId(cleanCode);
        try {
          sessionStorage.setItem('pending_sponsor_id', cleanCode);
        } catch (_) {}
        setCurrentView('register');
        return;
      }
    }

    // Check stored pending sponsor if navigating to register
    try {
      const storedSponsor = sessionStorage.getItem('pending_sponsor_id');
      if (storedSponsor) {
        setDetectedSponsorId(storedSponsor);
      }
    } catch (_) {}

    // Handle /admin
    if (pathname.startsWith('/admin')) {
      setCurrentView('admin');
      return;
    }

    // Handle /login and /register
    if (pathname.startsWith('/login')) {
      setCurrentView('login');
      return;
    }
    if (pathname.startsWith('/register')) {
      setCurrentView('register');
      return;
    }

    // Default to user view
    setCurrentView('user');
  }, []);

  const handleNavigate = (view: 'user' | 'admin' | 'register' | 'login') => {
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      const newPath =
        view === 'admin'
          ? '/admin'
          : view === 'register'
          ? '/register'
          : view === 'login'
          ? '/login'
          : '/user';
      window.history.pushState({}, '', newPath);
    }
  };

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col font-sans selection:bg-magizh-100 selection:text-magizh-900">
      {/* Top Navigation */}
      <Navbar currentView={currentView} onNavigate={handleNavigate} />

      {/* Main View Switching */}
      <div className="flex-1">
        {currentView === 'admin' ? (
          admin ? (
            <AdminPanel />
          ) : (
            <AdminLogin onSuccess={() => setCurrentView('admin')} />
          )
        ) : currentView === 'register' ? (
          <RegisterPage
            initialSponsorId={detectedSponsorId}
            onSuccess={() => handleNavigate('user')}
            onSwitchToLogin={() => handleNavigate('login')}
          />
        ) : currentView === 'login' ? (
          <LoginPage
            onSuccess={() => handleNavigate('user')}
            onSwitchToRegister={() => handleNavigate('register')}
          />
        ) : (
          user ? (
            <UnifiedUserPortal />
          ) : (
            <LoginPage
              onSuccess={() => handleNavigate('user')}
              onSwitchToRegister={() => handleNavigate('register')}
            />
          )
        )}
      </div>
    </div>
  );
}

export default App;
