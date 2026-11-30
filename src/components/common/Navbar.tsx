import React from 'react';
import { Crown, Shield, LogOut, ArrowRight, Home, Share2, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface NavbarProps {
  currentView: 'hub' | 'user' | 'admin' | 'register' | 'login';
  onNavigate: (view: 'hub' | 'user' | 'admin' | 'register' | 'login') => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentView, onNavigate }) => {
  const { user, admin, logout, adminLogout } = useAuth();

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-cream-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
        {/* Brand Logo */}
        <div
          onClick={() => onNavigate('hub')}
          className="flex items-center gap-2.5 cursor-pointer select-none"
        >
          <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-magizh-700 to-amber-500 flex items-center justify-center text-white font-black text-xl shadow-md">
            M
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-base font-black text-darkbrown-900 tracking-tight">MAGIZH</span>
              <span className="text-[11px] font-black text-amber-600 uppercase tracking-widest bg-amber-50 px-1.5 py-0.5 rounded-md border border-amber-200">
                MG SYSTEM v1.0
              </span>
            </div>
            <p className="text-[10px] text-gray-500 font-semibold">Membership & Level Tracking</p>
          </div>
        </div>

        {/* Navigation Items */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {/* Home / Hub */}
          <button
            onClick={() => onNavigate('hub')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              currentView === 'hub'
                ? 'bg-cream-200 text-darkbrown-900 font-black'
                : 'text-darkbrown-700 hover:bg-cream-100'
            }`}
          >
            <Home className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Home</span>
          </button>

          {/* User Portal Link */}
          <button
            onClick={() => onNavigate('user')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              currentView === 'user'
                ? 'bg-darkbrown-900 text-white shadow-2xs'
                : 'text-darkbrown-800 hover:bg-cream-100'
            }`}
          >
            <Crown className="w-4 h-4 text-amber-400" />
            <span>User Portal</span>
          </button>

          {/* Admin Console Link */}
          <button
            onClick={() => onNavigate('admin')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 ${
              currentView === 'admin'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'text-darkbrown-800 hover:bg-cream-100'
            }`}
          >
            <Shield className="w-4 h-4 text-amber-500" />
            <span>Admin</span>
          </button>

          {/* Referral Flow Demo Shortcut */}
          <button
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.history.pushState({}, '', '/join/MG00001');
              }
              onNavigate('register');
            }}
            className="hidden md:flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 transition-colors"
            title="Test Referral Link (/join/MG00001)"
          >
            <Share2 className="w-3.5 h-3.5" />
            <span>Referral Demo</span>
          </button>

          {/* User Status / Account Dropdown */}
          {user ? (
            <div className="flex items-center gap-2 pl-2 border-l border-cream-200">
              <div
                onClick={() => onNavigate('user')}
                className="flex items-center gap-1.5 cursor-pointer bg-cream-50 hover:bg-cream-100 px-2.5 py-1 rounded-xl border border-cream-200 transition-colors"
              >
                <div className="w-7 h-7 rounded-lg bg-magizh-700 text-white flex items-center justify-center font-bold text-xs">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-[11px] font-black text-darkbrown-900 leading-tight">{user.name}</div>
                  <div className="text-[10px] font-mono font-bold text-amber-700">{user.member_id}</div>
                </div>
              </div>
              <button
                onClick={logout}
                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                title="Log Out User"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1 pl-2 border-l border-cream-200">
              <button
                onClick={() => onNavigate('login')}
                className="px-2.5 py-1.5 text-xs font-bold text-darkbrown-900 hover:bg-cream-100 rounded-xl transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={() => onNavigate('register')}
                className="px-3 py-1.5 text-xs font-black bg-magizh-700 hover:bg-magizh-800 text-white rounded-xl shadow-2xs transition-colors flex items-center gap-1"
              >
                <span>Join</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {admin && (
            <div className="hidden lg:flex items-center gap-1 bg-amber-50 text-amber-900 text-[10px] font-black px-2 py-1 rounded-lg border border-amber-300">
              <span>Admin Logged In</span>
              <button onClick={adminLogout} className="text-red-600 hover:underline ml-1">
                (Exit)
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
