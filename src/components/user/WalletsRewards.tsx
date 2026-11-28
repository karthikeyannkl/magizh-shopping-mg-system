import React, { useState, useEffect } from 'react';
import { Wallet, Coins, CreditCard, ArrowDownLeft, ArrowUpRight, Clock, RefreshCw, ShoppingBag } from 'lucide-react';
import { UserProfile, MemberWallet, WalletTransaction } from '../../types';

interface WalletsRewardsProps {
  user: UserProfile;
}

export const WalletsRewards: React.FC<WalletsRewardsProps> = ({ user }) => {
  const [wallet, setWallet] = useState<MemberWallet | null>(null);
  const [transactions, setTransactions] = useState<WalletTransaction[]>([]);
  const [activeWalletFilter, setActiveWalletFilter] = useState<'ALL' | 'SHOPPING_CASH' | 'MG_COIN' | 'WITHDRAWAL_CASH'>('ALL');
  const [isLoading, setIsLoading] = useState(false);

  const fetchWalletData = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/wallets/${user.member_id}`);
      const data = await res.json();
      if (data.success) {
        setWallet(data.wallets);
        setTransactions(data.transactions || []);
      }
    } catch (err) {
      console.error('Failed to load wallet data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWalletData();
  }, [user.member_id]);

  const filteredTx = transactions.filter((tx) =>
    activeWalletFilter === 'ALL' ? true : tx.wallet_type === activeWalletFilter
  );

  return (
    <div className="space-y-6">
      {/* 3-WALLET BALANCES CARD GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* WALLET 1: SHOPPING CASH */}
        <div className="bg-gradient-to-br from-magizh-800 to-magizh-900 text-white p-6 rounded-3xl shadow-lg border border-magizh-600/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-magizh-200 uppercase tracking-wider">
              Shopping Cash
            </span>
            <span className="p-2 rounded-xl bg-white/10 text-white">
              <ShoppingBag className="w-5 h-5" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            ₹{(wallet?.shoppingCashBalance || 0).toLocaleString()}
          </div>
          <p className="text-[11px] text-magizh-200">
            For retail store purchases, millets, podi & natural living foods.
          </p>
        </div>

        {/* WALLET 2: MG COIN */}
        <div className="bg-gradient-to-br from-amber-600 to-amber-700 text-white p-6 rounded-3xl shadow-lg border border-amber-500/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-amber-200 uppercase tracking-wider">
              MG Coin Balance
            </span>
            <span className="p-2 rounded-xl bg-white/10 text-white">
              <Coins className="w-5 h-5 text-amber-300" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white flex items-baseline gap-1">
            <span>{(wallet?.mgCoinBalance || 0).toLocaleString()}</span>
            <span className="text-xs text-amber-200 uppercase font-bold">Coins</span>
          </div>
          <p className="text-[11px] text-amber-100">
            Earned shopping & membership reward points. Redeemable at checkout.
          </p>
        </div>

        {/* WALLET 3: WITHDRAWAL CASH */}
        <div className="bg-gradient-to-br from-darkbrown-800 to-darkbrown-900 text-white p-6 rounded-3xl shadow-lg border border-darkbrown-600/30 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-cream-300 uppercase tracking-wider">
              Withdrawal Cash
            </span>
            <span className="p-2 rounded-xl bg-white/10 text-white">
              <CreditCard className="w-5 h-5 text-emerald-400" />
            </span>
          </div>
          <div className="text-2xl sm:text-3xl font-black text-white">
            ₹{(wallet?.withdrawalCashBalance || 0).toLocaleString()}
          </div>
          <p className="text-[11px] text-cream-200">
            Direct referral commissions & seniority incentives. Transferable to bank.
          </p>
        </div>
      </div>

      {/* TRANSACTION HISTORY */}
      <div className="bg-white rounded-3xl border border-cream-200 shadow-sm overflow-hidden p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-cream-200 pb-4">
          <div>
            <h3 className="text-base font-black text-darkbrown-900">
              Wallet Transaction History
            </h3>
            <p className="text-xs text-gray-500">
              Complete audit ledger of credits and debits across all three wallets.
            </p>
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1 bg-cream-100 p-1 rounded-2xl self-start">
            <button
              onClick={() => setActiveWalletFilter('ALL')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                activeWalletFilter === 'ALL' ? 'bg-white text-darkbrown-900 shadow-2xs' : 'text-gray-500'
              }`}
            >
              All
            </button>
            <button
              onClick={() => setActiveWalletFilter('WITHDRAWAL_CASH')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                activeWalletFilter === 'WITHDRAWAL_CASH' ? 'bg-white text-darkbrown-900 shadow-2xs' : 'text-gray-500'
              }`}
            >
              Cash
            </button>
            <button
              onClick={() => setActiveWalletFilter('MG_COIN')}
              className={`px-3 py-1 rounded-xl text-xs font-bold transition-all ${
                activeWalletFilter === 'MG_COIN' ? 'bg-white text-darkbrown-900 shadow-2xs' : 'text-gray-500'
              }`}
            >
              MG Coin
            </button>
          </div>
        </div>

        {filteredTx.length === 0 ? (
          <div className="p-8 text-center text-gray-400">
            <Clock className="w-8 h-8 mx-auto mb-2 text-gray-300" />
            <p className="text-xs font-bold">No transactions found.</p>
          </div>
        ) : (
          <div className="divide-y divide-cream-100">
            {filteredTx.map((tx) => (
              <div key={tx.tx_id} className="py-3 flex items-center justify-between gap-3 text-xs">
                <div className="flex items-center gap-3">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      tx.type === 'CREDIT' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                    }`}
                  >
                    {tx.type === 'CREDIT' ? (
                      <ArrowDownLeft className="w-4 h-4" />
                    ) : (
                      <ArrowUpRight className="w-4 h-4" />
                    )}
                  </div>
                  <div>
                    <div className="font-bold text-darkbrown-900">{tx.description}</div>
                    <div className="text-[10px] text-gray-400">
                      {new Date(tx.created_at).toLocaleString()} • {tx.wallet_type.replace('_', ' ')}
                    </div>
                  </div>
                </div>

                <div className="text-right">
                  <span
                    className={`font-black text-sm block ${
                      tx.type === 'CREDIT' ? 'text-emerald-700' : 'text-red-700'
                    }`}
                  >
                    {tx.type === 'CREDIT' ? '+' : '-'}₹{tx.amount.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-gray-400">Bal: ₹{tx.balance_after.toLocaleString()}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
