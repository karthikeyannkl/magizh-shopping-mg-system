import React, { useState, useEffect } from 'react';
import { UserPlus, CheckCircle2, AlertTriangle, ShieldCheck, ArrowRight, User, Mail, Phone, Lock, Home, CreditCard } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

interface RegisterPageProps {
  initialSponsorId?: string;
  onSuccess: () => void;
  onSwitchToLogin: () => void;
}

export const RegisterPage: React.FC<RegisterPageProps> = ({
  initialSponsorId,
  onSuccess,
  onSwitchToLogin
}) => {
  const { setUser } = useAuth();

  const [sponsorId, setSponsorId] = useState(initialSponsorId || '');
  const [sponsorInfo, setSponsorInfo] = useState<{ valid: boolean; name?: string; error?: string } | null>(null);
  const [isValidatingSponsor, setIsValidatingSponsor] = useState(false);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');

  // Optional Address & Bank
  const [showAdditional, setShowAdditional] = useState(false);
  const [addressLine1, setAddressLine1] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Tamil Nadu');
  const [pincode, setPincode] = useState('');
  const [bankHolderName, setBankHolderName] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [upiId, setUpiId] = useState('');

  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Auto-validate sponsor when sponsorId changes
  useEffect(() => {
    if (!sponsorId.trim()) {
      setSponsorInfo(null);
      return;
    }

    const timer = setTimeout(async () => {
      setIsValidatingSponsor(true);
      try {
        const res = await fetch(`/api/referral/validate/${sponsorId.trim()}`);
        const data = await res.json();
        if (data.success && data.valid) {
          setSponsorInfo({ valid: true, name: data.sponsorName });
        } else {
          setSponsorInfo({ valid: false, error: data.error || 'Sponsor not found' });
        }
      } catch (err: any) {
        setSponsorInfo({ valid: false, error: 'Could not validate sponsor' });
      } finally {
        setIsValidatingSponsor(false);
      }
    }, 400);

    return () => clearTimeout(timer);
  }, [sponsorId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!name || !email || !phone || !password) {
      setErrorMessage('Please fill in all required fields.');
      return;
    }

    setIsLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim(),
          password,
          sponsorId: sponsorId.trim() || undefined,
          address: {
            line1: addressLine1.trim(),
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim()
          },
          bankDetails: {
            holderName: bankHolderName.trim() || name.trim(),
            bankName: bankName.trim(),
            accountNumber: bankAccountNumber.trim(),
            ifsc: bankIfsc.trim().toUpperCase(),
            upiId: upiId.trim()
          }
        })
      });

      const data = await res.json();
      if (data.success && data.user) {
        // Auto-login the new user
        setUser(data.user);
        onSuccess();
      } else {
        setErrorMessage(data.error || 'Registration failed');
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Network error during registration');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto px-4 py-8">
      <div className="bg-white rounded-3xl border border-cream-200 shadow-xl p-6 sm:p-8 space-y-6">
        {/* Header */}
        <div className="text-center space-y-1">
          <div className="w-12 h-12 rounded-2xl bg-magizh-50 text-magizh-700 border border-magizh-200 flex items-center justify-center mx-auto shadow-2xs">
            <UserPlus className="w-6 h-6" />
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-darkbrown-900 tracking-tight">
            Join MAGIZH SHOPPING
          </h2>
          <p className="text-xs text-gray-500">
            Create your account & unlock MG Membership Level Tracking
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
          {/* SPONSOR FIELD (LOCKED IF VIA REFERRAL LINK) */}
          <div className="p-3.5 rounded-2xl bg-cream-50 border border-cream-200 space-y-1.5">
            <label className="block text-xs font-black text-darkbrown-900">
              Sponsor Member ID
            </label>
            <div className="relative">
              <input
                type="text"
                placeholder="e.g. MG00001 (Optional)"
                value={sponsorId}
                onChange={(e) => setSponsorId(e.target.value.toUpperCase())}
                readOnly={!!initialSponsorId}
                className={`w-full px-3.5 py-2.5 rounded-xl border text-xs font-mono font-bold focus:outline-none uppercase ${
                  initialSponsorId
                    ? 'bg-cream-100 text-amber-900 border-amber-300 cursor-not-allowed'
                    : 'bg-white border-cream-300 focus:ring-2 focus:ring-amber-500'
                }`}
              />
              {isValidatingSponsor && (
                <div className="absolute right-3 top-2.5 text-[10px] text-gray-400">Verifying...</div>
              )}
            </div>

            {/* Sponsor Validation Feedback */}
            {sponsorInfo && (
              <div className="text-[11px] pt-1">
                {sponsorInfo.valid ? (
                  <span className="text-emerald-700 font-bold flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Verified Sponsor: <strong>{sponsorInfo.name}</strong></span>
                  </span>
                ) : (
                  <span className="text-red-600 font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5 text-red-500" />
                    <span>{sponsorInfo.error}</span>
                  </span>
                )}
              </div>
            )}
          </div>

          {/* BASIC INFORMATION */}
          <div className="space-y-3">
            <div>
              <label className="block text-xs font-bold text-darkbrown-900 mb-1">
                Full Name <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  placeholder="e.g. Ramesh Kumar"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-cream-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <User className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-darkbrown-900 mb-1">
                  Email Address <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    placeholder="name@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-cream-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                  />
                  <Mail className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-darkbrown-900 mb-1">
                  Mobile Number <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type="tel"
                    required
                    placeholder="10-digit Mobile"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-cream-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500 font-mono"
                  />
                  <Phone className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-darkbrown-900 mb-1">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type="password"
                  required
                  placeholder="Create a secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-cream-300 text-xs focus:outline-none focus:ring-2 focus:ring-amber-500"
                />
                <Lock className="w-4 h-4 text-gray-400 absolute left-3 top-2.5" />
              </div>
            </div>
          </div>

          {/* TOGGLE OPTIONAL ADDRESS & BANK */}
          <div className="pt-2">
            <button
              type="button"
              onClick={() => setShowAdditional(!showAdditional)}
              className="text-xs font-bold text-amber-700 hover:text-amber-800 flex items-center gap-1"
            >
              <span>{showAdditional ? '▼ Hide' : '▶ Add'} Bank & Address Details (Optional)</span>
            </button>
          </div>

          {showAdditional && (
            <div className="p-4 rounded-2xl bg-cream-50 border border-cream-200 space-y-3 animate-in fade-in duration-200">
              <h4 className="text-xs font-black text-darkbrown-900 flex items-center gap-1.5">
                <Home className="w-3.5 h-3.5 text-amber-600" />
                <span>Delivery Address</span>
              </h4>
              <input
                type="text"
                placeholder="Address Line 1"
                value={addressLine1}
                onChange={(e) => setAddressLine1(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs bg-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="City"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="Pincode"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs bg-white font-mono"
                />
              </div>

              <h4 className="text-xs font-black text-darkbrown-900 flex items-center gap-1.5 pt-2 border-t border-cream-200">
                <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                <span>Bank & UPI Details (For Incentive Payouts)</span>
              </h4>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Bank Name (e.g. SBI)"
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs bg-white"
                />
                <input
                  type="text"
                  placeholder="IFSC Code"
                  value={bankIfsc}
                  onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs bg-white font-mono uppercase"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Bank Account Number"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs bg-white font-mono"
                />
                <input
                  type="text"
                  placeholder="UPI ID (e.g. name@upi)"
                  value={upiId}
                  onChange={(e) => setUpiId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-cream-300 text-xs bg-white font-mono"
                />
              </div>
            </div>
          )}

          {/* SUBMIT BUTTON */}
          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3 rounded-2xl bg-magizh-700 hover:bg-magizh-800 text-white font-black text-sm shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50"
          >
            {isLoading ? (
              <span>Creating Account...</span>
            ) : (
              <>
                <span>Complete Registration & Generate MG ID</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* FOOTER SWITCH */}
        <div className="text-center pt-2 border-t border-cream-200">
          <p className="text-xs text-gray-500">
            Already have an account?{' '}
            <button
              onClick={onSwitchToLogin}
              className="font-bold text-amber-700 hover:underline"
            >
              Sign In here
            </button>
          </p>
        </div>
      </div>
    </div>
  );
};
