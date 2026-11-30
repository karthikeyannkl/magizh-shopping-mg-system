import { getDb, persistDatabase } from '../db.js';
import { referralService } from './referralService.js';
import { mgSeniorityQueueService } from './mgSeniorityQueueService.js';

export const membershipService = {
  // 1. Register Member with Sponsor Link
  registerMember({ name, email, phone, password, sponsorId, address = {}, bankDetails = {} }) {
    const db = getDb();
    if (!db) throw new Error('Database not initialized');

    if (!name || !email || !phone || !password) {
      throw new Error('Name, email, phone, and password are required.');
    }

    const cleanEmail = email.trim().toLowerCase();
    const cleanPhone = phone.trim();

    // Check duplicate email
    const emailRes = db.exec('SELECT id FROM users WHERE LOWER(email) = ?', [cleanEmail]);
    if (emailRes[0] && emailRes[0].values[0]) {
      throw new Error('Email is already registered.');
    }

    // Check duplicate phone
    const phoneRes = db.exec('SELECT id FROM users WHERE phone = ?', [cleanPhone]);
    if (phoneRes[0] && phoneRes[0].values[0]) {
      throw new Error('Phone number is already registered.');
    }

    // Validate sponsor if provided
    let verifiedSponsorId = null;
    if (sponsorId && sponsorId.trim()) {
      const vResult = referralService.validateSponsor(sponsorId.trim());
      if (vResult.valid) {
        verifiedSponsorId = vResult.sponsor.member_id;
      }
    }

    // Generate atomic sequential MG Member ID
    const memberId = referralService.generateNextMemberId();
    const userId = `usr_${Date.now().toString(36)}_${Math.random().toString(36).substring(2, 6)}`;
    const nowIso = new Date().toISOString();

    db.run(`
      INSERT INTO users (
        id, member_id, name, email, phone, password_hash, role,
        sponsor_id, membership_status, mg_level,
        address_line1, address_line2, city, state, pincode,
        bank_holder_name, bank_name, bank_account_number, bank_ifsc, upi_id,
        created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'USER', ?, 'REGISTERED', 1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [
      userId, memberId, name.trim(), cleanEmail, cleanPhone, password,
      verifiedSponsorId,
      address.line1 || '', address.line2 || '', address.city || '', address.state || '', address.pincode || '',
      bankDetails.holderName || '', bankDetails.bankName || '', bankDetails.accountNumber || '', bankDetails.ifsc || '', bankDetails.upiId || '',
      nowIso, nowIso
    ]);

    // Initialize 3-wallets
    db.run(`
      INSERT INTO unified_wallets (
        user_id, member_id, shopping_cash_balance, mg_coin_balance,
        withdrawal_cash_balance, lifetime_earnings, updated_at
      ) VALUES (?, ?, 0.0, 0.0, 0.0, 0.0, ?)
    `, [userId, memberId, nowIso]);

    persistDatabase();

    return this.getUserProfile(memberId);
  },

  // 1b. Get User Profile by Member ID or User ID
  getUserProfile(memberId) {
    const db = getDb();
    if (!db) return null;
    const cleanId = (memberId || '').trim().toUpperCase();
    const res = db.exec(`
      SELECT id, member_id, name, email, phone, role,
             sponsor_id, membership_status, membership_activated_at, mg_level,
             address_line1, address_line2, city, state, pincode,
             bank_holder_name, bank_name, bank_account_number, bank_ifsc, upi_id, created_at
      FROM users
      WHERE UPPER(member_id) = ? OR id = ?
    `, [cleanId, cleanId]);
    if (!res[0] || !res[0].values[0]) return null;
    const cols = res[0].columns;
    const profile = {};
    cols.forEach((c, idx) => profile[c] = res[0].values[0][idx]);
    if (profile.sponsor_id) {
      const spRes = db.exec('SELECT name FROM users WHERE UPPER(member_id) = ?', [profile.sponsor_id.toUpperCase()]);
      if (spRes[0] && spRes[0].values[0]) {
        profile.sponsor_name = spRes[0].values[0][0];
      }
    }
    // Backward compatibility aliases
    profile.userId = profile.id;
    profile.memberId = profile.member_id;
    profile.membershipStatus = profile.membership_status;
    profile.sponsorId = profile.sponsor_id;
    return profile;
  },

  // 2. Submit ₹1,100 Activation Payment Proof
  submitPaymentProof(memberId, { paymentUtr, paymentScreenshotUrl = '', paymentMethod = 'UPI' }) {
    const db = getDb();
    if (!db) throw new Error('Database not initialized');

    if (!paymentUtr || !paymentUtr.trim()) {
      throw new Error('Bank UTR / Transaction Reference is required.');
    }

    if (!memberId || typeof memberId !== 'string' || !memberId.trim()) {
      throw new Error('Valid Member ID is required to submit payment.');
    }

    const cleanMemberId = memberId.trim().toUpperCase();
    const userRes = db.exec('SELECT id, member_id, sponsor_id, membership_status FROM users WHERE UPPER(member_id) = ?', [cleanMemberId]);
    if (!userRes[0] || !userRes[0].values[0]) {
      throw new Error(`Member ${cleanMemberId} not found.`);
    }

    const [userId, memId, sponsorId, curStatus] = userRes[0].values[0];
    if (curStatus === 'ACTIVE') {
      throw new Error('Member is already Active.');
    }

    const appCode = `APP-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).substring(2, 5).toUpperCase()}`;
    const nowIso = new Date().toISOString();

    db.run(`
      INSERT INTO membership_applications (
        application_code, user_id, member_id, sponsor_id,
        fee_amount, payment_method, payment_utr, payment_screenshot_url,
        status, created_at
      ) VALUES (?, ?, ?, ?, 1100.0, ?, ?, ?, 'PENDING', ?)
    `, [appCode, userId, memId, sponsorId, paymentMethod, paymentUtr.trim(), paymentScreenshotUrl, nowIso]);

    db.run("UPDATE users SET membership_status = 'PAYMENT_SUBMITTED', updated_at = ? WHERE id = ?", [nowIso, userId]);

    persistDatabase();

    return {
      success: true,
      applicationCode: appCode,
      memberId: memId,
      status: 'PAYMENT_SUBMITTED',
      fee: 1100.0,
      utr: paymentUtr.trim(),
      screenshotUrl: paymentScreenshotUrl
    };
  },

  // 3. Admin Approve Membership Application
  approveApplication(applicationId, adminId = 'Admin', adminNotes = 'Approved ₹1,100 activation payment') {
    const db = getDb();
    if (!db) throw new Error('Database not initialized');

    const appRes = db.exec('SELECT * FROM membership_applications WHERE id = ? OR application_code = ?', [applicationId, String(applicationId)]);
    if (!appRes[0] || !appRes[0].values[0]) {
      throw new Error('Membership application not found.');
    }

    const cols = appRes[0].columns;
    const app = {};
    cols.forEach((c, idx) => app[c] = appRes[0].values[0][idx]);

    if (app.status === 'APPROVED') {
      return { success: true, message: 'Already approved.', application: app };
    }

    const nowIso = new Date().toISOString();

    // 1. Update application status
    db.run(`
      UPDATE membership_applications SET
        status = 'APPROVED',
        reviewed_by = ?,
        reviewed_at = ?,
        admin_notes = ?
      WHERE id = ?
    `, [adminId, nowIso, adminNotes, app.id]);

    // 2. Activate user
    db.run(`
      UPDATE users SET
        membership_status = 'ACTIVE',
        membership_activated_at = ?,
        updated_at = ?
      WHERE id = ?
    `, [nowIso, nowIso, app.user_id]);

    // 3. Assign sequential Level 1 Seniority Number
    const senResult = mgSeniorityQueueService.assignSequentialSeniority(1, app.member_id, app.user_id, nowIso);

    // 4. Distribute 4-tier referral commissions
    if (app.sponsor_id) {
      referralService.distributeFourTierReferrals(app.application_code, app.member_id, app.sponsor_id);
    }

    // 5. Evaluate slot openings for Level 1
    mgSeniorityQueueService.evaluateSlotOpeningsForLevel(1);

    persistDatabase();

    return {
      success: true,
      applicationCode: app.application_code,
      memberId: app.member_id,
      seniorityNumber: senResult.seniorityNumber,
      status: 'ACTIVE'
    };
  },

  // 4. Admin Reject Application
  rejectApplication(applicationId, adminId = 'Admin', reason = 'Invalid payment proof') {
    const db = getDb();
    if (!db) throw new Error('Database not initialized');

    const appRes = db.exec('SELECT * FROM membership_applications WHERE id = ? OR application_code = ?', [applicationId, String(applicationId)]);
    if (!appRes[0] || !appRes[0].values[0]) {
      throw new Error('Application not found.');
    }

    const cols = appRes[0].columns;
    const app = {};
    cols.forEach((c, idx) => app[c] = appRes[0].values[0][idx]);

    const nowIso = new Date().toISOString();

    db.run(`
      UPDATE membership_applications SET
        status = 'REJECTED',
        reviewed_by = ?,
        reviewed_at = ?,
        admin_notes = ?
      WHERE id = ?
    `, [adminId, nowIso, reason, app.id]);

    db.run("UPDATE users SET membership_status = 'REJECTED', updated_at = ? WHERE id = ?", [nowIso, app.user_id]);

    persistDatabase();
    return { success: true, applicationCode: app.application_code, status: 'REJECTED' };
  },

  // 5. Fetch Applications List
  getAllApplications(statusFilter = null) {
    const db = getDb();
    if (!db) return [];

    let query = `
      SELECT a.*, u.name as member_name, u.phone as member_phone, u.email as member_email
      FROM membership_applications a
      LEFT JOIN users u ON a.user_id = u.id
    `;
    const params = [];
    if (statusFilter && statusFilter !== 'ALL') {
      query += ' WHERE a.status = ?';
      params.push(statusFilter);
    }
    query += ' ORDER BY a.id DESC';

    const res = db.exec(query, params);
    if (!res[0]) return [];
    const cols = res[0].columns;
    return res[0].values.map((row) => {
      const obj = {};
      cols.forEach((c, idx) => obj[c] = row[idx]);
      return obj;
    });
  },

  // 6. Payment Config (Supports Dual Accounts & Primary Selection)
  getPaymentConfig(forUser = false) {
    const db = getDb();
    if (!db) return null;
    const res = db.exec('SELECT * FROM admin_payment_config WHERE id = 1');
    if (!res[0] || !res[0].values[0]) return null;
    const cols = res[0].columns;
    const row = {};
    cols.forEach((c, idx) => row[c] = res[0].values[0][idx]);

    const primaryAcc = row.primary_account === '2' ? '2' : '1';

    if (forUser) {
      // User perspective: return ONLY the active Primary Bank details to prevent confusion
      if (primaryAcc === '2') {
        return {
          primary_account: '2',
          bank_name: row.bank_name_2 || row.bank_name,
          account_holder_name: row.account_holder_name_2 || row.account_holder_name,
          account_number: row.account_number_2 || row.account_number,
          ifsc_code: row.ifsc_code_2 || row.ifsc_code,
          branch: row.branch_2 || row.branch,
          upi_id: row.upi_id_2 || row.upi_id,
          qr_code_url: row.qr_code_url_2 || row.qr_code_url,
          updated_at: row.updated_at
        };
      } else {
        return {
          primary_account: '1',
          bank_name: row.bank_name_1 || row.bank_name,
          account_holder_name: row.account_holder_name_1 || row.account_holder_name,
          account_number: row.account_number_1 || row.account_number,
          ifsc_code: row.ifsc_code_1 || row.ifsc_code,
          branch: row.branch_1 || row.branch,
          upi_id: row.upi_id_1 || row.upi_id,
          qr_code_url: row.qr_code_url_1 || row.qr_code_url,
          updated_at: row.updated_at
        };
      }
    }

    // Admin perspective: return full dual account configuration
    return {
      ...row,
      primary_account: primaryAcc
    };
  },

  updatePaymentConfig(config, adminId = 'Admin') {
    const db = getDb();
    if (!db) throw new Error('Database not initialized');

    const primaryAcc = (config.primary_account === '2' || config.primaryAccount === '2') ? '2' : '1';

    const bName1 = config.bank_name_1 || config.bank_name || '';
    const hName1 = config.account_holder_name_1 || config.account_holder_name || '';
    const accNo1 = config.account_number_1 || config.account_number || '';
    const ifsc1 = config.ifsc_code_1 || config.ifsc_code || '';
    const branch1 = config.branch_1 || config.branch || '';
    const upi1 = config.upi_id_1 || config.upi_id || '';
    const qr1 = config.qr_code_url_1 || config.qr_code_url || '';

    const bName2 = config.bank_name_2 || '';
    const hName2 = config.account_holder_name_2 || '';
    const accNo2 = config.account_number_2 || '';
    const ifsc2 = config.ifsc_code_2 || '';
    const branch2 = config.branch_2 || '';
    const upi2 = config.upi_id_2 || '';
    const qr2 = config.qr_code_url_2 || '';

    // Validate that the selected primary account has all required bank fields
    if (primaryAcc === '1') {
      if (!bName1.trim() || !hName1.trim() || !accNo1.trim() || !ifsc1.trim()) {
        throw new Error('Bank Account 1 is set as Primary. Please provide Bank Name, Account Holder Name, Account Number, and IFSC.');
      }
    } else {
      if (!bName2.trim() || !hName2.trim() || !accNo2.trim() || !ifsc2.trim()) {
        throw new Error('Bank Account 2 is set as Primary. Please provide Bank Name, Account Holder Name, Account Number, and IFSC.');
      }
    }

    // Active primary fields (mirrored in legacy columns for zero-breakage)
    const activeBank = primaryAcc === '2' ? bName2 : bName1;
    const activeHolder = primaryAcc === '2' ? hName2 : hName1;
    const activeAccNo = primaryAcc === '2' ? accNo2 : accNo1;
    const activeIfsc = primaryAcc === '2' ? ifsc2 : ifsc1;
    const activeBranch = primaryAcc === '2' ? branch2 : branch1;
    const activeUpi = primaryAcc === '2' ? upi2 : upi1;
    const activeQr = primaryAcc === '2' ? qr2 : qr1;

    const nowIso = new Date().toISOString();
    db.run(`
      UPDATE admin_payment_config SET
        primary_account = ?,
        bank_name = ?,
        account_holder_name = ?,
        account_number = ?,
        ifsc_code = ?,
        branch = ?,
        upi_id = ?,
        qr_code_url = ?,
        bank_name_1 = ?,
        account_holder_name_1 = ?,
        account_number_1 = ?,
        ifsc_code_1 = ?,
        branch_1 = ?,
        upi_id_1 = ?,
        qr_code_url_1 = ?,
        bank_name_2 = ?,
        account_holder_name_2 = ?,
        account_number_2 = ?,
        ifsc_code_2 = ?,
        branch_2 = ?,
        upi_id_2 = ?,
        qr_code_url_2 = ?,
        updated_at = ?
      WHERE id = 1
    `, [
      primaryAcc,
      activeBank, activeHolder, activeAccNo, activeIfsc, activeBranch, activeUpi, activeQr,
      bName1, hName1, accNo1, ifsc1, branch1, upi1, qr1,
      bName2, hName2, accNo2, ifsc2, branch2, upi2, qr2,
      nowIso
    ]);

    persistDatabase();
    return this.getPaymentConfig(false);
  }
};
