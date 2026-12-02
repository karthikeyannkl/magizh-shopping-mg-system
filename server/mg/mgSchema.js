import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDb, persistDatabase } from '../db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function initMgMembershipSchema() {
  const db = getDb();
  if (!db) throw new Error('Main Magizh Shopping database is not initialized.');

  const migrationPath = path.join(__dirname, '..', '..', 'migrations', '001_mg_membership_integration.sql');
  if (fs.existsSync(migrationPath)) {
    const sql = fs.readFileSync(migrationPath, 'utf8');
    db.run(sql);
  }

  seedDefaultMgLevels(db);
  seedDefaultMgRootSponsor(db);
  seedDefaultMgPaymentConfig(db);
  seedInitialSolvencyPoolIfEmpty(db);

  persistDatabase();
  console.log('[MG Integration] Unified MG Membership schema initialized & verified on magizh.sqlite.');
}

function seedDefaultMgLevels(db) {
  const countRes = db.exec('SELECT COUNT(*) FROM mg_membership_levels');
  if ((countRes[0]?.values[0]?.[0] || 0) > 0) return;

  const nowIso = new Date().toISOString();
  const levels = [
    { num: 1, name: 'Level 1 (Entry)', fee: 1100.0, reqCount: 5, maxSlots: 5, slotInc: 1000.0, totalInc: 5000.0, refReq: 3 },
    { num: 2, name: 'Level 2 (Bronze)', fee: 3500.0, reqCount: 10, maxSlots: 10, slotInc: 1000.0, totalInc: 10000.0, refReq: 6 },
    { num: 3, name: 'Level 3 (Silver)', fee: 7000.0, reqCount: 10, maxSlots: 10, slotInc: 2000.0, totalInc: 20000.0, refReq: 9 },
    { num: 4, name: 'Level 4 (Gold)', fee: 15000.0, reqCount: 5, maxSlots: 5, slotInc: 6000.0, totalInc: 30000.0, refReq: 12 },
    { num: 5, name: 'Level 5 (Diamond)', fee: 25000.0, reqCount: 5, maxSlots: 5, slotInc: 10000.0, totalInc: 50000.0, refReq: 15 },
    { num: 6, name: 'Level 6 (Crown)', fee: 40000.0, reqCount: 5, maxSlots: 5, slotInc: 16000.0, totalInc: 80000.0, refReq: 18 },
    { num: 7, name: 'Level 7 (Ambassador)', fee: 60000.0, reqCount: 5, maxSlots: 5, slotInc: 24000.0, totalInc: 120000.0, refReq: 21 }
  ];

  for (const lvl of levels) {
    db.run(`
      INSERT INTO mg_membership_levels (
        level_number, name, upgrade_amount, required_qualifying_count,
        max_slots_per_member, incentive_amount_per_slot, total_level_incentive,
        referral_qualification_required, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `, [lvl.num, lvl.name, lvl.fee, lvl.reqCount, lvl.maxSlots, lvl.slotInc, lvl.totalInc, lvl.refReq, nowIso, nowIso]);
  }
}

function seedDefaultMgRootSponsor(db) {
  const res = db.exec("SELECT COUNT(*) FROM mg_members WHERE member_id = 'MG00000'");
  if ((res[0]?.values[0]?.[0] || 0) > 0) return;

  const nowIso = new Date().toISOString();
  db.run(`
    INSERT OR IGNORE INTO mg_members (
      id, shopping_user_id, member_id, name, email, phone,
      sponsor_id, membership_status, membership_activated_at, mg_level,
      city, state, created_at, updated_at
    ) VALUES (
      'mg_root_001', 'user-admin-1', 'MG00000', 'Magizh Super Administrator', 'admin@magizh.in', '9876543210',
      NULL, 'ACTIVE', ?, 7, 'Namakkal', 'Tamil Nadu', ?, ?
    )
  `, [nowIso, nowIso, nowIso]);

  db.run(`
    INSERT OR IGNORE INTO mg_unified_wallets (
      user_id, member_id, shopping_cash_balance, mg_coin_balance,
      withdrawal_cash_balance, lifetime_earnings, updated_at
    ) VALUES ('mg_root_001', 'MG00000', 50000.0, 10000.0, 50000.0, 110000.0, ?)
  `, [nowIso]);
}

function seedDefaultMgPaymentConfig(db) {
  const cfgRes = db.exec('SELECT COUNT(*) FROM mg_admin_payment_config');
  if ((cfgRes[0]?.values[0]?.[0] || 0) > 0) return;

  const nowIso = new Date().toISOString();
  db.run(`
    INSERT INTO mg_admin_payment_config (
      id, primary_account,
      bank_name, account_holder_name, account_number, ifsc_code, branch, upi_id, qr_code_url,
      bank_name_1, account_holder_name_1, account_number_1, ifsc_code_1, branch_1, upi_id_1, qr_code_url_1,
      bank_name_2, account_holder_name_2, account_number_2, ifsc_code_2, branch_2, upi_id_2, qr_code_url_2,
      updated_at
    ) VALUES (
      1, '1',
      'State Bank of India', 'MAGIZH SHOPPING PRIVATE LIMITED', '41234567890', 'SBIN0001234', 'Namakkal Main Branch', 'magizhshopping@upi', '',
      'State Bank of India', 'MAGIZH SHOPPING PRIVATE LIMITED', '41234567890', 'SBIN0001234', 'Namakkal Main Branch', 'magizhshopping@upi', '',
      'HDFC Bank', 'MAGIZH SHOPPING PRIVATE LIMITED', '50200012345678', 'HDFC0000456', 'Namakkal Urban Branch', 'magizhpay@upi', '',
      ?
    )
  `, [nowIso]);
}

function seedInitialSolvencyPoolIfEmpty(db) {
  const res = db.exec('SELECT COUNT(*) FROM mg_retail_sales_profit_ledger');
  if ((res[0]?.values[0]?.[0] || 0) > 0) return;
  const nowIso = new Date().toISOString();
  db.run(`
    INSERT INTO mg_retail_sales_profit_ledger (
      order_id, order_date, product_sales_gross, product_cost_cogs,
      gross_profit, operating_expenses, net_retail_profit, sales_incentive_budget_pool, created_at
    ) VALUES ('MAGIZH-RETAIL-POOL-INIT', ?, 500000.0, 275000.0, 225000.0, 75000.0, 150000.0, 60000.0, ?)
  `, [nowIso, nowIso]);
}
