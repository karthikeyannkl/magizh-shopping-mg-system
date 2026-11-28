import { initDatabase, getDb, persistDatabase } from './db.js';
import { mgSeniorityQueueService } from './services/mgSeniorityQueueService.js';
import { referralService } from './services/referralService.js';

async function seed() {
  console.log('[Seed] Seeding database with initial MG test accounts...');
  await initDatabase();
  const db = getDb();

  const nowIso = new Date().toISOString();

  // Create Member 1: MG00001 (Karthik Raja)
  const m1Exists = db.exec("SELECT id FROM users WHERE member_id = 'MG00001'");
  if (!m1Exists[0] || !m1Exists[0].values[0]) {
    db.run(`
      INSERT INTO users (
        id, member_id, name, email, phone, password_hash, role,
        sponsor_id, membership_status, membership_activated_at, mg_level,
        address_line1, city, state, pincode,
        bank_holder_name, bank_name, bank_account_number, bank_ifsc, upi_id,
        created_at, updated_at
      ) VALUES (
        'usr_mg00001', 'MG00001', 'Karthik Raja', 'karthik@example.com', '9842100001', 'pass123', 'USER',
        NULL, 'ACTIVE', ?, 1,
        '14/B Gandhi Road', 'Namakkal', 'Tamil Nadu', '637001',
        'Karthik Raja', 'HDFC Bank', '50100234567890', 'HDFC0001234', 'karthik@upi',
        ?, ?
      )
    `, [nowIso, nowIso, nowIso]);

    // Wallet
    db.run(`
      INSERT INTO unified_wallets (user_id, member_id, shopping_cash_balance, mg_coin_balance, withdrawal_cash_balance, lifetime_earnings, updated_at)
      VALUES ('usr_mg00001', 'MG00001', 2500.0, 500.0, 3000.0, 5500.0, ?)
    `, [nowIso]);

    // Seniority L1
    mgSeniorityQueueService.assignSequentialSeniority(1, 'MG00001', 'usr_mg00001', nowIso);
    console.log('[Seed] Created Member MG00001 (Karthik Raja)');
  }

  // Create Member 2: MG00002 (Sathya Kumar) sponsored by MG00001
  const m2Exists = db.exec("SELECT id FROM users WHERE member_id = 'MG00002'");
  if (!m2Exists[0] || !m2Exists[0].values[0]) {
    db.run(`
      INSERT INTO users (
        id, member_id, name, email, phone, password_hash, role,
        sponsor_id, membership_status, membership_activated_at, mg_level,
        address_line1, city, state, pincode,
        bank_holder_name, bank_name, bank_account_number, bank_ifsc, upi_id,
        created_at, updated_at
      ) VALUES (
        'usr_mg00002', 'MG00002', 'Sathya Kumar', 'sathya@example.com', '9842100002', 'pass123', 'USER',
        'MG00001', 'ACTIVE', ?, 1,
        '28 Cross Street', 'Salem', 'Tamil Nadu', '636001',
        'Sathya Kumar', 'State Bank of India', '30245678901', 'SBIN0000800', 'sathya@upi',
        ?, ?
      )
    `, [nowIso, nowIso, nowIso]);

    db.run(`
      INSERT INTO unified_wallets (user_id, member_id, shopping_cash_balance, mg_coin_balance, withdrawal_cash_balance, lifetime_earnings, updated_at)
      VALUES ('usr_mg00002', 'MG00002', 1200.0, 200.0, 1000.0, 2200.0, ?)
    `, [nowIso]);

    mgSeniorityQueueService.assignSequentialSeniority(1, 'MG00002', 'usr_mg00002', nowIso);
    referralService.distributeFourTierReferrals('SEED-ACT-002', 'MG00002', 'MG00001');
    console.log('[Seed] Created Member MG00002 (Sathya Kumar)');
  }

  // Create Member 3: MG00003 (Priya Mohan) sponsored by MG00001
  const m3Exists = db.exec("SELECT id FROM users WHERE member_id = 'MG00003'");
  if (!m3Exists[0] || !m3Exists[0].values[0]) {
    db.run(`
      INSERT INTO users (
        id, member_id, name, email, phone, password_hash, role,
        sponsor_id, membership_status, membership_activated_at, mg_level,
        address_line1, city, state, pincode,
        bank_holder_name, bank_name, bank_account_number, bank_ifsc, upi_id,
        created_at, updated_at
      ) VALUES (
        'usr_mg00003', 'MG00003', 'Priya Mohan', 'priya@example.com', '9842100003', 'pass123', 'USER',
        'MG00001', 'ACTIVE', ?, 1,
        '55 Anna Nagar', 'Erode', 'Tamil Nadu', '638001',
        'Priya Mohan', 'ICICI Bank', '102345678901', 'ICIC0000123', 'priya@upi',
        ?, ?
      )
    `, [nowIso, nowIso, nowIso]);

    db.run(`
      INSERT INTO unified_wallets (user_id, member_id, shopping_cash_balance, mg_coin_balance, withdrawal_cash_balance, lifetime_earnings, updated_at)
      VALUES ('usr_mg00003', 'MG00003', 1500.0, 300.0, 500.0, 1800.0, ?)
    `, [nowIso]);

    mgSeniorityQueueService.assignSequentialSeniority(1, 'MG00003', 'usr_mg00003', nowIso);
    referralService.distributeFourTierReferrals('SEED-ACT-003', 'MG00003', 'MG00001');
    console.log('[Seed] Created Member MG00003 (Priya Mohan)');
  }

  // Sample retail sales profit entries
  const pCount = db.exec('SELECT COUNT(*) FROM retail_sales_profit_ledger')[0]?.values[0]?.[0] || 0;
  if (pCount === 0) {
    mgSeniorityQueueService.recordRetailSalesProfit('ORD-MAGIZH-1001', 50000.0);
    mgSeniorityQueueService.recordRetailSalesProfit('ORD-MAGIZH-1002', 75000.0);
    mgSeniorityQueueService.recordRetailSalesProfit('ORD-MAGIZH-1003', 45000.0);
    console.log('[Seed] Seeded sample genuine retail sales profit entries.');
  }

  persistDatabase();
  console.log('[Seed] Seeding completed successfully!');
}

seed().catch(console.error);
