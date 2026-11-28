import { getDb, persistDatabase } from '../db.js';

export const referralService = {
  // 1. Generate Safe, Unique Sequential MG Member ID
  generateNextMemberId() {
    const db = getDb();
    if (!db) throw new Error('Database not initialized');

    const res = db.exec("SELECT member_id FROM users WHERE member_id LIKE 'MG%' ORDER BY id DESC");
    let maxNum = 0;

    if (res[0] && res[0].values) {
      for (const row of res[0].values) {
        const idStr = row[0];
        const match = idStr.match(/^MG(\d+)$/i);
        if (match) {
          const num = parseInt(match[1], 10);
          if (num > maxNum) maxNum = num;
        }
      }
    }

    const nextNum = maxNum + 1;
    return `MG${String(nextNum).padStart(5, '0')}`;
  },

  // 2. Validate Sponsor ID
  validateSponsor(sponsorId, selfMemberId = null) {
    const db = getDb();
    if (!db) return { valid: false, error: 'Database not available' };

    if (!sponsorId || typeof sponsorId !== 'string') {
      return { valid: false, error: 'Sponsor ID is required' };
    }

    const cleanSponsor = sponsorId.trim().toUpperCase();

    // Prevent self-referral
    if (selfMemberId && cleanSponsor === selfMemberId.trim().toUpperCase()) {
      return { valid: false, error: 'Self-referral is strictly prohibited.' };
    }

    const res = db.exec('SELECT id, member_id, name, email, phone, membership_status FROM users WHERE UPPER(member_id) = ?', [cleanSponsor]);
    if (!res[0] || !res[0].values[0]) {
      return { valid: false, error: `Sponsor ID "${cleanSponsor}" not found.` };
    }

    const [id, member_id, name, email, phone, status] = res[0].values[0];

    return {
      valid: true,
      sponsor: {
        id,
        member_id,
        name,
        email,
        phone,
        status,
        isActive: status === 'ACTIVE'
      }
    };
  },

  // 3. Four-Tier Referral Commission Distribution (Strict 4 Tiers)
  distributeFourTierReferrals(sourceActivationId, newMemberId, directSponsorId) {
    const db = getDb();
    if (!db) return { success: false, error: 'Database not initialized' };

    const tierRates = [
      { tier: 1, amount: 100.0 },
      { tier: 2, amount: 50.0 },
      { tier: 3, amount: 25.0 },
      { tier: 4, amount: 25.0 }
    ];

    let currentBeneficiary = directSponsorId ? directSponsorId.trim().toUpperCase() : null;
    const nowIso = new Date().toISOString();
    const distributed = [];

    for (const rate of tierRates) {
      if (!currentBeneficiary) break;

      // Lookup beneficiary in database
      const userRes = db.exec('SELECT id, member_id, name, sponsor_id, membership_status FROM users WHERE UPPER(member_id) = ?', [currentBeneficiary]);
      if (!userRes[0] || !userRes[0].values[0]) break;

      const [beneficiaryUserId, beneficiaryMemberId, beneficiaryName, nextSponsorId, beneficiaryStatus] = userRes[0].values[0];

      // Insert into four_tier_referral_ledger
      try {
        db.run(`
          INSERT INTO four_tier_referral_ledger (
            source_activation_id, new_member_id, beneficiary_member_id,
            referral_tier, incentive_amount, commission_status, created_at
          ) VALUES (?, ?, ?, ?, ?, 'CREDITED', ?)
        `, [sourceActivationId, newMemberId, beneficiaryMemberId, rate.tier, rate.amount, nowIso]);

        // Credit beneficiary wallet (Withdrawal Cash)
        db.run(`
          INSERT INTO unified_wallets (user_id, member_id, shopping_cash_balance, mg_coin_balance, withdrawal_cash_balance, lifetime_earnings, updated_at)
          VALUES (?, ?, 0.0, 0.0, ?, ?, ?)
          ON CONFLICT(member_id) DO UPDATE SET
            withdrawal_cash_balance = withdrawal_cash_balance + ?,
            lifetime_earnings = lifetime_earnings + ?,
            updated_at = ?
        `, [
          beneficiaryUserId, beneficiaryMemberId, rate.amount, rate.amount, nowIso,
          rate.amount, rate.amount, nowIso
        ]);

        // Fetch balance after
        const balRes = db.exec('SELECT withdrawal_cash_balance FROM unified_wallets WHERE member_id = ?', [beneficiaryMemberId]);
        const balanceAfter = balRes[0]?.values[0]?.[0] || rate.amount;

        // Log transaction
        db.run(`
          INSERT INTO unified_wallet_transactions (
            member_id, wallet_type, type, category, amount, balance_after,
            reference_id, description, created_at
          ) VALUES (?, 'WITHDRAWAL_CASH', 'CREDIT', 'REFERRAL_INCENTIVE', ?, ?, ?, ?, ?)
        `, [
          beneficiaryMemberId,
          rate.amount,
          balanceAfter,
          sourceActivationId,
          `Tier ${rate.tier} Direct/Team Referral Commission from ${newMemberId}`,
          nowIso
        ]);

        distributed.push({
          tier: rate.tier,
          beneficiary: beneficiaryMemberId,
          name: beneficiaryName,
          amount: rate.amount
        });
      } catch (err) {
        console.error(`[ReferralService] Failed to credit tier ${rate.tier} to ${beneficiaryMemberId}:`, err);
      }

      currentBeneficiary = nextSponsorId ? nextSponsorId.trim().toUpperCase() : null;
    }

    persistDatabase();
    return { success: true, sourceActivationId, newMemberId, distributed };
  },

  // 4. Get 4-Tier Referral Network
  getReferralNetwork(memberId) {
    const db = getDb();
    if (!db) return { tiers: { 1: [], 2: [], 3: [], 4: [] }, totalCount: 0 };

    const cleanMemberId = memberId.trim().toUpperCase();
    const network = { 1: [], 2: [], 3: [], 4: [] };

    // Tier 1: Direct Referrals
    const t1Res = db.exec(`
      SELECT member_id, name, email, phone, membership_status, created_at
      FROM users WHERE UPPER(sponsor_id) = ? ORDER BY id DESC
    `, [cleanMemberId]);

    if (t1Res[0]) {
      const cols = t1Res[0].columns;
      for (const row of t1Res[0].values) {
        const item = {};
        cols.forEach((c, i) => item[c] = row[i]);
        network[1].push(item);
      }
    }

    // Tier 2: Referrals of Tier 1
    const t1Ids = network[1].map(m => m.member_id.toUpperCase());
    if (t1Ids.length > 0) {
      const placeholders = t1Ids.map(() => '?').join(',');
      const t2Res = db.exec(`
        SELECT member_id, name, email, phone, membership_status, created_at, sponsor_id
        FROM users WHERE UPPER(sponsor_id) IN (${placeholders}) ORDER BY id DESC
      `, t1Ids);
      if (t2Res[0]) {
        const cols = t2Res[0].columns;
        for (const row of t2Res[0].values) {
          const item = {};
          cols.forEach((c, i) => item[c] = row[i]);
          network[2].push(item);
        }
      }
    }

    // Tier 3: Referrals of Tier 2
    const t2Ids = network[2].map(m => m.member_id.toUpperCase());
    if (t2Ids.length > 0) {
      const placeholders = t2Ids.map(() => '?').join(',');
      const t3Res = db.exec(`
        SELECT member_id, name, email, phone, membership_status, created_at, sponsor_id
        FROM users WHERE UPPER(sponsor_id) IN (${placeholders}) ORDER BY id DESC
      `, t2Ids);
      if (t3Res[0]) {
        const cols = t3Res[0].columns;
        for (const row of t3Res[0].values) {
          const item = {};
          cols.forEach((c, i) => item[c] = row[i]);
          network[3].push(item);
        }
      }
    }

    // Tier 4: Referrals of Tier 3
    const t3Ids = network[3].map(m => m.member_id.toUpperCase());
    if (t3Ids.length > 0) {
      const placeholders = t3Ids.map(() => '?').join(',');
      const t4Res = db.exec(`
        SELECT member_id, name, email, phone, membership_status, created_at, sponsor_id
        FROM users WHERE UPPER(sponsor_id) IN (${placeholders}) ORDER BY id DESC
      `, t3Ids);
      if (t4Res[0]) {
        const cols = t4Res[0].columns;
        for (const row of t4Res[0].values) {
          const item = {};
          cols.forEach((c, i) => item[c] = row[i]);
          network[4].push(item);
        }
      }
    }

    const totalCount = network[1].length + network[2].length + network[3].length + network[4].length;
    return { tiers: network, totalCount };
  },

  // 5. Get Member Referral Summary & Earnings
  getReferralSummary(memberId) {
    const db = getDb();
    if (!db) return null;

    const cleanMemberId = memberId.trim().toUpperCase();

    // Direct count
    const dRes = db.exec("SELECT COUNT(*) FROM users WHERE UPPER(sponsor_id) = ?", [cleanMemberId]);
    const directCount = dRes[0]?.values[0]?.[0] || 0;

    // Active direct count
    const aRes = db.exec("SELECT COUNT(*) FROM users WHERE UPPER(sponsor_id) = ? AND membership_status = 'ACTIVE'", [cleanMemberId]);
    const activeDirectCount = aRes[0]?.values[0]?.[0] || 0;

    // Total referral earnings
    const eRes = db.exec("SELECT COALESCE(SUM(incentive_amount), 0) FROM four_tier_referral_ledger WHERE UPPER(beneficiary_member_id) = ?", [cleanMemberId]);
    const totalEarned = eRes[0]?.values[0]?.[0] || 0.0;

    const network = this.getReferralNetwork(cleanMemberId);

    return {
      memberId: cleanMemberId,
      directReferralsCount: directCount,
      activeDirectCount,
      totalNetworkCount: network.totalCount,
      totalReferralEarnings: totalEarned,
      network: network.tiers,
      threeReferralRequirement: {
        required: 3,
        completed: activeDirectCount,
        percent: Math.min(100, Math.round((activeDirectCount / 3) * 100)),
        status: activeDirectCount >= 3 ? 'QUALIFIED' : 'IN_PROGRESS',
        isBlocking: false // Tracking and reporting only mode
      }
    };
  }
};
