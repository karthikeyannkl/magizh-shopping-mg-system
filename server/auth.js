import crypto from 'crypto';
import { getDb } from './db.js';

const TOKEN_SECRET = process.env.ADMIN_TOKEN_SECRET || 'magizh_mg_staging_hmac_secret_v1_2026';

export function maskAccountNumber(accNo) {
  if (!accNo || typeof accNo !== 'string') return '';
  const clean = accNo.trim();
  if (clean.length <= 4) return '•'.repeat(Math.max(4, clean.length));
  const last4 = clean.slice(-4);
  return `${'•'.repeat(Math.max(4, clean.length - 4))}${last4}`;
}

export function signAdminToken(payload) {
  const data = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  return `mgt.${data}.${sig}`;
}

export function verifyAdminToken(token) {
  if (!token || typeof token !== 'string') return null;
  const cleanToken = token.replace(/^Bearer\s+/i, '').trim();
  const parts = cleanToken.split('.');
  if (parts.length !== 3 || parts[0] !== 'mgt') return null;

  const [, data, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'));
    if (!decoded || (decoded.role !== 'ADMIN' && decoded.role !== 'SUPER_ADMIN' && decoded.role !== 'ADMIN_VIEWER')) {
      return null;
    }
    return decoded;
  } catch (_) {
    return null;
  }
}

export function extractAdminFromRequest(req) {
  const authHeader = req.headers['authorization'] || req.headers['x-admin-token'] || '';
  if (!authHeader) return null;
  return verifyAdminToken(String(authHeader));
}

export function requireAuthorizedAdmin(req, res, next) {
  const adminSession = extractAdminFromRequest(req);
  if (!adminSession) {
    return res.status(403).json({
      success: false,
      error: 'Forbidden: Valid server-verified Admin authorization is required to access sensitive member details.'
    });
  }
  req.adminSession = adminSession;
  next();
}

export const authService = {
  loginUser(identifier, password) {
    const db = getDb();
    if (!db) throw new Error('Database not initialized');

    if (!identifier || !password) {
      throw new Error('Email/Member ID and password are required.');
    }

    const cleanId = identifier.trim().toLowerCase();
    const res = db.exec(`
      SELECT id, member_id, name, email, phone, password_hash, role,
             sponsor_id, membership_status, membership_activated_at, mg_level,
             address_line1, address_line2, city, state, pincode,
             bank_holder_name, bank_name, bank_account_number, bank_ifsc, upi_id, created_at
      FROM users
      WHERE LOWER(email) = ? OR LOWER(member_id) = ?
    `, [cleanId, cleanId]);

    if (!res[0] || !res[0].values[0]) {
      throw new Error('Invalid credentials: user not found.');
    }

    const cols = res[0].columns;
    const user = {};
    cols.forEach((c, idx) => user[c] = res[0].values[0][idx]);

    if (user.password_hash !== password) {
      throw new Error('Invalid credentials: incorrect password.');
    }

    // Do not return password hash
    delete user.password_hash;
    return user;
  },

  loginAdmin(username, password) {
    const db = getDb();
    if (!db) throw new Error('Database not initialized');

    const envUser = process.env.ADMIN_USERNAME || 'admin';
    const envPass = process.env.ADMIN_PASSWORD || 'adminpassword123';

    const cleanU = (username || '').trim().toLowerCase();

    // Check DB admin
    const res = db.exec("SELECT * FROM users WHERE (LOWER(email) = ? OR LOWER(member_id) = ?) AND role = 'ADMIN'", [cleanU, cleanU]);
    if (res[0] && res[0].values[0]) {
      const cols = res[0].columns;
      const admin = {};
      cols.forEach((c, idx) => admin[c] = res[0].values[0][idx]);
      if (admin.password_hash === password) {
        delete admin.password_hash;
        const token = signAdminToken({
          id: admin.id,
          member_id: admin.member_id,
          name: admin.name,
          email: admin.email,
          role: 'ADMIN',
          adminScope: 'SUPER_ADMIN',
          canViewFullBank: true,
          iat: Date.now()
        });
        return {
          id: admin.id,
          member_id: admin.member_id,
          name: admin.name,
          email: admin.email,
          role: 'ADMIN',
          adminScope: 'SUPER_ADMIN',
          canViewFullBank: true,
          token
        };
      }
    }

    // Fallback to env default admin
    if (cleanU === envUser.toLowerCase() && password === envPass) {
      const token = signAdminToken({
        id: 'admin_root_001',
        member_id: 'MG00000',
        name: 'Super Administrator',
        email: 'admin@magizhshopping.com',
        role: 'ADMIN',
        adminScope: 'SUPER_ADMIN',
        canViewFullBank: true,
        iat: Date.now()
      });
      return {
        id: 'admin_root_001',
        member_id: 'MG00000',
        name: 'Super Administrator',
        email: 'admin@magizhshopping.com',
        role: 'ADMIN',
        adminScope: 'SUPER_ADMIN',
        canViewFullBank: true,
        token
      };
    }

    throw new Error('Invalid administrative credentials.');
  },

  // Issue a restricted Viewer Admin token (cannot unmask full bank account numbers)
  issueLimitedViewerAdminToken(viewerId = 'admin_viewer_001', viewerName = 'Support Viewer Admin') {
    return signAdminToken({
      id: viewerId,
      name: viewerName,
      role: 'ADMIN_VIEWER',
      adminScope: 'VIEWER',
      canViewFullBank: false,
      iat: Date.now()
    });
  }
};
