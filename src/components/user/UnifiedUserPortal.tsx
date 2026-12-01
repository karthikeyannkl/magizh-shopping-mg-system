import React, { useState, useEffect } from 'react';
import {
  Crown,
  Wallet,
  TrendingUp,
  User,
  Share2,
  CheckCircle2,
  Clock,
  Edit,
  Building,
  Home,
  Save,
  X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { IncomeDisplaySummary } from '../../types';
import { MembershipActivation } from './MembershipActivation';
import { ReferralHub } from './ReferralHub';
import { WalletsRewards } from './WalletsRewards';
import { MgLevelTracking } from './MgLevelTracking';

export const UnifiedUserPortal: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'membership' | 'wallets' | 'leveltracking'>('membership');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);
  const [incomeSummary, setIncomeSummary] = useState<IncomeDisplaySummary | null>(null);

  // Edit profile state (Supports up to 2 Bank Accounts with Primary selection)
  const [addressLine1, setAddressLine1] = useState(user?.address_line1 || '');
  const [city, setCity] = useState(user?.city || '');
  const [state, setState] = useState(user?.state || 'Tamil Nadu');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [primaryBankSlot, setPrimaryBankSlot] = useState<1 | 2>(1);
  // Bank Account 1
  const [bankHolderName, setBankHolderName] = useState(user?.bank_holder_name || user?.name || '');
  const [bankName, setBankName] = useState(user?.bank_name || '');
  const [bankAccountNumber, setBankAccountNumber] = useState(user?.bank_account_number || '');
  const [bankIfsc, setBankIfsc] = useState(user?.bank_ifsc || '');
  const [upiId, setUpiId] = useState(user?.upi_id || '');
  // Optional Bank Account 2
  const [bankHolderName2, setBankHolderName2] = useState('');
  const [bankName2, setBankName2] = useState('');
  const [bankAccountNumber2, setBankAccountNumber2] = useState('');
  const [bankIfsc2, setBankIfsc2] = useState('');
  const [upiId2, setUpiId2] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const fetchDashboardSummary = async (memberId: string) => {
    try {
      const res = await fetch(`/api/wallets/${encodeURIComponent(memberId)}`);
      const data = await res.json();
      if (data.success && data.incomeSummary) {
        setIncomeSummary(data.incomeSummary);
      }
    } catch (err) {
      console.error('Failed to load income summary:', err);
    }
  };

  const fetchOwnBankAccounts = async (memberId: string) => {
    try {
      const res = await fetch(`/api/user/bank-accounts/${encodeURIComponent(memberId)}`);
      const data = await res.json();
      if (data.success && Array.isArray(data.bankAccounts)) {
        const acc1 = data.bankAccounts.find((a: any) => a.account_slot === 1);
        const acc2 = data.bankAccounts.find((a: any) => a.account_slot === 2);
        if (acc1) {
          setBankHolderName(acc1.account_holder_name || user?.name || '');
          setBankName(acc1.bank_name || '');
          setBankAccountNumber(acc1.account_number || '');
          setBankIfsc(acc1.ifsc_code || '');
          setUpiId(acc1.upi_id || '');
        }
        if (acc2) {
          setBankHolderName2(acc2.account_holder_name || '');
          setBankName2(acc2.bank_name || '');
          setBankAccountNumber2(acc2.account_number || '');
          setBankIfsc2(acc2.ifsc_code || '');
          setUpiId2(acc2.upi_id || '');
        }
        const primary = data.bankAccounts.find((a: any) => a.is_primary);
        setPrimaryBankSlot(primary?.account_slot === 2 ? 2 : 1);
      }
    } catch (err) {
      console.error('Failed to load member bank accounts:', err);
    }
  };

  useEffect(() => {
    if (user) {
      setAddressLine1(user.address_line1 || '');
      setCity(user.city || '');
      setState(user.state || 'Tamil Nadu');
      setPincode(user.pincode || '');
      setBankHolderName(user.bank_holder_name || user.name || '');
      setBankName(user.bank_name || '');
      setBankAccountNumber(user.bank_account_number || '');
      setBankIfsc(user.bank_ifsc || '');
      setUpiId(user.upi_id || '');
      const cleanId = user.member_id || (user as any).memberId;
      if (cleanId) {
        fetchDashboardSummary(cleanId);
        fetchOwnBankAccounts(cleanId);
      }
    }
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-3xl border border-cream-200 text-center space-y-4 shadow-sm">
        <User className="w-10 h-10 mx-auto text-gray-400" />
        <h3 className="text-base font-black text-darkbrown-900">Please Sign In</h3>
        <p className="text-xs text-gray-500">
          Sign in to access your Magizh User Portal, Wallets & MG Level Tracking.
        </p>
      </div>
    );
  }

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const bankAccountsPayload: any[] = [];
      if (bankHolderName.trim() || bankName.trim() || bankAccountNumber.trim() || bankIfsc.trim() || upiId.trim()) {
        bankAccountsPayload.push({
          account_slot: 1,
          account_holder_name: bankHolderName.trim(),
          bank_name: bankName.trim(),
          account_number: bankAccountNumber.trim(),
          ifsc_code: bankIfsc.trim().toUpperCase(),
          upi_id: upiId.trim(),
          is_primary: primaryBankSlot === 1
        });
      }
      if (bankHolderName2.trim() || bankName2.trim() || bankAccountNumber2.trim() || bankIfsc2.trim() || upiId2.trim()) {
        bankAccountsPayload.push({
          account_slot: 2,
          account_holder_name: bankHolderName2.trim(),
          bank_name: bankName2.trim(),
          account_number: bankAccountNumber2.trim(),
          ifsc_code: bankIfsc2.trim().toUpperCase(),
          upi_id: upiId2.trim(),
          is_primary: primaryBankSlot === 2
        });
      }

      const res = await fetch(`/api/user/profile/${user.member_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: { line1: addressLine1, city, state, pincode },
          bankDetails: { holderName: bankHolderName, bankName, accountNumber: bankAccountNumber, ifsc: bankIfsc, upiId },
          bankAccounts: bankAccountsPayload,
          primaryBankSlot
        })
      });
      const data = await res.json();
      if (data.success) {
        setIsEditProfileOpen(false);
        refreshUser();
        fetchOwnBankAccounts(user.member_id);
      }
    } catch (err) {
      console.error('Failed to update profile:', err);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* USER PROFILE HEADER BANNER */}
      <div className="bg-white rounded-3xl border border-cream-200 p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-magizh-700 to-amber-500 text-white flex items-center justify-center font-black text-xl shadow-md shrink-0">
            {user.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-black text-darkbrown-900">{user.name}</h2>
              <span className="font-mono text-xs font-black px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300">
                {user.member_id}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                  user.membership_status === 'ACTIVE'
                    ? 'bg-emerald-100 text-emerald-800'
                    : user.membership_status === 'PAYMENT_SUBMITTED'
                    ? 'bg-amber-100 text-amber-800'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {user.membership_status}
              </span>
            </div>
            <p className="text-xs text-gray-500 mt-0.5">
              {user.email} • {user.phone} • Sponsor: {user.sponsor_id || 'None (Direct)'}
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsEditProfileOpen(true)}
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-cream-100 hover:bg-cream-200 text-darkbrown-900 text-xs font-bold transition-colors flex items-center gap-1.5"
        >
          <Edit className="w-3.5 h-3.5" />
          <span>Edit Profile & Bank</span>
        </button>
      </div>

      {/* MEMBER DASHBOARD: TOTAL INCOME SUMMARY STRIP (DISPLAY-ONLY) */}
      {incomeSummary && (
        <div className="bg-white rounded-3xl border border-cream-200 p-4 sm:p-5 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="grid grid-cols-3 gap-3 flex-1">
            <div className="bg-cream-50 rounded-2xl p-3 border border-cream-200">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Level Incentive Income</span>
              <span className="text-base sm:text-lg font-black text-amber-800 mt-0.5 block">
                ₹{incomeSummary.levelIncentiveIncome.toLocaleString()}
              </span>
            </div>
            <div className="bg-cream-50 rounded-2xl p-3 border border-cream-200">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">Referral Income</span>
              <span className="text-base sm:text-lg font-black text-emerald-700 mt-0.5 block">
                ₹{incomeSummary.referralIncome.toLocaleString()}
              </span>
            </div>
            <div className="bg-emerald-50 rounded-2xl p-3 border border-emerald-200">
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider block">Total Income</span>
              <span className="text-base sm:text-lg font-black text-emerald-950 mt-0.5 block">
                ₹{incomeSummary.totalIncomeDisplay.toLocaleString()}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('wallets')}
            className="px-4 py-2.5 rounded-2xl bg-darkbrown-900 hover:bg-black text-amber-300 text-xs font-black transition-all shrink-0 self-start md:self-center"
          >
            Open Withdrawal →
          </button>
        </div>
      )}

      {/* 3 MAIN NAVIGATION TABS */}
      <div className="flex items-center gap-2 border-b border-cream-200 pb-3">
        <button
          onClick={() => setActiveTab('membership')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black transition-all ${
            activeTab === 'membership'
              ? 'bg-darkbrown-900 text-amber-400 shadow-md'
              : 'bg-white text-darkbrown-800 hover:bg-cream-100 border border-cream-200'
          }`}
        >
          <Crown className="w-4 h-4 text-amber-400" />
          <span>1. Membership</span>
        </button>

        <button
          onClick={() => setActiveTab('wallets')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black transition-all ${
            activeTab === 'wallets'
              ? 'bg-darkbrown-900 text-amber-400 shadow-md'
              : 'bg-white text-darkbrown-800 hover:bg-cream-100 border border-cream-200'
          }`}
        >
          <Wallet className="w-4 h-4 text-amber-400" />
          <span>2. Wallets & Rewards</span>
        </button>

        <button
          onClick={() => setActiveTab('leveltracking')}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-xs sm:text-sm font-black transition-all ${
            activeTab === 'leveltracking'
              ? 'bg-amber-600 text-white shadow-md'
              : 'bg-white text-darkbrown-800 hover:bg-cream-100 border border-cream-200'
          }`}
        >
          <TrendingUp className="w-4 h-4 text-amber-200" />
          <span>3. Level Tracking</span>
        </button>
      </div>

      {/* TAB 1: MEMBERSHIP */}
      {activeTab === 'membership' && (
        <div className="space-y-6">
          <MembershipActivation user={user} onActivated={refreshUser} />
          <ReferralHub user={user} />
        </div>
      )}

      {/* TAB 2: WALLETS & REWARDS */}
      {activeTab === 'wallets' && (
        <WalletsRewards user={user} />
      )}

      {/* TAB 3: LEVEL TRACKING */}
      {activeTab === 'leveltracking' && (
        <MgLevelTracking user={user} />
      )}

      {/* MODAL: EDIT PROFILE & BANK DETAILS */}
      {isEditProfileOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-cream-300 p-6 max-w-lg w-full shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-cream-200 pb-3">
              <h3 className="text-base font-black text-darkbrown-900 flex items-center gap-2">
                <Edit className="w-4 h-4 text-amber-600" />
                <span>Edit Address & Bank Details</span>
              </h3>
              <button onClick={() => setIsEditProfileOpen(false)} className="text-gray-400 hover:text-gray-700">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProfile} className="space-y-4 text-xs">
              <div className="space-y-2">
                <h4 className="font-bold text-darkbrown-900 flex items-center gap-1">
                  <Home className="w-3.5 h-3.5 text-amber-600" />
                  <span>Delivery Address</span>
                </h4>
                <input
                  type="text"
                  placeholder="Address Line 1"
                  value={addressLine1}
                  onChange={(e) => setAddressLine1(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300"
                />
                <div className="grid grid-cols-3 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={state}
                    onChange={(e) => setState(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300"
                  />
                  <input
                    type="text"
                    placeholder="Pincode"
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-cream-200">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-darkbrown-900 flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-amber-600" />
                    <span>Bank Account 1</span>
                  </h4>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800 cursor-pointer">
                    <input
                      type="radio"
                      name="primaryBankSlot"
                      checked={primaryBankSlot === 1}
                      onChange={() => setPrimaryBankSlot(1)}
                    />
                    <span>Primary Account</span>
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="Account Holder Name"
                  value={bankHolderName}
                  onChange={(e) => setBankHolderName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Bank Name"
                    value={bankName}
                    onChange={(e) => setBankName(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300"
                  />
                  <input
                    type="text"
                    placeholder="IFSC Code"
                    value={bankIfsc}
                    onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono uppercase"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Account Number"
                    value={bankAccountNumber}
                    onChange={(e) => setBankAccountNumber(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                  <input
                    type="text"
                    placeholder="UPI ID (e.g. name@upi)"
                    value={upiId}
                    onChange={(e) => setUpiId(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-2 border-t border-cream-200">
                <div className="flex items-center justify-between">
                  <h4 className="font-bold text-darkbrown-900 flex items-center gap-1">
                    <Building className="w-3.5 h-3.5 text-gray-500" />
                    <span>Bank Account 2 (Optional)</span>
                  </h4>
                  <label className="flex items-center gap-1.5 text-[11px] font-bold text-amber-800 cursor-pointer">
                    <input
                      type="radio"
                      name="primaryBankSlot"
                      checked={primaryBankSlot === 2}
                      onChange={() => setPrimaryBankSlot(2)}
                    />
                    <span>Primary Account</span>
                  </label>
                </div>
                <input
                  type="text"
                  placeholder="Account 2 Holder Name"
                  value={bankHolderName2}
                  onChange={(e) => setBankHolderName2(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Bank 2 Name"
                    value={bankName2}
                    onChange={(e) => setBankName2(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300"
                  />
                  <input
                    type="text"
                    placeholder="Bank 2 IFSC Code"
                    value={bankIfsc2}
                    onChange={(e) => setBankIfsc2(e.target.value.toUpperCase())}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono uppercase"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="Bank 2 Account Number"
                    value={bankAccountNumber2}
                    onChange={(e) => setBankAccountNumber2(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                  <input
                    type="text"
                    placeholder="Bank 2 UPI ID"
                    value={upiId2}
                    onChange={(e) => setUpiId2(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-cream-300 font-mono"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setIsEditProfileOpen(false)}
                  className="px-4 py-2 rounded-xl font-bold text-gray-600 hover:bg-cream-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-black shadow-md flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isSaving ? 'Saving...' : 'Save Changes'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
