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
import { MembershipActivation } from './MembershipActivation';
import { ReferralHub } from './ReferralHub';
import { WalletsRewards } from './WalletsRewards';
import { MgLevelTracking } from './MgLevelTracking';

export const UnifiedUserPortal: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [activeTab, setActiveTab] = useState<'membership' | 'wallets' | 'leveltracking'>('membership');
  const [isEditProfileOpen, setIsEditProfileOpen] = useState(false);

  // Edit profile state
  const [addressLine1, setAddressLine1] = useState(user?.address_line1 || '');
  const [city, setCity] = useState(user?.city || '');
  const [state, setState] = useState(user?.state || 'Tamil Nadu');
  const [pincode, setPincode] = useState(user?.pincode || '');
  const [bankHolderName, setBankHolderName] = useState(user?.bank_holder_name || user?.name || '');
  const [bankName, setBankName] = useState(user?.bank_name || '');
  const [bankAccountNumber, setBankAccountNumber] = useState(user?.bank_account_number || '');
  const [bankIfsc, setBankIfsc] = useState(user?.bank_ifsc || '');
  const [upiId, setUpiId] = useState(user?.upi_id || '');
  const [isSaving, setIsSaving] = useState(false);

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
      const res = await fetch(`/api/user/profile/${user.member_id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          address: { line1: addressLine1, city, state, pincode },
          bankDetails: { holderName: bankHolderName, bankName, accountNumber: bankAccountNumber, ifsc: bankIfsc, upiId }
        })
      });
      const data = await res.json();
      if (data.success) {
        setIsEditProfileOpen(false);
        refreshUser();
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

              <div className="space-y-2 pt-2 border-t border-cream-200">
                <h4 className="font-bold text-darkbrown-900 flex items-center gap-1">
                  <Building className="w-3.5 h-3.5 text-amber-600" />
                  <span>Bank & UPI Details</span>
                </h4>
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
