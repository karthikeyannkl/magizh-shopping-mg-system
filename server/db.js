import initSqlJs from 'sql.js';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DB_DIR = path.join(__dirname, 'data');
const DB_PATH = process.env.DATABASE_FILE || path.join(DB_DIR, 'magizh_mg.sqlite');

let dbInstance = null;

export async function initDatabase() {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DB_DIR)) {
    fs.mkdirSync(DB_DIR, { recursive: true });
  }

  const SQL = await initSqlJs();

  if (fs.existsSync(DB_PATH)) {
    const fileBuffer = fs.readFileSync(DB_PATH);
    dbInstance = new SQL.Database(fileBuffer);
    console.log(`[DB] Loaded existing SQLite database from ${DB_PATH}`);
  } else {
    dbInstance = new SQL.Database();
    console.log(`[DB] Initialized fresh SQLite database at ${DB_PATH}`);
  }

  // Load and execute schema
  const schemaPath = path.join(__dirname, 'schema.sql');
  if (fs.existsSync(schemaPath)) {
    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    dbInstance.run(schemaSql);
  }

  // Seed default levels L1-L7 if empty
  seedDefaultLevels(dbInstance);

  // Seed default admin account if not present
  seedDefaultAdmin(dbInstance);

  // Seed default payment config
  seedPaymentConfig(dbInstance);

  // Auto-migrate incremental slot columns & activation bonus uniqueness index
  migrateIncrementalSlotAndWalletSchema(dbInstance);

  persistDatabase();
  return dbInstance;
}

export function getDb() {
  return dbInstance;
}

export function persistDatabase() {
  if (!dbInstance) return;
  try {
    const data = dbInstance.export();
    const buffer = Buffer.from(data);
    fs.writeFileSync(DB_PATH, buffer);
  } catch (err) {
    console.error('[DB] Failed to persist SQLite database to disk:', err);
  }
}

export function queryAll(sql, params = []) {
  if (!dbInstance) throw new Error('Database not initialized');
  const res = dbInstance.exec(sql, params);
  if (!res[0]) return [];
  const cols = res[0].columns;
  return res[0].values.map((row) => {
    const obj = {};
    cols.forEach((col, idx) => {
      obj[col] = row[idx];
    });
    return obj;
  });
}

export function queryOne(sql, params = []) {
  const rows = queryAll(sql, params);
  return rows.length > 0 ? rows[0] : null;
}

export function run(sql, params = []) {
  if (!dbInstance) throw new Error('Database not initialized');
  dbInstance.run(sql, params);
  persistDatabase();
}

function seedDefaultLevels(db) {
  const countRes = db.exec('SELECT COUNT(*) FROM membership_levels');
  const count = countRes[0]?.values[0]?.[0] || 0;
  if (count > 0) return;

  const nowIso = new Date().toISOString();
  const levels = [
    { num: 1, name: 'Level 1 (Entry)', fee: 1100.0, reqCount: 5, maxSlots: 5, slotInc: 1000.0, totalInc: 5000.0, refReq: 3 },
    { num: 2, name: 'Level 2 (Bronze)', fee: 3500.0, reqCount: 10, maxSlots: 10, slotInc: 1000.0, totalInc: 10000.0, refReq: 3 },
    { num: 3, name: 'Level 3 (Silver)', fee: 7000.0, reqCount: 10, maxSlots: 10, slotInc: 2000.0, totalInc: 20000.0, refReq: 3 },
    { num: 4, name: 'Level 4 (Gold)', fee: 15000.0, reqCount: 5, maxSlots: 5, slotInc: 6000.0, totalInc: 30000.0, refReq: 3 },
    { num: 5, name: 'Level 5 (Diamond)', fee: 25000.0, reqCount: 5, maxSlots: 5, slotInc: 10000.0, totalInc: 50000.0, refReq: 3 },
    { num: 6, name: 'Level 6 (Crown)', fee: 40000.0, reqCount: 5, maxSlots: 5, slotInc: 16000.0, totalInc: 80000.0, refReq: 3 },
    { num: 7, name: 'Level 7 (Ambassador)', fee: 60000.0, reqCount: 5, maxSlots: 5, slotInc: 24000.0, totalInc: 120000.0, refReq: 3 }
  ];

  for (const lvl of levels) {
    db.run(`
      INSERT INTO membership_levels (
        level_number, name, upgrade_amount, required_qualifying_count,
        max_slots_per_member, incentive_amount_per_slot, total_level_incentive,
        referral_qualification_required, status, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `, [lvl.num, lvl.name, lvl.fee, lvl.reqCount, lvl.maxSlots, lvl.slotInc, lvl.totalInc, lvl.refReq, nowIso, nowIso]);
  }
  console.log('[DB] Seeded default Membership Levels L1 to L7.');
}

function seedDefaultAdmin(db) {
  const adminRes = db.exec("SELECT COUNT(*) FROM users WHERE role = 'ADMIN'");
  const count = adminRes[0]?.values[0]?.[0] || 0;
  if (count > 0) return;

  const nowIso = new Date().toISOString();
  db.run(`
    INSERT INTO users (
      id, member_id, name, email, phone, password_hash, role,
      membership_status, membership_activated_at, mg_level, created_at, updated_at
    ) VALUES (
      'admin_root_001', 'MG00000', 'Super Administrator', 'admin@magizhshopping.com', '9876543210',
      'adminpassword123', 'ADMIN', 'ACTIVE', ?, 7, ?, ?
    )
  `, [nowIso, nowIso, nowIso]);

  // Admin wallet
  db.run(`
    INSERT INTO unified_wallets (
      user_id, member_id, shopping_cash_balance, mg_coin_balance,
      withdrawal_cash_balance, lifetime_earnings, updated_at
    ) VALUES ('admin_root_001', 'MG00000', 50000.0, 10000.0, 50000.0, 110000.0, ?)
  `, [nowIso]);

  console.log('[DB] Seeded default Admin account: admin@magizhshopping.com / adminpassword123');
}

