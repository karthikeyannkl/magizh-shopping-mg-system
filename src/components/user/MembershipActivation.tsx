import React, { useState, useEffect } from 'react';
import { Crown, CheckCircle2, Clock, AlertTriangle, CreditCard, Building, QrCode, ArrowRight, Upload } from 'lucide-react';
import { UserProfile, PaymentConfig } from '../../types';

interface MembershipActivationProps {
  user: UserProfile;
  onActivated: () => void;
}

export const MembershipActivation: React.FC<MembershipActivationProps> = ({ user, onActivated }) => {
  const [config, setConfig] = useState<PaymentConfig | null>(null);
  const [utr, setUtr] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'NEFT' | 'IMPS'>('UPI');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const fetchConfig = async () => {
    try {
      const res = await fetch('/api/membership/payment-config');
      const data = await res.json();
      if (data.success && data.config) {
        setConfig(data.config);
      }
    } catch (err) {
      console.error('Failed to load payment config:', err);
    }
  };

  useEffect(() => {
    fetchConfig();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!utr.trim()) {
      setStatusMessage({ text: 'Please enter a valid Bank UTR / Reference Number.', type: 'error' });
      return;
    }

    const currentMemberId = user?.member_id || (user as any)?.memberId;
    if (!currentMemberId) {
      setStatusMessage({ text: 'Unable to identify Member ID. Please refresh page or re-login.', type: 'error' });
      return;
    }

    setIsSubmitting(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/membership/submit-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          memberId: currentMemberId,
          member_id: currentMemberId,
          paymentUtr: utr.trim(),
          paymentScreenshotUrl: screenshotUrl.trim(),
          paymentMethod
        })
      });
      const data = await res.json();
      if (data.success) {
        setStatusMessage({ text: 'Payment proof submitted! Awaiting Admin review.', type: 'success' });
        onActivated();
      } else {
        setStatusMessage({ text: data.error || 'Submission failed.', type: 'error' });
      }
    } catch (err: any) {
      setStatusMessage({ text: err.message || 'Network error.', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (user.membership_status === 'ACTIVE') {
    return (
      <div className="bg-gradient-to-r from-emerald-900 to-magizh-900 text-white p-6 rounded-3xl shadow-lg border border-emerald-500/30 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-7 h-7" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base sm:text-lg font-black text-white">Active MG Member</h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-emerald-500 text-white">
                LEVEL 1
              </span>
            </div>
            <p className="text-xs text-emerald-200 mt-0.5">
              Activated on {user.membership_activated_at ? new Date(user.membership_activated_at).toLocaleDateString() : 'Active'} • Level 1 Seniority Queue Eligible
            </p>
          </div>
        </div>
        <div className="bg-black/30 backdrop-blur-md px-4 py-2 rounded-2xl border border-white/10 text-center self-start sm:self-auto">
          <span className="text-[10px] text-emerald-300 uppercase tracking-widest block font-bold">Status</span>
          <span className="text-sm font-black text-white font-mono">{user.member_id} ACTIVE</span>
        </div>
      </div>
    );
  }

  if (user.membership_status === 'PAYMENT_SUBMITTED') {
    return (
      <div className="bg-amber-50 rounded-3xl p-6 border border-amber-300 text-darkbrown-900 shadow-sm space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-800 border border-amber-400/40 flex items-center justify-center shrink-0">
            <Clock className="w-7 h-7 animate-pulse text-amber-700" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-black text-darkbrown-900">
                Payment Proof Submitted – Under Admin Review
              </h3>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-200 text-amber-900">
                PENDING
              </span>
            </div>
            <p className="text-xs text-gray-600 mt-0.5">
              Your ₹1,100 activation payment is being verified by Admin. Upon approval, your Level 1 Seniority Number will be allocated automatically.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-3xl border border-cream-200 p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cream-200 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Crown className="w-5 h-5 text-amber-600" />
            <h3 className="text-base sm:text-lg font-black text-darkbrown-900">
              Activate MG Membership (₹1,100)
            </h3>
          </div>
          <p className="text-xs text-gray-500 mt-0.5">
            Pay ₹1,100 to activate your member account, join Level 1 Seniority Queue & earn 5-Slot sales incentives.
          </p>
        </div>
        <span className="px-3 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300 self-start sm:self-auto">
          One-Time Entry Fee: ₹1,100
        </span>
      </div>

      {statusMessage && (
        <div
          className={`p-3.5 rounded-2xl text-xs font-bold flex items-center gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
              : 'bg-red-50 text-red-800 border border-red-200'
          }`}
        >
          {statusMessage.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          ) : (
            <AlertTriangle className="w-4 h-4 text-red-600" />
          )}
          <span>{statusMessage.text}</span>
        </div>
      )}

      {/* Payment Details Card */}
      {config && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-cream-50 p-5 rounded-2xl border border-cream-200">
          <div className="space-y-2">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
              Official Bank Transfer Account
            </span>
            <div className="text-xs text-darkbrown-900 space-y-1">
              <div><strong>Account Name:</strong> {config.account_holder_name}</div>
              <div><strong>Bank:</strong> {config.bank_name}</div>
              <div className="font-mono"><strong>Account Number:</strong> {config.account_number}</div>
              <div className="font-mono"><strong>IFSC Code:</strong> {config.ifsc_code}</div>
              <div><strong>Branch:</strong> {config.branch}</div>
            </div>
          </div>

          <div className="space-y-2 md:border-l md:border-cream-300 md:pl-5">
            <span className="text-[10px] font-bold text-gray-500 uppercase tracking-wider block">
              UPI Direct Payment
            </span>
            <div className="p-3 bg-white rounded-xl border border-cream-200 space-y-1">
              <span className="text-[10px] text-gray-400 block font-bold">UPI ID</span>
              <span className="font-mono text-sm font-black text-amber-900 select-all block">
                {config.upi_id}
              </span>
            </div>
            <p className="text-[10px] text-gray-500 leading-tight">
              Pay ₹1,100 using GPay, PhonePe, Paytm or BHIM, and note down the 12-digit UTR number.
            </p>
          </div>
        </div>
      )}

      {/* Submission Form */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-bold text-darkbrown-900 mb-1">
              Payment Method
            </label>
            <select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value as any)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 text-xs bg-white font-bold"
            >
              <option value="UPI">UPI (GPay / PhonePe / Paytm)</option>
              <option value="NEFT">Bank NEFT Transfer</option>
              <option value="IMPS">Bank IMPS Transfer</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold text-darkbrown-900 mb-1">
              Bank UTR / Reference Number <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="12-digit UTR number"
              value={utr}
              onChange={(e) => setUtr(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 text-xs font-mono font-bold focus:outline-none focus:ring-2 focus:ring-amber-500"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-bold text-darkbrown-900 mb-1">
            Payment Screenshot URL / Image Link (Optional)
          </label>
          <input
            type="url"
            placeholder="https://..."
            value={screenshotUrl}
            onChange={(e) => setScreenshotUrl(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-cream-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
          />
        </div>

        <button
          type="submit"
          disabled={isSubmitting}
          className="w-full py-3 rounded-2xl bg-amber-600 hover:bg-amber-700 text-white font-black text-xs shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {isSubmitting ? (
            <span>Submitting Payment...</span>
          ) : (
            <>
              <span>Submit ₹1,100 Payment Proof for Admin Approval</span>
              <ArrowRight className="w-4 h-4" />
            </>
          )}
        </button>
      </form>
    </div>
  );
};
