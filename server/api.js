import express from 'express';
import { getDb, persistDatabase } from './db.js';
import { authService, requireAuthorizedAdmin, maskAccountNumber } from './auth.js';
import { membershipService } from './services/membershipService.js';
import { referralService } from './services/referralService.js';
import { mgSeniorityQueueService } from './services/mgSeniorityQueueService.js';
import { mgWalletService } from './services/mgWalletService.js';
import { memberBankService } from './services/memberBankService.js';

export const apiRouter = express.Router();

// Read-only Total Income Display helper (NEVER modifies or merges real wallet ledgers)
function buildIncomeDisplaySummary(memberId, walletsObj = null) {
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

// ---------------------------------------------------------------------------
// 1. Health & Server Status
// ---------------------------------------------------------------------------
apiRouter.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    application: 'MAGIZH SHOPPING – MG MEMBERSHIP & LEVEL TRACKING SYSTEM',
    timestamp: new Date().toISOString(),
    database: getDb() ? 'connected' : 'disconnected',
    version: '1.0.0'
  });
});

apiRouter.get('/version', (req, res) => {
  res.json({
    project: 'MAGIZH SHOPPING – MG MEMBERSHIP & LEVEL TRACKING',
    version: '1.0.0',
    type: 'Standalone New Application',
    memberIdPrefix: 'MG',
    coinName: 'MG Coin',
    b5Integration: 'None',
    status: 'healthy'
  });
});