function seedPaymentConfig(db) {
  // Ensure dual account columns exist if migrating from single-account schema
  try {
    const tableInfo = db.exec('PRAGMA table_info(admin_payment_config)');
    const colNames = (tableInfo[0]?.values || []).map(r => r[1]);
    const requiredCols = [
      ['primary_account', "TEXT NOT NULL DEFAULT '1'"],
      ['bank_name_1', "TEXT NOT NULL DEFAULT ''"],
      ['account_holder_name_1', "TEXT NOT NULL DEFAULT ''"],
      ['account_number_1', "TEXT NOT NULL DEFAULT ''"],
      ['ifsc_code_1', "TEXT NOT NULL DEFAULT ''"],
      ['branch_1', "TEXT NOT NULL DEFAULT ''"],
      ['upi_id_1', "TEXT NOT NULL DEFAULT ''"],
      ['qr_code_url_1', "TEXT DEFAULT ''"],
      ['bank_name_2', "TEXT NOT NULL DEFAULT ''"],
      ['account_holder_name_2', "TEXT NOT NULL DEFAULT ''"],
      ['account_number_2', "TEXT NOT NULL DEFAULT ''"],
      ['ifsc_code_2', "TEXT NOT NULL DEFAULT ''"],
      ['branch_2', "TEXT NOT NULL DEFAULT ''"],
      ['upi_id_2', "TEXT NOT NULL DEFAULT ''"],
      ['qr_code_url_2', "TEXT DEFAULT ''"]
    ];
    for (const [col, def] of requiredCols) {
      if (!colNames.includes(col)) {
        try {
          db.run(`ALTER TABLE admin_payment_config ADD COLUMN ${col} ${def}`);
        } catch (e) {}
      }
    }
  } catch (err) {
    console.error('[DB] Column check error for admin_payment_config:', err.message);
  }

  const cfgRes = db.exec('SELECT COUNT(*) FROM admin_payment_config');
  const count = cfgRes[0]?.values[0]?.[0] || 0;
  const nowIso = new Date().toISOString();

  if (count === 0) {
    db.run(`
      INSERT INTO admin_payment_config (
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
    console.log('[DB] Seeded default Dual-Bank Admin payment config.');
  } else {
    // If account 1 or 2 fields are empty, sync them with defaults
    const cur = db.exec('SELECT bank_name_1, bank_name_2 FROM admin_payment_config WHERE id = 1');
    const b1 = cur[0]?.values[0]?.[0];
    const b2 = cur[0]?.values[0]?.[1];
    if (!b1 || !b2) {
      db.run(`
        UPDATE admin_payment_config SET
          primary_account = '1',
          bank_name = 'State Bank of India',
          account_holder_name = 'MAGIZH SHOPPING PRIVATE LIMITED',
          account_number = '41234567890',
          ifsc_code = 'SBIN0001234',
          branch = 'Namakkal Main Branch',
          upi_id = 'magizhshopping@upi',
          bank_name_1 = 'State Bank of India',
          account_holder_name_1 = 'MAGIZH SHOPPING PRIVATE LIMITED',
          account_number_1 = '41234567890',
          ifsc_code_1 = 'SBIN0001234',
          branch_1 = 'Namakkal Main Branch',
          upi_id_1 = 'magizhshopping@upi',
          bank_name_2 = 'HDFC Bank',
          account_holder_name_2 = 'MAGIZH SHOPPING PRIVATE LIMITED',
          account_number_2 = '50200012345678',
          ifsc_code_2 = 'HDFC0000456',
          branch_2 = 'Namakkal Urban Branch',
          upi_id_2 = 'magizhpay@upi',
          updated_at = ?
        WHERE id = 1
      `, [nowIso]);
      console.log('[DB] Updated Admin payment config with dual accounts.');
    }
  }
}

function migrateIncrementalSlotAndWalletSchema(db) {
  try {
    const qInfo = db.exec('PRAGMA table_info(member_seniority_queue)');
    const qCols = (qInfo[0]?.values || []).map(r => r[1]);

    if (!qCols.includes('current_slot_progress')) {
      db.run('ALTER TABLE member_seniority_queue ADD COLUMN current_slot_progress INTEGER NOT NULL DEFAULT 0');
      console.log('[DB] Migrated member_seniority_queue: added current_slot_progress');
    }

    if (!qCols.includes('counted_in_slot_engine')) {
      db.run('ALTER TABLE member_seniority_queue ADD COLUMN counted_in_slot_engine INTEGER NOT NULL DEFAULT 0');
      // Mark pre-existing historical rows as already counted so they do not retroactively flood new slot counts
      db.run('UPDATE member_seniority_queue SET counted_in_slot_engine = 1');
      console.log('[DB] Migrated member_seniority_queue: added counted_in_slot_engine (historical rows marked counted)');
    }
  } catch (err) {
    console.error('[DB] Incremental slot migration error:', err.message);
  }

  try {
    db.run(`
      CREATE UNIQUE INDEX IF NOT EXISTS idx_unique_activation_bonus
      ON unified_wallet_transactions(member_id, wallet_type, category)
      WHERE category = 'MEMBERSHIP_ACTIVATION_BONUS'
    `);
  } catch (err) {
    console.error('[DB] Activation bonus unique index error:', err.message);
  }
}
