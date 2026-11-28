import React, { useState } from 'react';
import { LogIn, AlertTriangle, ArrowRight, User, Lock, Sparkles } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface LoginPageProps {
  onSuccess: () => void;
  onSwitchToRegister: () => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({ onSuccess, onSwitchToRegister }) => {
  const { login } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!identifier || !password) {
      setErrorMessage('Please enter your Email or Member ID and password.');
      return;
    }

    setIsLoading(true);
    const result = await login(identifier.trim(), password);
    setIsLoading(false);

    if (result.success) {
      onSuccess();
    } else {
      setErrorMessage(result.error || 'Invalid credentials');
    }
  };

  const handleQuickLogin = async (id: string, pass: string) => {
    setIdentifier(id);
    setPassword(pass);
    setIsLoading(true);
    const result = await login(id, pass);
    setIsLoading(false);
    if (result.success) onSuccess();
    else setErrorMessage(result.error || 'Login failed');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="bg-white rounded-3xl border border-cream-200 shadow-xl p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center mx-auto shadow-2xs">
            <LogIn className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-darkbrown-900 tracking-tight">
            Sign In to MAGIZH
          </h2>
          <p className="text-xs text-gray-500">
            Access your MG Membership, Wallets & Level Tracking
          </p>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-3.5 rounded-2xl bg-red-50 text-red-800 border border-red-200 text-xs font-bold flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-darkbrown-900 mb-1">
              Email or Member ID (e.g. MG00001)
            </label>
            <div className="relative">
              <input
                type="text"
                required
                placeholder="Email or MG00001"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-cream-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
              />
              <User className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-darkbrown-900 mb-1">
              Password
            </label>
            <div className="relative">
              <input
                type="password"
                required
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-cream-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
              />
              <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-2xl bg-darkbrown-900 hover:bg-darkbrown-800 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? <span>Signing In...</span> : <span>Sign In</span>}
          </button>
        </form>

        {/* Quick Demo Accounts */}
        <div className="p-4 rounded-2xl bg-cream-50 border border-cream-200 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-black text-amber-900">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Quick Test Accounts</span>
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            <button
              type="button"
              onClick={() => handleQuickLogin('MG00001', 'pass123')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-cream-100 border border-cream-200 text-left text-xs font-bold text-darkbrown-900 flex items-center justify-between transition-colors"
            >
              <span>MG00001 (Karthik Raja - Founder)</span>
              <span className="text-[10px] text-amber-700 font-mono">1-Click</span>
            </button>
            <button
              type="button"
              onClick={() => handleQuickLogin('MG00002', 'pass123')}
              className="px-3 py-1.5 rounded-xl bg-white hover:bg-cream-100 border border-cream-200 text-left text-xs font-bold text-darkbrown-900 flex items-center justify-between transition-colors"
            >
              <span>MG00002 (Sathya Kumar)</span>
              <span className="text-[10px] text-amber-700 font-mono">1-Click</span>
            </button>
          </div>
        </div>

        {/* Switch to Register */}
        <div className="text-center pt-2 border-t border-cream-200">
          <p className="text-xs text-gray-500">
            Don't have an account?{' '}
            <button
              onClick={onSwitchToRegister}
              className="font-bold text-magizh-700 hover:underline"
            >
              Register here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
