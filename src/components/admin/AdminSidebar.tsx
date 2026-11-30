import React from 'react';
import {
  LayoutDashboard,
  Crown,
  Users,
  TrendingUp,
  CreditCard,
  Layers,
  Share2,
  PieChart,
  Coins,
  History,
  Settings,
  X,
  ShieldCheck
} from 'lucide-react';

export type AdminTab =
  | 'dashboard'
  | 'approvals'
  | 'members'
  | 'leveltracking'
  | 'payouts'
  | 'levels'
  | 'referrals'
  | 'solvency'
  | 'wallets'
  | 'audit'
  | 'settings';

interface AdminSidebarProps {
  activeTab: AdminTab;
  onSelectTab: (tab: AdminTab) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  pendingApprovalsCount?: number;
  pendingPayoutsCount?: number;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  activeTab,
  onSelectTab,
  isOpenMobile,
  onCloseMobile,
  pendingApprovalsCount = 0,
  pendingPayoutsCount = 0
}) => {
  const menuItems = [
    {
      id: 'dashboard' as AdminTab,
      label: 'Dashboard Overview',
      icon: LayoutDashboard,
      badge: undefined
    },
    {
      id: 'approvals' as AdminTab,
      label: 'Membership Approvals',
      icon: Crown,
      badge: pendingApprovalsCount > 0 ? String(pendingApprovalsCount) : undefined,
      badgeColor: 'bg-red-500 text-white animate-pulse'
    },
    {
      id: 'members' as AdminTab,
      label: 'Member Management',
      icon: Users,
      badge: undefined
    },
    {
      id: 'leveltracking' as AdminTab,
      label: 'MG Level Tracking & Queues',
      icon: TrendingUp,
      badge: 'L1–L7',
      badgeColor: 'bg-amber-600 text-white'
    },
    {
      id: 'payouts' as AdminTab,
      label: 'Incentive Payouts & UTR',
      icon: CreditCard,
      badge: pendingPayoutsCount > 0 ? String(pendingPayoutsCount) : undefined,
      badgeColor: 'bg-red-500 text-white'
    },
    {
      id: 'levels' as AdminTab,
      label: 'Level Rules & Config',
      icon: Layers,
      badge: undefined
    },
    {
      id: 'referrals' as AdminTab,
      label: 'Referral Network & Tracking',
      icon: Share2,
      badge: '7 Reports',
      badgeColor: 'bg-purple-600 text-white'
    },
    {
      id: 'solvency' as AdminTab,
      label: 'Retail Solvency Accounting',
      icon: PieChart,
      badge: '100%',
      badgeColor: 'bg-emerald-600 text-white'
    },
    {
      id: 'wallets' as AdminTab,
      label: 'MG Coin & Wallet Adjustments',
      icon: Coins,
      badge: undefined
    },
    {
      id: 'audit' as AdminTab,
      label: 'Audit History Logs',
      icon: History,
      badge: undefined
    },
    {
      id: 'settings' as AdminTab,
      label: 'Payment & Bank Settings',
      icon: Settings,
      badge: undefined
    }
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-darkbrown-900 text-cream-100 flex flex-col shadow-2xl transition-transform duration-300 ease-in-out lg:static lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand Header */}
        <div className="p-4 border-b border-darkbrown-800 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-amber-600 to-amber-500 flex items-center justify-center text-white font-black shadow-md">
              M
            </div>
            <div>
              <h2 className="text-xs font-black text-white tracking-wide uppercase">Magizh Admin</h2>
              <p className="text-[10px] text-amber-400 font-semibold">MG Management Console</p>
            </div>
          </div>
          <button
            onClick={onCloseMobile}
            className="lg:hidden p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-darkbrown-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Menu Items */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition-all ${
                  isActive
                    ? 'bg-amber-600 text-white shadow-md'
                    : 'text-cream-300 hover:bg-darkbrown-800 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-amber-400'}`} />
                  <span>{item.label}</span>
                </div>
                {item.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-black ${
                      item.badgeColor || 'bg-white/20 text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Footer info */}
        <div className="p-4 border-t border-darkbrown-800 text-[10px] text-gray-400 flex items-center justify-between">
          <span>MG System v1.0.0</span>
          <span className="text-emerald-400 font-bold">🟢 Live</span>
        </div>
      </aside>
    </>
  );
};
