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
  const cfgRes = db.exec('SELECT COUNT(*) FROM admin_payment_config');
  const count = cfgRes[0]?.values[0]?.[0] || 0;
  if (count > 0) return;

  const nowIso = new Date().toISOString();
  db.run(`
    INSERT INTO admin_payment_config (
      id, bank_name, account_holder_name, account_number, ifsc_code,
      branch, upi_id, qr_code_url, updated_at
    ) VALUES (
      1, 'State Bank of India', 'MAGIZH SHOPPING PRIVATE LIMITED', '41234567890', 'SBIN0001234',
      'Namakkal Main Branch', 'magizhshopping@upi', '', ?
    )
  `, [nowIso]);
  console.log('[DB] Seeded default Admin payment config.');
}