// ---------------------------------------------------------------------------
// 2. Authentication & User Profile
// ---------------------------------------------------------------------------
apiRouter.post('/auth/register', (req, res) => {
  try {
    const result = membershipService.registerMember(req.body);
    res.status(201).json({ success: true, user: result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/auth/login', (req, res) => {
  try {
    const { identifier, password } = req.body;
    const user = authService.loginUser(identifier, password);
    res.json({ success: true, user });
  } catch (err) {
    res.status(401).json({ success: false, error: err.message });
  }
});

apiRouter.post('/auth/admin-login', (req, res) => {
  try {
    const { username, password } = req.body;
    const admin = authService.loginAdmin(username, password);
    res.json({ success: true, admin });
  } catch (err) {
    res.status(401).json({ success: false, error: err.message });
  }
});

apiRouter.get('/user/profile/:memberId', (req, res) => {
  try {
    const cleanId = req.params.memberId.trim().toUpperCase();
    const db = getDb();
    const resRow = db.exec(`
      SELECT id, member_id, name, email, phone, role, sponsor_id,
             membership_status, membership_activated_at, mg_level,
             address_line1, address_line2, city, state, pincode,
             bank_holder_name, bank_name, bank_account_number, bank_ifsc, upi_id,
             created_at
      FROM users WHERE UPPER(member_id) = ?
    `, [cleanId]);

    if (!resRow[0] || !resRow[0].values[0]) {
      return res.status(404).json({ success: false, error: 'Member not found' });
    }

    const cols = resRow[0].columns;
    const profile = {};
    cols.forEach((c, idx) => profile[c] = resRow[0].values[0][idx]);

    // Attach sponsor name if available
    if (profile.sponsor_id) {
      const spRes = db.exec('SELECT name FROM users WHERE UPPER(member_id) = ?', [profile.sponsor_id.toUpperCase()]);
      profile.sponsor_name = spRes[0]?.values[0]?.[0] || 'Unknown';
    }

    const wallets = mgWalletService.getWallets(cleanId);
    const referral = referralService.getReferralSummary(cleanId);
    const incomeSummary = buildIncomeDisplaySummary(cleanId, wallets);
    const bankAccounts = memberBankService.getMemberBankAccounts(cleanId, { revealFull: false });

    // Mask raw bank account number in general profile response unless member edits own bank via dedicated call
    if (profile.bank_account_number) {
      profile.bank_account_number_masked = maskAccountNumber(profile.bank_account_number);
    }

    res.json({ success: true, profile, wallets, referral, incomeSummary, bankAccounts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/user/bank-accounts/:memberId', (req, res) => {
  try {
    const cleanId = req.params.memberId.trim().toUpperCase();
    const accounts = memberBankService.getMemberBankAccounts(cleanId, { revealFull: true });
    res.json({ success: true, bankAccounts: accounts });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.put('/user/profile/:memberId', (req, res) => {
  try {
    const cleanId = req.params.memberId.trim().toUpperCase();
    const { address, bankDetails, bankAccounts, primaryBankSlot } = req.body;
    const db = getDb();
    const nowIso = new Date().toISOString();

    if (address) {
      db.run(`
        UPDATE users SET
          address_line1 = COALESCE(?, address_line1),
          address_line2 = COALESCE(?, address_line2),
          city = COALESCE(?, city),
          state = COALESCE(?, state),
          pincode = COALESCE(?, pincode),
          updated_at = ?
        WHERE UPPER(member_id) = ?
      `, [
        address?.line1, address?.line2, address?.city, address?.state, address?.pincode,
        nowIso, cleanId
      ]);
      persistDatabase();
    }

    // Save up to 2 member bank accounts + record immutable audit history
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

// ---------------------------------------------------------------------------
// 3. Referral Validation & Tracking
// ---------------------------------------------------------------------------
apiRouter.get('/referral/validate/:sponsorCode', (req, res) => {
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

apiRouter.get('/referral/summary/:memberId', (req, res) => {
  try {
    const summary = referralService.getReferralSummary(req.params.memberId);
    if (!summary) return res.status(404).json({ success: false, error: 'Member not found' });
    res.json({ success: true, referral: summary });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 4. Membership Activation (₹1,100 Payment Proof Submission)
// ---------------------------------------------------------------------------
apiRouter.get('/membership/payment-config', (req, res) => {
  try {
    // Users only see the active Primary Bank Account details
    const config = membershipService.getPaymentConfig(true);
    res.json({ success: true, config });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.post('/membership/submit-payment', (req, res) => {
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

// ---------------------------------------------------------------------------
// 5. MG Level Tracking & Seniority
// ---------------------------------------------------------------------------
apiRouter.get('/seniority/levels', (req, res) => {
  try {
    const levels = mgSeniorityQueueService.getAllLevels();
    res.json({ success: true, levels });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/seniority/level/:levelNumber', (req, res) => {
  try {
    const level = mgSeniorityQueueService.getLevel(req.params.levelNumber);
    if (!level) return res.status(404).json({ success: false, error: 'Level not found' });
    res.json({ success: true, level });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/seniority/member/:memberId', (req, res) => {
  try {
    const overview = mgSeniorityQueueService.getMemberIncentiveOverview(req.params.memberId);
    if (!overview) return res.status(404).json({ success: false, error: 'Member not found' });
    const referral = referralService.getReferralSummary(req.params.memberId);
    res.json({ success: true, overview, referral });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.post('/seniority/withdrawal/submit', (req, res) => {
  try {
    const { memberId, currentLevel, chosenOption, bankDetails } = req.body;
    const result = mgSeniorityQueueService.submitIncentiveWithdrawal(memberId, currentLevel, chosenOption, bankDetails);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 6. Wallets & Transactions
// ---------------------------------------------------------------------------
apiRouter.get('/wallets/:memberId', (req, res) => {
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

// Referral Income Direct Withdrawal (Min ₹500)
apiRouter.post('/wallets/withdraw-referral-income', (req, res) => {
  try {
    const { memberId, amount, bankDetails } = req.body;
    const cleanId = (memberId || '').trim().toUpperCase();
    const result = mgWalletService.submitReferralIncomeWithdrawal(cleanId, amount, bankDetails);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// Member Verification for Admin Wallet Adjustment
apiRouter.get('/user/verify-for-adjustment/:memberId', (req, res) => {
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

// ---------------------------------------------------------------------------
// 7. Admin Management Console APIs
// ---------------------------------------------------------------------------
apiRouter.get('/admin/dashboard-stats', (req, res) => {
  try {
    const db = getDb();
    const totalMembers = db.exec("SELECT COUNT(*) FROM users WHERE role = 'USER'")[0]?.values[0]?.[0] || 0;
    const activeMembers = db.exec("SELECT COUNT(*) FROM users WHERE membership_status = 'ACTIVE'")[0]?.values[0]?.[0] || 0;
    const pendingApps = db.exec("SELECT COUNT(*) FROM membership_applications WHERE status = 'PENDING'")[0]?.values[0]?.[0] || 0;
    const pendingWithdrawals = db.exec("SELECT COUNT(*) FROM incentive_withdrawal_requests WHERE cash_paid_status = 'UNPAID'")[0]?.values[0]?.[0] || 0;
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

apiRouter.get('/admin/members', (req, res) => {
  try {
    const db = getDb();
    const status = req.query.status;
    let sql = 'SELECT * FROM users WHERE role = "USER"';
    const params = [];
    if (status && status !== 'ALL') {
      sql += ' AND membership_status = ?';
      params.push(status);
    }
    sql += ' ORDER BY id DESC';

    const r = db.exec(sql, params);
    if (!r[0]) return res.json({ success: true, members: [] });
    const cols = r[0].columns;
    const members = r[0].values.map(row => {
      const obj = {};
      cols.forEach((c, idx) => obj[c] = row[idx]);
      delete obj.password_hash;
      // Mask sensitive bank account numbers in general list view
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

// AUTHORIZED ADMIN FULL MEMBER PROFILE, BANK DETAILS (UP TO 2 ACCOUNTS) & AUDIT HISTORY
apiRouter.get('/admin/members/:memberId/details', requireAuthorizedAdmin, (req, res) => {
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

apiRouter.get('/admin/applications', (req, res) => {
  try {
    const apps = membershipService.getAllApplications(req.query.status);
    res.json({ success: true, applications: apps });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.post('/admin/applications/:id/approve', (req, res) => {
  try {
    const adminId = req.headers['x-admin-id'] || 'Admin';
    const result = membershipService.approveApplication(req.params.id, adminId, req.body.notes);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/admin/applications/:id/reject', (req, res) => {
  try {
    const adminId = req.headers['x-admin-id'] || 'Admin';
    const result = membershipService.rejectApplication(req.params.id, adminId, req.body.reason);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/withdrawals', (req, res) => {
  try {
    const rawRequests = mgSeniorityQueueService.getAllWithdrawalRequests();
    // Mask account numbers in general withdrawal list view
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

// AUTHORIZED ADMIN WITHDRAWAL REQUEST REVIEW (INCLUDES MEMBER VERIFIED BANK DETAILS)
apiRouter.get('/admin/withdrawals/:requestCode/review', requireAuthorizedAdmin, (req, res) => {
  try {
    const db = getDb();
    const reqCode = (req.params.requestCode || '').trim();
    const reqRes = db.exec('SELECT * FROM incentive_withdrawal_requests WHERE request_code = ?', [reqCode]);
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

apiRouter.post('/admin/withdrawals/pay', (req, res) => {
  try {
    const { requestCode, utr, remarks } = req.body;
    if (!requestCode || !utr) {
      return res.status(400).json({ success: false, error: 'requestCode and utr are required.' });
    }
    const adminId = req.headers['x-admin-id'] || 'Admin';
    const result = mgSeniorityQueueService.recordCashPayment(requestCode, utr, adminId, remarks);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.put('/admin/level/:levelNumber', (req, res) => {
  try {
    const adminId = req.headers['x-admin-id'] || 'Admin';
    const updated = mgSeniorityQueueService.updateLevel(req.params.levelNumber, req.body, adminId, req.body.reason);
    res.json({ success: true, level: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/admin/level', (req, res) => {
  try {
    const adminId = req.headers['x-admin-id'] || 'Admin';
    const created = mgSeniorityQueueService.addLevel(req.body, adminId);
    res.json({ success: true, level: created });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/queue/:levelNumber', (req, res) => {
  try {
    const db = getDb();
    const lvl = Number(req.params.levelNumber);
    const qRes = db.exec(`
      SELECT q.*, u.name as member_name, u.phone as member_phone
      FROM member_seniority_queue q
      LEFT JOIN users u ON q.member_id = u.member_id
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

    const sRes = db.exec('SELECT * FROM seniority_slot_ledger WHERE level_number = ? ORDER BY slot_id DESC', [lvl]);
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

apiRouter.get('/admin/solvency', (req, res) => {
  try {
    const solvency = mgSeniorityQueueService.getSolvencyOverview();
    res.json({ success: true, solvency });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.post('/admin/solvency/record', (req, res) => {
  try {
    const { orderId, grossSales, cogsRatio, opexRatio, budgetRatio } = req.body;
    const result = mgSeniorityQueueService.recordRetailSalesProfit(orderId, grossSales, cogsRatio, opexRatio, budgetRatio);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.post('/admin/wallet/adjust', (req, res) => {
  try {
    const { memberId, walletType, type, amount, category, description } = req.body;
    const adminId = req.headers['x-admin-id'] || 'Admin';
    const result = mgWalletService.adjustWallet(memberId, walletType, type, amount, category, description, adminId);
    res.json({ success: true, result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/audit-logs', (req, res) => {
  try {
    const db = getDb();
    const resLogs = db.exec('SELECT * FROM admin_configuration_audit ORDER BY audit_id DESC LIMIT 100');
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

apiRouter.get('/admin/payment-config', (req, res) => {
  try {
    // Admin receives all dual accounts and primary toggle setting
    const config = membershipService.getPaymentConfig(false);
    res.json({ success: true, config });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.put('/admin/payment-config', (req, res) => {
  try {
    const adminId = req.headers['x-admin-id'] || 'Admin';
    const updated = membershipService.updatePaymentConfig(req.body, adminId);
    res.json({ success: true, config: updated });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// ---------------------------------------------------------------------------
// 8. Admin 7th Menu: Referral Network & Tracking Submenus
// ---------------------------------------------------------------------------
apiRouter.get('/admin/referrals/overview', (req, res) => {
  try {
    const stats = referralService.getReferralCountsSummary();
    res.json({ success: true, stats });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/referrals/members', (req, res) => {
  try {
    const members = referralService.getAllReferralMembers();
    res.json({ success: true, members });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/referrals/sponsors', (req, res) => {
  try {
    const sponsors = referralService.getSponsorDetailsList();
    res.json({ success: true, sponsors });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/referrals/income-ledger', (req, res) => {
  try {
    const limit = Number(req.query.limit) || 100;
    const ledger = referralService.getReferralIncomeLedger(limit);
    res.json({ success: true, ledger });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/referrals/level-report', (req, res) => {
  try {
    const report = referralService.getLevelwiseReferralReport();
    res.json({ success: true, report });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/referrals/pending-vs-approved', (req, res) => {
  try {
    const data = referralService.getPendingVsApprovedReferrals();
    res.json({ success: true, ...data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

apiRouter.get('/admin/referrals/search/:query', (req, res) => {
  try {
    const result = referralService.searchMemberReferralTree(req.params.query);
    if (!result) return res.status(404).json({ success: false, error: 'Member not found in referral network' });
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});
