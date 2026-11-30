import React, { useState, useEffect } from 'react';
import { useAuth } from './context/AuthContext';
import { Navbar } from './components/common/Navbar';
import { PortalHub } from './components/home/PortalHub';
import { UnifiedUserPortal } from './components/user/UnifiedUserPortal';
import { AdminPanel } from './components/admin/AdminPanel';
import { AdminLogin } from './components/admin/AdminLogin';
import { LoginPage } from './components/auth/LoginPage';
import { RegisterPage } from './components/auth/RegisterPage';

export function App() {
  const { user, admin } = useAuth();
  const [currentView, setCurrentView] = useState<'hub' | 'user' | 'admin' | 'register' | 'login'>('hub');
  const [detectedSponsorId, setDetectedSponsorId] = useState<string | undefined>(undefined);

  // Parse URL on initial load and browser back/forward navigation
  useEffect(() => {
    if (typeof window === 'undefined') return;

    const parseRoute = () => {
      const pathname = window.location.pathname.toLowerCase();
      const searchParams = new URLSearchParams(window.location.search);
      const refParam = searchParams.get('ref') || searchParams.get('sponsor');

      // 1. Referral Link: /join/:refCode or /join?ref=...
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

      // 2. Admin Console: /admin
      if (pathname.startsWith('/admin')) {
        setCurrentView('admin');
        return;
      }

      // 3. User Portal: /user
      if (pathname.startsWith('/user')) {
        setCurrentView('user');
        return;
      }

      // 4. Auth: /login, /register
      if (pathname.startsWith('/login')) {
        setCurrentView('login');
        return;
      }
      if (pathname.startsWith('/register')) {
        setCurrentView('register');
        return;
      }

      // Default root path /
      setCurrentView('hub');
    };

    parseRoute();
    window.addEventListener('popstate', parseRoute);
    return () => window.removeEventListener('popstate', parseRoute);
  }, []);

  const handleNavigate = (view: 'hub' | 'user' | 'admin' | 'register' | 'login') => {
    setCurrentView(view);
    if (typeof window !== 'undefined') {
      const newPath =
        view === 'admin'
          ? '/admin'
          : view === 'user'
          ? '/user'
          : view === 'register'
          ? '/register'
          : view === 'login'
          ? '/login'
          : '/';
      window.history.pushState({}, '', newPath);
    }
  };

  const handleSelectReferralDemo = (refCode: string) => {
    setDetectedSponsorId(refCode);
    try {
      sessionStorage.setItem('pending_sponsor_id', refCode);
    } catch (_) {}
    if (typeof window !== 'undefined') {
      window.history.pushState({}, '', `/join/${refCode}`);
    }
    setCurrentView('register');
  };

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col font-sans selection:bg-magizh-100 selection:text-magizh-900">
      {/* Top Header Navbar */}
      <Navbar currentView={currentView} onNavigate={handleNavigate} />

      {/* Main View Area */}
      <main className="flex-1">
        {currentView === 'hub' ? (
          <PortalHub
            onNavigate={handleNavigate}
            onSelectReferralDemo={handleSelectReferralDemo}
          />
        ) : currentView === 'admin' ? (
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
            <div className="max-w-md mx-auto px-4 py-8">
              <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 text-xs font-bold text-amber-900 mb-4 text-center">
                Please Sign In or choose a 1-Click Quick Account below to view the User Portal:
              </div>
              <LoginPage
                onSuccess={() => handleNavigate('user')}
                onSwitchToRegister={() => handleNavigate('register')}
              />
            </div>
          )
        )}
      </main>
    </div>
  );
}

export default App;
