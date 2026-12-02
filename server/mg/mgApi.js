import express from 'express';
import { getDb, persistDatabase } from '../db.js';
import { requireUnifiedAdminAuth, maskAccountNumber } from './mgAuth.js';
import { membershipService } from './services/membershipService.js';
import { referralService } from './services/referralService.js';
import { mgSeniorityQueueService } from './services/mgSeniorityQueueService.js';
import { mgWalletService } from './services/mgWalletService.js';
import { memberBankService } from './services/memberBankService.js';

export const mgApiRouter = express.Router();

// Read-only Total Income Display helper (NEVER modifies or merges real wallet ledgers)
export function buildIncomeDisplaySummary(memberId, walletsObj = null) {
  const cleanId = (memberId || '').trim().toUpperCase();
  const wallets = walletsObj || mgWalletService.getWallets(cleanId);
  const referralIncome = Number(wallets?.withdrawalCashBalance || 0);

  let levelIncentiveIncome = 0;
  let currentLevelEligibility = null;
  let currentLevel = 1;
  try {
    const overview = mgSeniorityQueueService.getMemberIncentiveOverview(cleanId);
    if (overview) {
      levelIncentiveIncome = Number(overview.balances?.approvedIncentive || 0);
      currentLevelEligibility = overview.currentLevelEligibility || null;
      currentLevel = overview.currentLevelEligibility?.levelNumber || 1;
    }
  } catch (_) {}

  const totalIncomeDisplay = Math.round((levelIncentiveIncome + referralIncome) * 100) / 100;

  return {
    isDisplayOnly: true,
    levelIncentiveIncome,
    referralIncome,
    totalIncomeDisplay,
    referralMinWithdrawal: 500,
    referralWithdrawalEligible: referralIncome >= 500,
    levelWithdrawalEligible: Boolean(currentLevelEligibility?.isEligible),
    currentLevel,
    currentLevelEligibility
  };
}

