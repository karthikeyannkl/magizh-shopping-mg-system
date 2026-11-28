import { getDb } from './db.js';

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
             sponsor_id, membership_status, mg_level,
             address_line1, city, state, pincode,
             bank_holder_name, bank_name, bank_account_number, bank_ifsc, upi_id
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
        return {
          id: admin.id,
          member_id: admin.member_id,
          name: admin.name,
          email: admin.email,
          role: 'ADMIN',
          token: `mg_admin_${admin.id}_${Date.now()}`
        };
      }
    }

    // Fallback to env default admin
    if (cleanU === envUser.toLowerCase() && password === envPass) {
      return {
        id: 'admin_root_001',
        member_id: 'MG00000',
        name: 'Super Administrator',
        email: 'admin@magizhshopping.com',
        role: 'ADMIN',
        token: `mg_admin_root_${Date.now()}`
      };
    }

    throw new Error('Invalid administrative credentials.');
  }
};
