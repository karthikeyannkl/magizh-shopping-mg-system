import React, { useState, useEffect } from 'react';
import {
  AdminSidebar,
  AdminTab
} from './AdminSidebar';
import {
  LayoutDashboard,
  Crown,
  Users,
  TrendingUp,
  CreditCard,
  Layers,
  PieChart,
  Coins,
  History,
  Settings,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Search,
  Check,
  X,
  Plus,
  Edit,
  DollarSign,
  ShieldCheck,
  Building,
  Menu
} from 'lucide-react';
import {
  MembershipApplication,
  WithdrawalRequest,
  MembershipLevel,
  SolvencyOverview,
  PaymentConfig,
  UserProfile
} from '../../types';

export const AdminPanel: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AdminTab>(() => {
    if (typeof window !== 'undefined') {
      const param = new URLSearchParams(window.location.search).get('tab');
      if (param && ['dashboard', 'approvals', 'members', 'leveltracking', 'payouts', 'levels', 'solvency', 'wallets', 'audit', 'settings'].includes(param)) {
        return param as AdminTab;
      }
    }
    return 'dashboard';
  });

  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  // Stats
  const [stats, setStats] = useState<any>(null);
  const [applications, setApplications] = useState<MembershipApplication[]>([]);
  const [appFilter, setAppFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('PENDING');
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [memberSearch, setMemberSearch] = useState('');
  const [withdrawals, setWithdrawals] = useState<WithdrawalRequest[]>([]);
  const [levels, setLevels] = useState<MembershipLevel[]>([]);
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [queueMembers, setQueueMembers] = useState<any[]>([]);
  const [queueSlots, setQueueSlots] = useState<any[]>([]);
  const [solvency, setSolvency] = useState<SolvencyOverview | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [paymentConfig, setPaymentConfig] = useState<PaymentConfig | null>(null);

  // Modals
  const [payoutModalReq, setPayoutModalReq] = useState<WithdrawalRequest | null>(null);
  const [payoutUtr, setPayoutUtr] = useState('');
  const [payoutRemarks, setPayoutRemarks] = useState('');
  const [isSubmittingPayout, setIsSubmittingPayout] = useState(false);

  const [editingLevel, setEditingLevel] = useState<MembershipLevel | null>(null);
  const [isAddingLevel, setIsAddingLevel] = useState(false);
  const [levelFormData, setLevelFormData] = useState({
    level_number: 8,
    name: 'Level 8',
    upgrade_amount: 100000,
    required_qualifying_count: 5,
    max_slots_per_member: 5,
    incentive_amount_per_slot: 40000,
    referral_qualification_required: 3,
    reason: ''
  });

  // Wallet adjustment modal
  const [adjMemberId, setAdjMemberId] = useState('');
  const [adjWalletType, setAdjWalletType] = useState<'SHOPPING_CASH' | 'MG_COIN' | 'WITHDRAWAL_CASH'>('MG_COIN');
  const [adjType, setAdjType] = useState<'CREDIT' | 'DEBIT'>('CREDIT');
  const [adjAmount, setAdjAmount] = useState('');
  const [adjDescription, setAdjDescription] = useState('');

  const handleSelectTab = (tab: AdminTab) => {
    setActiveTab(tab);
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      url.searchParams.set('tab', tab);
      window.history.replaceState({}, '', url.toString());
    }
  };

  const fetchDashboardStats = async () => {
    try {
      const res = await fetch('/api/admin/dashboard-stats');
      const data = await res.json();
      if (data.success && data.stats) {
        setStats(data.stats);
        if (data.stats.solvency) setSolvency(data.stats.solvency);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchApplications = async () => {
    try {
      const res = await fetch(`/api/admin/applications?status=${appFilter}`);
      const data = await res.json();
      if (data.success) setApplications(data.applications || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMembers = async () => {
    try {
      const res = await fetch('/api/admin/members');
      const data = await res.json();
      if (data.success) setMembers(data.members || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchWithdrawals = async () => {
    try {
      const res = await fetch('/api/admin/withdrawals');
      const data = await res.json();
      if (data.success) setWithdrawals(data.requests || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchLevels = async () => {
    try {
      const res = await fetch('/api/seniority/levels');
      const data = await res.json();
      if (data.success) setLevels(data.levels || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchQueueData = async (lvl: number) => {
    try {
      const res = await fetch(`/api/admin/queue/${lvl}`);
      const data = await res.json();
      if (data.success) {
        setQueueMembers(data.queue || []);
        setQueueSlots(data.slots || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch('/api/admin/audit-logs');
      const data = await res.json();
      if (data.success) setAuditLogs(data.logs || []);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchPaymentConfig = async () => {
    try {
      const res = await fetch('/api/membership/payment-config');
      const data = await res.json();
      if (data.success) setPaymentConfig(data.config);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchDashboardStats();
    fetchLevels();
    fetchApplications();
    fetchWithdrawals();
    fetchPaymentConfig();
  }, []);

  useEffect(() => {
    if (activeTab === 'dashboard') fetchDashboardStats();
    else if (activeTab === 'approvals') fetchApplications();
    else if (activeTab === 'members') fetchMembers();
    else if (activeTab === 'leveltracking') fetchQueueData(selectedLevel);
    else if (activeTab === 'payouts') fetchWithdrawals();
    else if (activeTab === 'levels') fetchLevels();
    else if (activeTab === 'audit') fetchAuditLogs();
    else if (activeTab === 'settings') fetchPaymentConfig();
  }, [activeTab, selectedLevel, appFilter]);

  // Actions
  const handleApproveApp = async (id: number) => {
    try {
      const res = await fetch(`/api/admin/applications/${id}/approve`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-id': 'Admin' },
        body: JSON.stringify({ notes: 'Approved via Admin Panel' })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ text: `Application ${data.result.applicationCode} approved! Member ${data.result.memberId} is now Active (Seniority #${data.result.seniorityNumber}).`, type: 'success' });
        fetchApplications();
        fetchDashboardStats();
      } else {
        setStatusMessage({ text: data.error || 'Approval failed', type: 'error' });
      }
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Error', type: 'error' });
    }
  };

  const handleRejectApp = async (id: number) => {
    const reason = prompt('Enter rejection reason:') || 'Invalid payment proof';
    try {
      const res = await fetch(`/api/admin/applications/${id}/reject`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-id': 'Admin' },
        body: JSON.stringify({ reason })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ text: 'Application rejected.', type: 'success' });
        fetchApplications();
        fetchDashboardStats();
      }
    } catch (err: any) {
      setStatusMessage({ text: err.message, type: 'error' });
    }
  };

  const handleRecordPayout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payoutModalReq || !payoutUtr.trim()) return;
    setIsSubmittingPayout(true);
    try {
      const res = await fetch('/api/admin/withdrawals/pay', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-id': 'Admin' },
        body: JSON.stringify({
          requestCode: payoutModalReq.request_code,
          utr: payoutUtr.trim(),
          remarks: payoutRemarks.trim() || 'Bank transfer completed'
        })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ text: `Payout confirmed! UTR: ${payoutUtr}`, type: 'success' });
        setPayoutModalReq(null);
        setPayoutUtr('');
        setPayoutRemarks('');
        fetchWithdrawals();
        fetchDashboardStats();
      } else {
        setStatusMessage({ text: data.error || 'Failed', type: 'error' });
      }
    } catch (err: any) {
      setStatusMessage({ text: err.message, type: 'error' });
    } finally {
      setIsSubmittingPayout(false);
    }
  };

  const handleSaveLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingLevel) {
        const res = await fetch(`/api/admin/level/${editingLevel.level_number}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json', 'x-admin-id': 'Admin' },
          body: JSON.stringify(levelFormData)
        });
        const data = await res.json();
        if (data.success) {
          setStatusMessage({ text: `Level ${editingLevel.level_number} updated.`, type: 'success' });
          setEditingLevel(null);
          fetchLevels();
        }
      } else if (isAddingLevel) {
        const res = await fetch('/api/admin/level', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-admin-id': 'Admin' },
          body: JSON.stringify(levelFormData)
        });
        const data = await res.json();
        if (data.success) {
          setStatusMessage({ text: `Level ${levelFormData.level_number} created.`, type: 'success' });
          setIsAddingLevel(false);
          fetchLevels();
        }
      }
    } catch (err: any) {
      setStatusMessage({ text: err.message, type: 'error' });
    }
  };

  const handleAdjustWallet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjMemberId || !adjAmount) return;
    try {
      const res = await fetch('/api/admin/wallet/adjust', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-id': 'Admin' },
        body: JSON.stringify({
          memberId: adjMemberId.trim(),
          walletType: adjWalletType,
          type: adjType,
          amount: Number(adjAmount),
          description: adjDescription.trim() || 'Admin manual balance adjustment'
        })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ text: `Wallet adjusted successfully for ${adjMemberId}!`, type: 'success' });
        setAdjAmount('');
        setAdjDescription('');
      } else {
        setStatusMessage({ text: data.error || 'Failed', type: 'error' });
      }
    } catch (err: any) {
      setStatusMessage({ text: err.message, type: 'error' });
    }
  };

  const pendingApprovalsCount = applications.filter(a => a.status === 'PENDING').length;
  const pendingPayoutsCount = withdrawals.filter(w => w.cash_paid_status === 'UNPAID').length;

  return (
    <div className="min-h-screen bg-cream-100 flex flex-col lg:flex-row">
      {/* SIDEBAR NAVIGATION */}
      <AdminSidebar
        activeTab={activeTab}
        onSelectTab={handleSelectTab}
        isOpenMobile={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        pendingApprovalsCount={pendingApprovalsCount}
        pendingPayoutsCount={pendingPayoutsCount}
      />

      {/* MAIN ADMIN CONTENT AREA */}
      <main className="flex-1 p-4 sm:p-6 lg:p-8 space-y-6 overflow-y-auto">
        {/* Mobile Header Toggle */}
        <div className="lg:hidden flex items-center justify-between bg-white p-4 rounded-2xl border border-cream-200 shadow-2xs">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setIsMobileSidebarOpen(true)}
              className="p-2 rounded-xl bg-cream-100 text-darkbrown-900"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs font-black uppercase text-darkbrown-900">Admin Console</span>
          </div>
          <span className="font-mono text-xs font-black text-amber-700 uppercase">{activeTab}</span>
        </div>

        {/* Status Message */}
        {statusMessage && (
          <div
            className={`p-4 rounded-2xl flex items-center justify-between text-xs font-bold ${
              statusMessage.type === 'success'
                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                : 'bg-red-50 text-red-800 border border-red-200'
            }`}
          >
            <div className="flex items-center gap-2">
              {statusMessage.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-red-600" />
              )}
              <span>{statusMessage.text}</span>
            </div>
            <button onClick={() => setStatusMessage(null)}>
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* TAB 1: DASHBOARD */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="bg-gradient-to-r from-darkbrown-900 via-darkbrown-800 to-amber-950 p-6 rounded-3xl text-white shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4 border border-amber-600/30">
              <div>
                <h1 className="text-xl md:text-2xl font-black text-white">Magizh Admin Master Dashboard</h1>
                <p className="text-xs text-cream-200 mt-1">Real-time overview of MG Memberships, Seniority Queues & Solvency Pool</p>
              </div>
              <div className="px-4 py-2 rounded-2xl bg-emerald-950 border border-emerald-500/40 text-center">
                <span className="text-[10px] text-emerald-300 uppercase tracking-widest block font-bold">Solvency Status</span>
                <span className="text-sm font-black text-emerald-200">🟢 100% Fully Solvent</span>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-cream-200 shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Total Members</span>
                <span className="text-2xl font-black text-darkbrown-900 mt-1 block">{stats?.totalMembers || 0}</span>
                <span className="text-[10px] text-emerald-700 font-bold block mt-1">{stats?.activeMembers || 0} Active Level 1+</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-cream-200 shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Pending Approvals</span>
                <span className="text-2xl font-black text-amber-700 mt-1 block">{stats?.pendingApplications || 0}</span>
                <span className="text-[10px] text-gray-400 block mt-1">₹1,100 Payments</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-cream-200 shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Pending Payouts</span>
                <span className="text-2xl font-black text-red-600 mt-1 block">{stats?.pendingWithdrawals || 0}</span>
                <span className="text-[10px] text-gray-400 block mt-1">Awaiting Bank UTR</span>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-cream-200 shadow-2xs">
                <span className="text-[10px] font-bold text-gray-500 uppercase">Incentive Budget Pool</span>
                <span className="text-2xl font-black text-emerald-700 mt-1 block">
                  ₹{(solvency?.salesIncentiveBudgetPool || 0).toLocaleString()}
                </span>
                <span className="text-[10px] text-emerald-600 font-bold block mt-1">40% Net Retail Profit</span>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: MEMBERSHIP APPROVALS */}
        {activeTab === 'approvals' && (
          <div className="bg-white rounded-3xl border border-cream-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cream-200 pb-4">
              <div>
                <h3 className="text-base font-black text-darkbrown-900">Membership Activation Approvals</h3>
                <p className="text-xs text-gray-500">Verify member ₹1,100 payment proof, assign sequential Seniority # and trigger 4-tier commissions.</p>
              </div>
              <div className="flex items-center gap-1 bg-cream-100 p-1 rounded-2xl self-start">
                {(['PENDING', 'APPROVED', 'REJECTED', 'ALL'] as const).map(f => (
                  <button
                    key={f}
                    onClick={() => setAppFilter(f)}
                    className={`px-3 py-1 rounded-xl text-xs font-bold ${
                      appFilter === f ? 'bg-white text-darkbrown-900 shadow-2xs' : 'text-gray-500'
                    }`}
                  >
                    {f}
                  </button>
                ))}
              </div>
            </div>

            {applications.length === 0 ? (
              <div className="p-8 text-center text-gray-400">
                <Crown className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                <p className="text-xs font-bold">No applications matching filter.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-cream-100 text-darkbrown-900 font-black border-b border-cream-200">
                    <tr>
                      <th className="p-3">App Code</th>
                      <th className="p-3">Member ID / Name</th>
                      <th className="p-3">Sponsor ID</th>
                      <th className="p-3">Bank UTR</th>
                      <th className="p-3">Status</th>
                      <th className="p-3">Submitted</th>
                      <th className="p-3">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cream-100">
                    {applications.map(app => (
                      <tr key={app.id} className="hover:bg-cream-50">
                        <td className="p-3 font-mono font-bold text-amber-800">{app.application_code}</td>
                        <td className="p-3">
                          <div className="font-bold font-mono text-darkbrown-900">{app.member_id}</div>
                          <div className="text-[10px] text-gray-500">{app.member_name} ({app.member_phone})</div>
                        </td>
                        <td className="p-3 font-mono text-gray-600">{app.sponsor_id || 'None (Direct)'}</td>
                        <td className="p-3 font-mono font-black text-darkbrown-900">{app.payment_utr}</td>
                        <td className="p-3">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                            app.status === 'APPROVED' ? 'bg-emerald-100 text-emerald-800' :
                            app.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                            'bg-amber-100 text-amber-800'
                          }`}>
                            {app.status}
                          </span>
                        </td>
                        <td className="p-3 text-gray-500 text-[11px]">{new Date(app.created_at).toLocaleDateString()}</td>
                        <td className="p-3">
                          {app.status === 'PENDING' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() => handleApproveApp(app.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-black text-[11px] shadow-2xs flex items-center gap-1"
                              >
                                <Check className="w-3 h-3" />
                                <span>Approve ₹1,100</span>
                              </button>
                              <button
                                onClick={() => handleRejectApp(app.id)}
                                className="px-2.5 py-1.5 rounded-lg bg-red-100 hover:bg-red-200 text-red-700 font-bold text-[11px]"
                              >
                                Reject
                              </button>
                            </div>
                          ) : (
                            <span className="text-[11px] text-gray-400">Processed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: MEMBER MANAGEMENT */}
        {activeTab === 'members' && (
          <div className="bg-white rounded-3xl border border-cream-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cream-200 pb-4">
              <div>
                <h3 className="text-base font-black text-darkbrown-900">MG Member Management Directory</h3>
                <p className="text-xs text-gray-500">List of all registered and activated members with unique MG Member IDs.</p>
              </div>
              <input
                type="text"
                placeholder="Search member ID or name..."
                value={memberSearch}
                onChange={(e) => setMemberSearch(e.target.value)}
                className="px-3.5 py-2 rounded-xl border border-cream-300 text-xs w-64"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream-100 text-darkbrown-900 font-black border-b border-cream-200">
                  <tr>
                    <th className="p-3">MG Member ID</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Phone</th>
                    <th className="p-3">Email</th>
                    <th className="p-3">Sponsor ID</th>
                    <th className="p-3">Level</th>
                    <th className="p-3">Status</th>
                    <th className="p-3">Joined Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {members.filter(m => m.name.toLowerCase().includes(memberSearch.toLowerCase()) || m.member_id.toLowerCase().includes(memberSearch.toLowerCase())).map(m => (
                    <tr key={m.id} className="hover:bg-cream-50">
                      <td className="p-3 font-mono font-black text-amber-800">{m.member_id}</td>
                      <td className="p-3 font-bold text-darkbrown-900">{m.name}</td>
                      <td className="p-3 font-mono text-gray-600">{m.phone}</td>
                      <td className="p-3 text-gray-600">{m.email}</td>
                      <td className="p-3 font-mono text-gray-500">{m.sponsor_id || '—'}</td>
                      <td className="p-3 font-bold">Level {m.mg_level}</td>
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          m.membership_status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {m.membership_status}
                        </span>
                      </td>
                      <td className="p-3 text-gray-500 text-[11px]">{new Date(m.created_at).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 4: MG LEVEL TRACKING & SENIORITY */}
        {activeTab === 'leveltracking' && (
          <div className="space-y-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-2">
              {levels.map((lvl) => (
                <button
                  key={lvl.level_number}
                  onClick={() => setSelectedLevel(lvl.level_number)}
                  className={`px-4 py-2 rounded-xl text-xs font-black whitespace-nowrap transition-all ${
                    selectedLevel === lvl.level_number
                      ? 'bg-darkbrown-900 text-amber-400 shadow-md ring-2 ring-amber-500'
                      : 'bg-white text-darkbrown-800 hover:bg-cream-100 border border-cream-200'
                  }`}
                >
                  <span>Level {lvl.level_number}</span>
                  <span className="text-[10px] text-amber-600 ml-1">({lvl.required_qualifying_count}/slot)</span>
                </button>
              ))}
            </div>

            <div className="bg-white rounded-3xl border border-cream-200 shadow-sm p-6 space-y-4">
              <h3 className="text-base font-black text-darkbrown-900">
                Level {selectedLevel} Seniority Queue & Active Head ({queueMembers.length} Members)
              </h3>

              {queueMembers.length === 0 ? (
                <div className="p-8 text-center text-gray-400">
                  <Users className="w-8 h-8 mx-auto mb-2 text-gray-300" />
                  <p className="text-xs font-bold">No members in Level {selectedLevel} queue yet.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-cream-100 text-darkbrown-900 font-black border-b border-cream-200">
                      <tr>
                        <th className="p-3">Rank / Head</th>
                        <th className="p-3">Seniority #</th>
                        <th className="p-3">Member ID</th>
                        <th className="p-3">Member Name</th>
                        <th className="p-3">Slots Earned</th>
                        <th className="p-3">Queue Status</th>
                        <th className="p-3">Assigned Timestamp</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cream-100">
                      {queueMembers.map((qm, idx) => (
                        <tr key={qm.queue_id} className={qm.is_active_head === 1 ? 'bg-amber-50 font-bold' : 'hover:bg-cream-50'}>
                          <td className="p-3">
                            {qm.is_active_head === 1 ? (
                              <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white font-black text-[10px]">
                                👑 Queue Head
                              </span>
                            ) : (
                              <span className="text-gray-400">#{idx + 1}</span>
                            )}
                          </td>
                          <td className="p-3 font-mono font-black text-amber-900">#{qm.seniority_number}</td>
                          <td className="p-3 font-mono font-bold">{qm.member_id}</td>
                          <td className="p-3">{qm.member_name || '—'}</td>
                          <td className="p-3 font-bold text-emerald-700">{qm.active_slots_earned} / 5</td>
                          <td className="p-3">
                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                              qm.queue_status === 'ACTIVE' ? 'bg-emerald-100 text-emerald-800' : 'bg-gray-100 text-gray-700'
                            }`}>
                              {qm.queue_status}
                            </span>
                          </td>
                          <td className="p-3 text-gray-500 text-[11px]">{new Date(qm.approval_timestamp).toLocaleString()}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 5: INCENTIVE PAYOUTS & UTR */}
        {activeTab === 'payouts' && (
          <div className="bg-white rounded-3xl border border-cream-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cream-200 pb-4">
              <div>
                <h3 className="text-base font-black text-darkbrown-900">Incentive Withdrawal Payout Console</h3>
                <p className="text-xs text-gray-500">Record Bank UTR reference for Option A (Upgrade) and Option B (Close) cashout requests.</p>
              </div>
              <span className="px-3 py-1 rounded-full text-xs font-black bg-red-100 text-red-800">
                {pendingPayoutsCount} Pending Processing
              </span>
            </div>

            <div className="space-y-3">
              {withdrawals.map(w => (
                <div key={w.request_code} className="p-4 rounded-2xl bg-cream-50 border border-cream-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4 text-xs">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-black text-darkbrown-900">{w.request_code}</span>
                      <span className="font-mono font-bold text-amber-800">Member: {w.member_id}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-darkbrown-900 text-white">
                        Level {w.current_level}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        w.chosen_option === 'OPTION_A_UPGRADE' ? 'bg-purple-100 text-purple-800' : 'bg-blue-100 text-blue-800'
                      }`}>
                        {w.chosen_option === 'OPTION_A_UPGRADE' ? 'Option A: Upgrade' : 'Option B: Close'}
                      </span>
                    </div>
                    <div className="text-[11px] text-gray-500 mt-1">
                      Bank: {w.bank_name} • A/C: {w.bank_account_number} • IFSC: {w.bank_ifsc} • UPI: {w.upi_id || '—'}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <div className="text-right">
                      <span className="text-base font-black text-emerald-700 block">
                        ₹{w.requested_cash_withdrawal.toLocaleString()}
                      </span>
                      {w.next_level_upgrade_amount > 0 && (
                        <span className="text-[10px] text-purple-700 font-bold block">
                          Upgrade: -₹{w.next_level_upgrade_amount.toLocaleString()}
                        </span>
                      )}
                    </div>

                    {w.cash_paid_status === 'PAID' ? (
                      <span className="px-3 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800">
                        PAID (UTR: {w.payment_reference_utr})
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          setPayoutModalReq(w);
                          setPayoutUtr('');
                          setPayoutRemarks('');
                        }}
                        className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs shadow-md"
                      >
                        Process Payout
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 6: LEVEL RULES & CONFIG */}
        {activeTab === 'levels' && (
          <div className="bg-white rounded-3xl border border-cream-200 shadow-sm p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cream-200 pb-4">
              <div>
                <h3 className="text-base font-black text-darkbrown-900">Membership Levels & Dynamic Rules Configurator</h3>
                <p className="text-xs text-gray-500">Edit Level Slot Counts, Qualifying Activations, and add Dynamic Levels (Level 8+).</p>
              </div>
              <button
                onClick={() => {
                  setLevelFormData({
                    level_number: levels.length + 1,
                    name: `Level ${levels.length + 1}`,
                    upgrade_amount: 100000,
                    required_qualifying_count: 5,
                    max_slots_per_member: 5,
                    incentive_amount_per_slot: 40000,
                    referral_qualification_required: 3,
                    reason: 'Dynamic level creation'
                  });
                  setIsAddingLevel(true);
                  setEditingLevel(null);
                }}
                className="px-4 py-2 rounded-xl bg-darkbrown-900 text-white font-black text-xs flex items-center gap-1.5 shadow-sm"
              >
                <Plus className="w-4 h-4 text-amber-400" />
                <span>Add Dynamic Level</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream-100 text-darkbrown-900 font-black border-b border-cream-200">
                  <tr>
                    <th className="p-3">Level #</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Upgrade Fee</th>
                    <th className="p-3">Count/Slot</th>
                    <th className="p-3">Max Slots</th>
                    <th className="p-3">Incentive/Slot</th>
                    <th className="p-3">Total Incentive</th>
                    <th className="p-3">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {levels.map(lvl => (
                    <tr key={lvl.level_number} className="hover:bg-cream-50">
                      <td className="p-3 font-mono font-black text-amber-800">Level {lvl.level_number}</td>
                      <td className="p-3 font-bold">{lvl.name}</td>
                      <td className="p-3 font-mono">₹{lvl.upgrade_amount.toLocaleString()}</td>
                      <td className="p-3 font-bold">{lvl.required_qualifying_count}</td>
                      <td className="p-3 font-bold">{lvl.max_slots_per_member}</td>
                      <td className="p-3 font-mono text-emerald-700 font-black">₹{lvl.incentive_amount_per_slot.toLocaleString()}</td>
                      <td className="p-3 font-mono text-amber-700 font-black">₹{lvl.total_level_incentive.toLocaleString()}</td>
                      <td className="p-3">
                        <button
                          onClick={() => {
                            setEditingLevel(lvl);
                            setIsAddingLevel(false);
                            setLevelFormData({
                              level_number: lvl.level_number,
                              name: lvl.name,
                              upgrade_amount: lvl.upgrade_amount,
                              required_qualifying_count: lvl.required_qualifying_count,
                              max_slots_per_member: lvl.max_slots_per_member,
                              incentive_amount_per_slot: lvl.incentive_amount_per_slot,
                              referral_qualification_required: lvl.referral_qualification_required,
                              reason: ''
                            });
                          }}
                          className="p-1.5 rounded-lg bg-cream-100 hover:bg-amber-100 text-darkbrown-900"
                        >
                          <Edit className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 7: RETAIL SOLVENCY ACCOUNTING */}
        {activeTab === 'solvency' && (
          <div className="space-y-6">
            <div className="bg-emerald-950 p-6 rounded-3xl text-white border border-emerald-500/30 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-black text-white flex items-center gap-2">
                  <ShieldCheck className="w-6 h-6 text-emerald-400" />
                  <span>100% Retail Sales Solvency Guarantee</span>
                </h3>
                <p className="text-xs text-emerald-200 mt-1">
                  Referral and seniority payouts are strictly funded by verified Magizh retail sales profits, never by joining fees.
                </p>
              </div>
              <div className="px-4 py-2 rounded-2xl bg-emerald-800/60 border border-emerald-400/40 text-center">
                <span className="text-[10px] text-emerald-300 uppercase tracking-widest block font-bold">Solvency Status</span>
                <span className="text-base font-black text-emerald-200">🟢 100% Solvent (No Deficit)</span>
              </div>
            </div>

            {solvency && (
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="bg-white p-5 rounded-2xl border border-cream-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-gray-500 uppercase">Gross Retail Sales</span>
                  <span className="text-xl font-black text-darkbrown-900 mt-1 block">₹{solvency.grossSales.toLocaleString()}</span>
                  <span className="text-[10px] text-gray-500 mt-1 block">COGS (55%): ₹{solvency.cogs.toLocaleString()}</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-cream-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-gray-500 uppercase">Net Retail Profit</span>
                  <span className="text-xl font-black text-emerald-700 mt-1 block">₹{solvency.netProfit.toLocaleString()}</span>
                  <span className="text-[10px] text-gray-500 mt-1 block">Opex (15%): ₹{solvency.opex.toLocaleString()}</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-cream-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-gray-500 uppercase">Incentive Budget Pool</span>
                  <span className="text-xl font-black text-amber-600 mt-1 block">₹{solvency.salesIncentiveBudgetPool.toLocaleString()}</span>
                  <span className="text-[10px] text-amber-700 font-bold mt-1 block">40% of Net Profit</span>
                </div>

                <div className="bg-white p-5 rounded-2xl border border-cream-200 shadow-2xs">
                  <span className="text-[10px] font-bold text-gray-500 uppercase">Total Disbursed</span>
                  <span className="text-xl font-black text-purple-700 mt-1 block">₹{solvency.totalDisbursed.toLocaleString()}</span>
                  <span className="text-[10px] text-emerald-700 font-bold mt-1 block">Buffer: ₹{solvency.remainingBuffer.toLocaleString()}</span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 8: WALLET ADJUSTMENTS */}
        {activeTab === 'wallets' && (
          <div className="bg-white rounded-3xl border border-cream-200 shadow-sm p-6 space-y-4 max-w-xl">
            <h3 className="text-base font-black text-darkbrown-900">Manual MG Coin & Wallet Adjustments</h3>
            <p className="text-xs text-gray-500">Credit or debit Shopping Cash, MG Coins or Cash Wallets with audit logging.</p>

            <form onSubmit={handleAdjustWallet} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-darkbrown-900 mb-1">Target Member ID (e.g. MG00001)</label>
                <input
                  type="text"
                  required
                  placeholder="MG00001"
                  value={adjMemberId}
                  onChange={(e) => setAdjMemberId(e.target.value.toUpperCase())}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 font-mono font-bold uppercase"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-darkbrown-900 mb-1">Wallet Type</label>
                  <select
                    value={adjWalletType}
                    onChange={(e) => setAdjWalletType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 font-bold"
                  >
                    <option value="MG_COIN">MG Coin</option>
                    <option value="SHOPPING_CASH">Shopping Cash</option>
                    <option value="WITHDRAWAL_CASH">Withdrawal Cash</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-darkbrown-900 mb-1">Action Type</label>
                  <select
                    value={adjType}
                    onChange={(e) => setAdjType(e.target.value as any)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 font-bold"
                  >
                    <option value="CREDIT">CREDIT (+)</option>
                    <option value="DEBIT">DEBIT (-)</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-darkbrown-900 mb-1">Amount</label>
                <input
                  type="number"
                  required
                  placeholder="Amount"
                  value={adjAmount}
                  onChange={(e) => setAdjAmount(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 font-mono"
                />
              </div>

              <div>
                <label className="block font-bold text-darkbrown-900 mb-1">Audit Description / Reason</label>
                <input
                  type="text"
                  placeholder="Reason for adjustment"
                  value={adjDescription}
                  onChange={(e) => setAdjDescription(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs shadow-md"
              >
                Execute Wallet Adjustment
              </button>
            </form>
          </div>
        )}

        {/* TAB 9: AUDIT LOGS */}
        {activeTab === 'audit' && (
          <div className="bg-white rounded-3xl border border-cream-200 shadow-sm p-6 space-y-4">
            <h3 className="text-base font-black text-darkbrown-900">Admin Configuration Audit Trail</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-cream-100 text-darkbrown-900 font-black border-b border-cream-200">
                  <tr>
                    <th className="p-3">Audit ID</th>
                    <th className="p-3">Entity</th>
                    <th className="p-3">Action</th>
                    <th className="p-3">Admin ID</th>
                    <th className="p-3">Reason</th>
                    <th className="p-3">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-100">
                  {auditLogs.map(log => (
                    <tr key={log.audit_id} className="hover:bg-cream-50">
                      <td className="p-3 font-mono text-gray-500">#{log.audit_id}</td>
                      <td className="p-3 font-bold">{log.entity_type} ({log.entity_id})</td>
                      <td className="p-3 font-black text-amber-800">{log.action_type}</td>
                      <td className="p-3 font-bold">{log.admin_id}</td>
                      <td className="p-3 text-gray-600">{log.reason}</td>
                      <td className="p-3 text-gray-500 text-[11px]">{new Date(log.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* TAB 10: SETTINGS */}
        {activeTab === 'settings' && paymentConfig && (
          <div className="bg-white rounded-3xl border border-cream-200 shadow-sm p-6 space-y-4 max-w-xl">
            <h3 className="text-base font-black text-darkbrown-900">Activation Bank & UPI Settings</h3>
            <p className="text-xs text-gray-500">These details are shown to members when submitting their ₹1,100 activation payment.</p>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                const res = await fetch('/api/admin/payment-config', {
                  method: 'PUT',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify(paymentConfig)
                });
                const data = await res.json();
                if (data.success) setStatusMessage({ text: 'Settings updated!', type: 'success' });
              }}
              className="space-y-3 text-xs"
            >
              <div>
                <label className="block font-bold mb-1">Bank Name</label>
                <input
                  type="text"
                  value={paymentConfig.bank_name}
                  onChange={(e) => setPaymentConfig({ ...paymentConfig, bank_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300"
                />
              </div>

              <div>
                <label className="block font-bold mb-1">Account Holder Name</label>
                <input
                  type="text"
                  value={paymentConfig.account_holder_name}
                  onChange={(e) => setPaymentConfig({ ...paymentConfig, account_holder_name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Account Number</label>
                  <input
                    type="text"
                    value={paymentConfig.account_number}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, account_number: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">IFSC Code</label>
                  <input
                    type="text"
                    value={paymentConfig.ifsc_code}
                    onChange={(e) => setPaymentConfig({ ...paymentConfig, ifsc_code: e.target.value.toUpperCase() })}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono uppercase"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">UPI ID</label>
                <input
                  type="text"
                  value={paymentConfig.upi_id}
                  onChange={(e) => setPaymentConfig({ ...paymentConfig, upi_id: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black shadow-md"
              >
                Save Settings
              </button>
            </form>
          </div>
        )}
      </main>

      {/* MODAL: PROCESS CASH PAYOUT WITH BANK UTR */}
      {payoutModalReq && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-cream-300 p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-cream-200 pb-3">
              <h3 className="text-base font-black text-darkbrown-900 flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-amber-600" />
                <span>Process Bank Cash Payout</span>
              </h3>
              <button onClick={() => setPayoutModalReq(null)}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-cream-50 p-4 rounded-2xl text-xs space-y-1.5 border border-cream-200">
              <div><strong>Request Code:</strong> <span className="font-mono">{payoutModalReq.request_code}</span></div>
              <div><strong>Member ID:</strong> <span className="font-mono font-bold text-amber-800">{payoutModalReq.member_id}</span></div>
              <div><strong>Option:</strong> {payoutModalReq.chosen_option}</div>
              <div className="text-sm font-black text-emerald-700 pt-1">
                Net Cash Bank Transfer: ₹{payoutModalReq.requested_cash_withdrawal.toLocaleString()}
              </div>
            </div>

            <form onSubmit={handleRecordPayout} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-darkbrown-900 mb-1">
                  Bank UTR / Transaction Reference Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. UTR123456789012"
                  value={payoutUtr}
                  onChange={(e) => setPayoutUtr(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-bold text-darkbrown-900 mb-1">Remarks</label>
                <input
                  type="text"
                  placeholder="e.g. NEFT transfer via SBI NetBanking"
                  value={payoutRemarks}
                  onChange={(e) => setPayoutRemarks(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setPayoutModalReq(null)}
                  className="px-4 py-2 rounded-xl font-bold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPayout}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black shadow-md flex items-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Confirm Payout & Update Status</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: EDIT / ADD LEVEL */}
      {(editingLevel || isAddingLevel) && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-cream-300 p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-cream-200 pb-3">
              <h3 className="text-base font-black text-darkbrown-900 flex items-center gap-2">
                <Layers className="w-5 h-5 text-amber-600" />
                <span>{editingLevel ? `Edit Level ${editingLevel.level_number}` : 'Add Dynamic Level'}</span>
              </h3>
              <button onClick={() => { setEditingLevel(null); setIsAddingLevel(false); }}>
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveLevel} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Level Number</label>
                  <input
                    type="number"
                    disabled={!!editingLevel}
                    value={levelFormData.level_number}
                    onChange={(e) => setLevelFormData({ ...levelFormData, level_number: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono disabled:bg-cream-100"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Level Name</label>
                  <input
                    type="text"
                    required
                    value={levelFormData.name}
                    onChange={(e) => setLevelFormData({ ...levelFormData, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Upgrade Fee (₹)</label>
                  <input
                    type="number"
                    required
                    value={levelFormData.upgrade_amount}
                    onChange={(e) => setLevelFormData({ ...levelFormData, upgrade_amount: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Qualifying Count/Slot</label>
                  <input
                    type="number"
                    required
                    value={levelFormData.required_qualifying_count}
                    onChange={(e) => setLevelFormData({ ...levelFormData, required_qualifying_count: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold mb-1">Max Slots</label>
                  <input
                    type="number"
                    required
                    value={levelFormData.max_slots_per_member}
                    onChange={(e) => setLevelFormData({ ...levelFormData, max_slots_per_member: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                </div>
                <div>
                  <label className="block font-bold mb-1">Incentive / Slot (₹)</label>
                  <input
                    type="number"
                    required
                    value={levelFormData.incentive_amount_per_slot}
                    onChange={(e) => setLevelFormData({ ...levelFormData, incentive_amount_per_slot: Number(e.target.value) })}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold mb-1">Audit Reason</label>
                <input
                  type="text"
                  required
                  placeholder="Reason for change"
                  value={levelFormData.reason}
                  onChange={(e) => setLevelFormData({ ...levelFormData, reason: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => { setEditingLevel(null); setIsAddingLevel(false); }}
                  className="px-4 py-2 rounded-xl font-bold text-gray-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black shadow-md"
                >
                  Save Rules
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