// ===========================================================================
// 1. UNIFIED SHOPPING-TO-MG-MEMBERSHIP IDENTITY BRIDGE (NO SECOND LOGIN)
// ===========================================================================
mgApiRouter.get('/bridge/status/:shoppingUserId', (req, res) => {
  try {
    const shoppingUserId = (req.params.shoppingUserId || '').trim();
    const email = req.query.email ? String(req.query.email) : null;
    const phone = req.query.phone ? String(req.query.phone) : null;

    const member = membershipService.getMemberByShoppingUser(shoppingUserId, email, phone);
    if (!member) {
      return res.json({
        success: true,
        hasMembershipProfile: false,
        member: null
      });
    }

    const wallets = mgWalletService.getWallets(member.member_id);
    const referral = referralService.getReferralSummary(member.member_id);
    const incomeSummary = buildIncomeDisplaySummary(member.member_id, wallets);

    return res.json({
      success: true,
      hasMembershipProfile: true,
      member,
      wallets,
      referral,
      incomeSummary
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/bridge/join', (req, res) => {
  try {
    const { shoppingUserId, name, email, phone, sponsorId, address, bankDetails } = req.body;
    const result = membershipService.joinFromShoppingUser({
      shoppingUserId,
      name,
      email,
      phone,
      sponsorId,
      address,
      bankDetails
    });
    const member = result.member;
    const wallets = mgWalletService.getWallets(member.member_id);
    const incomeSummary = buildIncomeDisplaySummary(member.member_id, wallets);

    res.status(result.alreadyRegistered ? 200 : 201).json({
      success: true,
      alreadyRegistered: result.alreadyRegistered,
      duplicatePrevented: result.duplicatePrevented,
      member,
      wallets,
      incomeSummary
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ===========================================================================
// 2. USER PROFILE & DUAL BANK ACCOUNT MANAGEMENT
// ===========================================================================
mgApiRouter.get('/user/profile/:memberId', (req, res) => {
  try {
    const cleanId = (req.params.memberId || '').trim();
    const profile = membershipService.getUserProfile(cleanId);
    if (!profile) {
      return res.status(404).json({ success: false, error: 'MG Member not found' });
    }
    const wallets = mgWalletService.getWallets(profile.member_id);
    const referral = referralService.getReferralSummary(profile.member_id);
    const incomeSummary = buildIncomeDisplaySummary(profile.member_id, wallets);
    const bankAccounts = memberBankService.getMemberBankAccounts(profile.member_id, { revealFull: false });
    if (profile.bank_account_number) {
      profile.bank_account_number_masked = maskAccountNumber(profile.bank_account_number);
    }
    res.json({ success: true, profile, wallets, referral, incomeSummary, bankAccounts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/user/bank-accounts/:memberId', (req, res) => {
  try {
    const cleanId = req.params.memberId.trim().toUpperCase();
    const accounts = memberBankService.getMemberBankAccounts(cleanId, { revealFull: true });
    res.json({ success: true, bankAccounts: accounts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.put('/user/profile/:memberId', (req, res) => {
  try {
    const cleanId = req.params.memberId.trim().toUpperCase();
    const { address, bankDetails, bankAccounts, primaryBankSlot } = req.body;
    const db = getDb();
    const nowIso = new Date().toISOString();

    if (address) {
      db.run(`
        UPDATE mg_members SET
          address_line1 = COALESCE(?, address_line1),
          address_line2 = COALESCE(?, address_line2),
          city = COALESCE(?, city),
          state = COALESCE(?, state),
          pincode = COALESCE(?, pincode),
          updated_at = ?
        WHERE UPPER(member_id) = ?
      `, [
        address?.line1 ?? null,
        address?.line2 ?? null,
        address?.city ?? null,
        address?.state ?? null,
        address?.pincode ?? null,
        nowIso, cleanId
      ]);
      persistDatabase();
    }

    let savedBanks = null;
    if (Array.isArray(bankAccounts) && bankAccounts.length > 0) {
      savedBanks = memberBankService.saveMemberBankAccounts(
        cleanId,
        { accounts: bankAccounts, primarySlot: primaryBankSlot },
        `MEMBER:${cleanId}`
      );
    } else if (bankDetails) {
      savedBanks = memberBankService.saveMemberBankAccounts(
        cleanId,
        { bankDetails },
        `MEMBER:${cleanId}`
      );
    }

    res.json({ success: true, message: 'Profile & Bank details updated successfully', bankAccounts: savedBanks });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ===========================================================================
// 3. REFERRAL VALIDATION & TRACKING
// ===========================================================================
mgApiRouter.get('/referral/validate/:sponsorCode', (req, res) => {
  try {
    const result = referralService.validateSponsor(req.params.sponsorCode);
    if (!result.valid) {
      return res.status(404).json({ success: false, valid: false, error: result.error });
    }
    res.json({
      success: true,
      valid: true,
      sponsorCode: result.sponsor.member_id,
      sponsorName: result.sponsor.name,
      isActive: result.sponsor.isActive
    });
  } catch (err) {
    res.status(500).json({ success: false, valid: false, error: err.message });
  }
});

mgApiRouter.get('/referral/summary/:memberId', (req, res) => {
  try {
    const summary = referralService.getReferralSummary(req.params.memberId);
    if (!summary) return res.status(404).json({ success: false, error: 'Member not found' });
    res.json({ success: true, referral: summary });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ===========================================================================
// 4. MEMBERSHIP ACTIVATION (QR PAYMENT CONFIG + DIRECT SCREENSHOT UPLOAD)
// ===========================================================================
mgApiRouter.get('/membership/payment-config', (req, res) => {
  try {
    const config = membershipService.getPaymentConfig(true);
    res.json({ success: true, config });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/membership/submit-payment', (req, res) => {
  try {
    const memberId = req.body.memberId || req.body.member_id;
    const {
      paymentUtr,
      paymentScreenshotUrl,
      paymentScreenshotData,
      paymentScreenshotFilename,
      paymentMethod
    } = req.body;
    if (!memberId) {
      return res.status(400).json({ success: false, error: 'Member ID is required.' });
    }
    const result = membershipService.submitPaymentProof(memberId, {
      paymentUtr,
      paymentScreenshotUrl,
      paymentScreenshotData,
      paymentScreenshotFilename,
      paymentMethod
    });
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ===========================================================================
// 5. MG LEVEL TRACKING & SENIORITY
// ===========================================================================
mgApiRouter.get('/seniority/levels', (req, res) => {
  try {
    const levels = mgSeniorityQueueService.getAllLevels();
    res.json({ success: true, levels });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/seniority/level/:levelNumber', (req, res) => {
  try {
    const level = mgSeniorityQueueService.getLevel(req.params.levelNumber);
    if (!level) return res.status(404).json({ success: false, error: 'Level not found' });
    res.json({ success: true, level });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/seniority/member/:memberId', (req, res) => {
  try {
    const overview = mgSeniorityQueueService.getMemberIncentiveOverview(req.params.memberId);
    if (!overview) return res.status(404).json({ success: false, error: 'Member not found' });
    const referral = referralService.getReferralSummary(req.params.memberId);
    res.json({ success: true, overview, referral });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/seniority/withdrawal/submit', (req, res) => {
  try {
    const { memberId, currentLevel, chosenOption, bankDetails } = req.body;
    const result = mgSeniorityQueueService.submitIncentiveWithdrawal(memberId, currentLevel, chosenOption, bankDetails);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ===========================================================================
// 6. SEPARATE 3-WALLET LEDGERS & REFERRAL INCOME WITHDRAWAL
// ===========================================================================
mgApiRouter.get('/wallets/:memberId', (req, res) => {
  try {
    const cleanId = req.params.memberId.trim().toUpperCase();
    const wallets = mgWalletService.getWallets(cleanId);
    const transactions = mgWalletService.getTransactions(cleanId);
    const incomeSummary = buildIncomeDisplaySummary(cleanId, wallets);
    res.json({ success: true, wallets, transactions, incomeSummary });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/wallets/withdraw-referral-income', (req, res) => {
  try {
    const { memberId, amount, bankDetails } = req.body;
    const cleanId = (memberId || '').trim().toUpperCase();
    const result = mgWalletService.submitReferralIncomeWithdrawal(cleanId, amount, bankDetails);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ===========================================================================
// 7. PROTECTED UNIFIED ADMIN MG MEMBERSHIP CONSOLE APIs
//    All endpoints strictly protected by Project A's Unified Admin Auth!
// ===========================================================================
mgApiRouter.get('/user/verify-for-adjustment/:memberId', requireUnifiedAdminAuth, (req, res) => {
  try {
    const cleanId = (req.params.memberId || '').trim().toUpperCase();
    const profile = membershipService.getUserProfile(cleanId);
    if (!profile) {
      return res.status(404).json({ success: false, exists: false, error: `Member ${cleanId} Not Found` });
    }
    const wallets = mgWalletService.getWallets(cleanId);
    res.json({
      success: true,
      exists: true,
      member: {
        id: profile.id,
        memberId: profile.member_id,
        name: profile.name,
        email: profile.email,
        phone: profile.phone,
        status: profile.membership_status,
        level: profile.mg_level,
        wallets: {
          shoppingCash: wallets?.shoppingCashBalance || 0,
          mgCoin: wallets?.mgCoinBalance || 0,
          withdrawalCash: wallets?.withdrawalCashBalance || 0
        }
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/dashboard-stats', requireUnifiedAdminAuth, (req, res) => {
  try {
    const db = getDb();
    const totalMembers = db.exec("SELECT COUNT(*) FROM mg_members WHERE member_id != 'MG00000'")[0]?.values[0]?.[0] || 0;
    const activeMembers = db.exec("SELECT COUNT(*) FROM mg_members WHERE membership_status = 'ACTIVE' AND member_id != 'MG00000'")[0]?.values[0]?.[0] || 0;
    const pendingApps = db.exec("SELECT COUNT(*) FROM mg_membership_applications WHERE status = 'PENDING'")[0]?.values[0]?.[0] || 0;
    const pendingWithdrawals = db.exec("SELECT COUNT(*) FROM mg_incentive_withdrawal_requests WHERE cash_paid_status = 'UNPAID'")[0]?.values[0]?.[0] || 0;
    const solvency = mgSeniorityQueueService.getSolvencyOverview();

    res.json({
      success: true,
      stats: {
        totalMembers,
        activeMembers,
        pendingApplications: pendingApps,
        pendingWithdrawals,
        solvency
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/members', requireUnifiedAdminAuth, (req, res) => {
  try {
    const db = getDb();
    const status = req.query.status;
    let sql = "SELECT * FROM mg_members WHERE member_id != 'MG00000'";
    const params = [];
    if (status && status !== 'ALL') {
      sql += ' AND membership_status = ?';
      params.push(status);
    }
    sql += ' ORDER BY created_at DESC';

    const r = db.exec(sql, params);
    if (!r[0]) return res.json({ success: true, members: [] });
    const cols = r[0].columns;
    const members = r[0].values.map(row => {
      const obj = {};
      cols.forEach((c, idx) => obj[c] = row[idx]);
      if (obj.bank_account_number) {
        obj.bank_account_number = maskAccountNumber(obj.bank_account_number);
      }
      return obj;
    });

    res.json({ success: true, members });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/members/:memberId/details', requireUnifiedAdminAuth, (req, res) => {
  try {
    const cleanId = (req.params.memberId || '').trim().toUpperCase();
    const canViewFullBank = Boolean(req.adminSession?.canViewFullBank);
    const origin = `${req.protocol}://${req.get('host')}`;
    const details = memberBankService.getAdminFullMemberDetails(cleanId, {
      canViewFullBank,
      origin
    });
    if (!details) {
      return res.status(404).json({ success: false, error: `Member ${cleanId} not found.` });
    }
    res.json({ success: true, details });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/applications', requireUnifiedAdminAuth, (req, res) => {
  try {
    const apps = membershipService.getAllApplications(req.query.status);
    res.json({ success: true, applications: apps });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/admin/applications/:id/approve', requireUnifiedAdminAuth, (req, res) => {
  try {
    const adminId = req.adminSession?.name || req.headers['x-admin-id'] || 'Admin';
    const result = membershipService.approveApplication(req.params.id, adminId, req.body.notes);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/admin/applications/:id/reject', requireUnifiedAdminAuth, (req, res) => {
  try {
    const adminId = req.adminSession?.name || req.headers['x-admin-id'] || 'Admin';
    const result = membershipService.rejectApplication(req.params.id, adminId, req.body.reason);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/withdrawals', requireUnifiedAdminAuth, (req, res) => {
  try {
    const rawRequests = mgSeniorityQueueService.getAllWithdrawalRequests();
    const requests = rawRequests.map((w) => ({
      ...w,
      bank_account_number_masked: maskAccountNumber(w.bank_account_number),
      bank_account_number: maskAccountNumber(w.bank_account_number)
    }));
    res.json({ success: true, requests });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/withdrawals/:requestCode/review', requireUnifiedAdminAuth, (req, res) => {
  try {
    const db = getDb();
    const reqCode = (req.params.requestCode || '').trim();
    const reqRes = db.exec('SELECT * FROM mg_incentive_withdrawal_requests WHERE request_code = ?', [reqCode]);
    if (!reqRes[0] || !reqRes[0].values[0]) {
      return res.status(404).json({ success: false, error: `Withdrawal request ${reqCode} not found.` });
    }
    const cols = reqRes[0].columns;
    const wReq = {};
    cols.forEach((c, idx) => (wReq[c] = reqRes[0].values[0][idx]));

    const canViewFullBank = Boolean(req.adminSession?.canViewFullBank);
    const maskedReqAcc = maskAccountNumber(wReq.bank_account_number);
    wReq.bank_account_number_masked = maskedReqAcc;
    if (!canViewFullBank) {
      wReq.bank_account_number = maskedReqAcc;
    }

    const origin = `${req.protocol}://${req.get('host')}`;
    const memberDetails = memberBankService.getAdminFullMemberDetails(wReq.member_id, {
      canViewFullBank,
      origin
    });

    res.json({
      success: true,
      request: wReq,
      memberBankDetails: memberDetails ? {
        memberName: memberDetails.profile.full_name,
        memberPhone: memberDetails.profile.mobile_number,
        bankAccounts: memberDetails.bankAccounts,
        primaryBankAccount: memberDetails.primaryBankAccount,
        canViewFullAccountNumber: canViewFullBank
      } : null
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/admin/withdrawals/pay', requireUnifiedAdminAuth, (req, res) => {
  try {
    const { requestCode, utr, remarks } = req.body;
    if (!requestCode || !utr) {
      return res.status(400).json({ success: false, error: 'requestCode and utr are required.' });
    }
    const adminId = req.adminSession?.name || req.headers['x-admin-id'] || 'Admin';
    const result = mgSeniorityQueueService.recordCashPayment(requestCode, utr, adminId, remarks);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

mgApiRouter.put('/admin/level/:levelNumber', requireUnifiedAdminAuth, (req, res) => {
  try {
    const adminId = req.adminSession?.name || req.headers['x-admin-id'] || 'Admin';
    const updated = mgSeniorityQueueService.updateLevel(req.params.levelNumber, req.body, adminId, req.body.reason);
    res.json({ success: true, level: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/admin/level', requireUnifiedAdminAuth, (req, res) => {
  try {
    const adminId = req.adminSession?.name || req.headers['x-admin-id'] || 'Admin';
    const created = mgSeniorityQueueService.addLevel(req.body, adminId);
    res.json({ success: true, level: created });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/queue/:levelNumber', requireUnifiedAdminAuth, (req, res) => {
  try {
    const db = getDb();
    const lvl = Number(req.params.levelNumber);
    const qRes = db.exec(`
      SELECT q.*, u.name as member_name, u.phone as member_phone
      FROM mg_member_seniority_queue q
      LEFT JOIN mg_members u ON q.member_id = u.member_id
      WHERE q.level_number = ?
      ORDER BY q.seniority_number ASC
    `, [lvl]);
    const queue = [];
    if (qRes[0]) {
      const cols = qRes[0].columns;
      qRes[0].values.forEach(row => {
        const item = {};
        cols.forEach((c, idx) => item[c] = row[idx]);
        queue.push(item);
      });
    }

    const sRes = db.exec('SELECT * FROM mg_seniority_slot_ledger WHERE level_number = ? ORDER BY slot_id DESC', [lvl]);
    const slots = [];
    if (sRes[0]) {
      const sCols = sRes[0].columns;
      sRes[0].values.forEach(row => {
        const item = {};
        sCols.forEach((c, idx) => item[c] = row[idx]);
        slots.push(item);
      });
    }

    res.json({ success: true, levelNumber: lvl, queue, slots });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/solvency', requireUnifiedAdminAuth, (req, res) => {
  try {
    const solvency = mgSeniorityQueueService.getSolvencyOverview();
    res.json({ success: true, solvency });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/admin/solvency/record', requireUnifiedAdminAuth, (req, res) => {
  try {
    const { orderId, grossSales, cogsRatio, opexRatio, budgetRatio } = req.body;
    const result = mgSeniorityQueueService.recordRetailSalesProfit(orderId, grossSales, cogsRatio, opexRatio, budgetRatio);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

mgApiRouter.post('/admin/wallet/adjust', requireUnifiedAdminAuth, (req, res) => {
  try {
    const { memberId, walletType, type, amount, category, description } = req.body;
    const adminId = req.adminSession?.name || req.headers['x-admin-id'] || 'Admin';
    const result = mgWalletService.adjustWallet(memberId, walletType, type, amount, category, description, adminId);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/audit-logs', requireUnifiedAdminAuth, (req, res) => {
  try {
    const db = getDb();
    const resLogs = db.exec('SELECT * FROM mg_admin_configuration_audit ORDER BY audit_id DESC LIMIT 100');
    if (!resLogs[0]) return res.json({ success: true, logs: [] });
    const cols = resLogs[0].columns;
    const logs = resLogs[0].values.map(row => {
      const obj = {};
      cols.forEach((c, idx) => obj[c] = row[idx]);
      return obj;
    });
    res.json({ success: true, logs });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/payment-config', requireUnifiedAdminAuth, (req, res) => {
  try {
    const config = membershipService.getPaymentConfig(false);
    res.json({ success: true, config });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.put('/admin/payment-config', requireUnifiedAdminAuth, (req, res) => {
  try {
    const adminId = req.adminSession?.name || req.headers['x-admin-id'] || 'Admin';
    const updated = membershipService.updatePaymentConfig(req.body, adminId);
    res.json({ success: true, config: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// 7-SUBMENU ADMIN REFERRAL NETWORK & TRACKING
mgApiRouter.get('/admin/referrals/overview', requireUnifiedAdminAuth, (req, res) => {
  try {
    const stats = referralService.getReferralCountsSummary();
    res.json({ success: true, stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/referrals/members', requireUnifiedAdminAuth, (req, res) => {
  try {
    const members = referralService.getAllReferralMembers();
    res.json({ success: true, members });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/referrals/sponsors', requireUnifiedAdminAuth, (req, res) => {
  try {
    const sponsors = referralService.getSponsorDetailsList();
    res.json({ success: true, sponsors });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/referrals/income-ledger', requireUnifiedAdminAuth, (req, res) => {
  try {
    const limit = Number(req.query.limit) || 100;
    const ledger = referralService.getReferralIncomeLedger(limit);
    res.json({ success: true, ledger });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/referrals/level-report', requireUnifiedAdminAuth, (req, res) => {
  try {
    const report = referralService.getLevelwiseReferralReport();
    res.json({ success: true, report });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/referrals/pending-vs-approved', requireUnifiedAdminAuth, (req, res) => {
  try {
    const data = referralService.getPendingVsApprovedReferrals();
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

mgApiRouter.get('/admin/referrals/search/:query', requireUnifiedAdminAuth, (req, res) => {
  try {
    const result = referralService.searchMemberReferralTree(req.params.query);
    if (!result) return res.status(404).json({ success: false, error: 'Member not found in referral network' });
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
