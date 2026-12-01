import React from 'react';
import {
  Crown,
  Shield,
  Share2,
  TrendingUp,
  UserCheck,
  Coins,
  CheckCircle2,
  ArrowRight,
  Sparkles,
  Layers,
  Database,
  Lock,
  Zap,
  LogIn
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface PortalHubProps {
  onNavigate: (view: 'hub' | 'user' | 'admin' | 'register' | 'login') => void;
  onSelectReferralDemo: (refCode: string) => void;
}

export const PortalHub: React.FC<PortalHubProps> = ({ onNavigate, onSelectReferralDemo }) => {
  const { login, adminLogin } = useAuth();

  const handleQuickUserLogin = async (id: string, pass: string) => {
    const res = await login(id, pass);
    if (res.success) {
      onNavigate('user');
    }
  };

  const handleQuickAdminLogin = async () => {
    const res = await adminLogin('admin', 'adminpassword123');
    if (res.success) {
      onNavigate('admin');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Hero Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-darkbrown-900 via-magizh-900 to-amber-950 text-white p-6 sm:p-10 shadow-2xl border border-amber-900/40">
        <div className="relative z-10 max-w-3xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/20 border border-amber-400/30 text-amber-300 text-xs font-black tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>STANDALONE RELEASE v1.0.0</span>
          </div>

          <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight leading-tight">
            MAGIZH SHOPPING <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-300 via-amber-200 to-yellow-400">
              MG MEMBERSHIP & LEVEL TRACKING
            </span>
          </h1>

          <p className="text-sm sm:text-base text-cream-200 leading-relaxed max-w-2xl">
            A self-contained sales incentive architecture featuring independent Seniority Queues (L1–L7),
            an automated 4-tier referral engine, MG Coin accounting, and retail solvency protection.
          </p>

          {/* Feature Pills */}
          <div className="flex flex-wrap items-center gap-2 pt-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 text-cream-100 text-xs font-bold border border-white/10">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              Member ID: MG00001
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 text-cream-100 text-xs font-bold border border-white/10">
              <Coins className="w-3.5 h-3.5 text-amber-400" />
              Currency: MG Coin
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 text-cream-100 text-xs font-bold border border-white/10">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              L1–L7 Independent Queues
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-white/10 text-cream-100 text-xs font-bold border border-white/10">
              <Database className="w-3.5 h-3.5 text-purple-400" />
              Standalone SQLite Engine
            </span>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
              <Shield className="w-3.5 h-3.5 text-emerald-400" />
              Zero B5 Dependencies
            </span>
          </div>
        </div>

        {/* Decorative background glow */}
        <div className="absolute right-[-10%] top-[-20%] w-96 h-96 bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      </div>

      {/* Quick Launch Cards Grid */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-black text-darkbrown-900 flex items-center gap-2">
            <Zap className="w-5 h-5 text-amber-600" />
            <span>Instant Test Launchpad (1-Click Portals)</span>
          </h2>
          <span className="text-xs font-bold text-gray-500">Click any card to explore</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Card 1: Founder Member MG00001 */}
          <div className="bg-white rounded-3xl border border-cream-300 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center">
                <Crown className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-darkbrown-900">Founder Member</h3>
              <p className="text-xs text-gray-500">
                Log in as Karthik Raja (MG00001). Holds Seniority #1 at Level 1 with 2 active referrals and 5-slot progress.
              </p>
            </div>
            <button
              onClick={() => handleQuickUserLogin('MG00001', 'pass123')}
              className="w-full py-2.5 px-4 rounded-2xl bg-magizh-700 hover:bg-magizh-800 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <span>Launch Portal (MG00001)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Card 2: Active Member MG00002 */}
          <div className="bg-white rounded-3xl border border-cream-300 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center">
                <UserCheck className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-darkbrown-900">Active Member</h3>
              <p className="text-xs text-gray-500">
                Log in as Sathya Kumar (MG00002). Holds Seniority #2 at Level 1, testing Option A vs Option B selections.
              </p>
            </div>
            <button
              onClick={() => handleQuickUserLogin('MG00002', 'pass123')}
              className="w-full py-2.5 px-4 rounded-2xl bg-darkbrown-900 hover:bg-darkbrown-800 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <span>Launch Portal (MG00002)</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Card 3: Admin Console */}
          <div className="bg-white rounded-3xl border border-cream-300 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-700 border border-amber-300 flex items-center justify-center">
                <Shield className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-darkbrown-900">Admin Console</h3>
              <p className="text-xs text-gray-500">
                Super Admin console. 1-click ₹1,100 approvals, Bank UTR payouts, L1–L7 configuration, and Solvency pool.
              </p>
            </div>
            <button
              onClick={handleQuickAdminLogin}
              className="w-full py-2.5 px-4 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <span>Open Admin Console</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Card 4: Test Referral Link */}
          <div className="bg-white rounded-3xl border border-cream-300 p-5 shadow-sm hover:shadow-md transition-all flex flex-col justify-between space-y-4">
            <div className="space-y-2">
              <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-700 border border-blue-200 flex items-center justify-center">
                <Share2 className="w-5 h-5" />
              </div>
              <h3 className="text-base font-black text-darkbrown-900">Referral Join Flow</h3>
              <p className="text-xs text-gray-500">
                Test locked sponsor attribution via /join/MG00001. Automatically triggers the 4-tier commission engine.
              </p>
            </div>
            <button
              onClick={() => onSelectReferralDemo('MG00001')}
              className="w-full py-2.5 px-4 rounded-2xl bg-blue-700 hover:bg-blue-800 text-white font-black text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <span>Test /join/MG00001</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Architecture Verification Overview */}
      <div className="bg-cream-50 rounded-3xl border border-cream-300 p-6 sm:p-8 space-y-4">
        <h3 className="text-base font-black text-darkbrown-900 flex items-center gap-2">
          <Database className="w-5 h-5 text-amber-700" />
          <span>Independent System Architecture Verification</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
          <div className="bg-white p-4 rounded-2xl border border-cream-200 space-y-1">
            <span className="font-bold text-gray-500 uppercase tracking-wider text-[10px]">Database Engine</span>
            <div className="font-mono font-black text-darkbrown-900">Standalone SQLite (sql.js WASM)</div>
            <p className="text-gray-500 text-[11px]">Auto-migrates 12 relational tables. Zero external database configuration needed.</p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-cream-200 space-y-1">
            <span className="font-bold text-gray-500 uppercase tracking-wider text-[10px]">Referral Ceiling</span>
            <div className="font-mono font-black text-darkbrown-900">Strict 4 Tiers (₹20 / ₹30 / ₹50 / ₹100)</div>
            <p className="text-gray-500 text-[11px]">Hard stops at Tier 4. Locked sponsor assignment via /join/:refCode.</p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-cream-200 space-y-1">
            <span className="font-bold text-gray-500 uppercase tracking-wider text-[10px]">Financial Solvency Pool</span>
            <div className="font-mono font-black text-darkbrown-900">40% Net Retail Profit Budget</div>
            <p className="text-gray-500 text-[11px]">Incentives paid strictly from verified retail profit, preventing deficit liabilities.</p>
          </div>
        </div>
      </div>
    </div>
  );
};
