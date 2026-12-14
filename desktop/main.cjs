const { app, BrowserWindow, ipcMain, dialog, safeStorage, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');

const APP_NAME = 'Nimsara Construction Desk';
const FULL_ACCESS_PERMISSIONS = ['dashboard.read', 'customers.read', 'customers.write', 'catalog.read', 'catalog.write', 'stock.read', 'stock.write', 'stock.adjust', 'vehicles.read', 'vehicles.write', 'sales.read', 'sales.write', 'sales.void', 'payments.write', 'payments.reverse', 'expenses.read', 'expenses.write', 'reports.read', 'settings.read', 'settings.write', 'users.write', 'backup.write', 'account.write'];
const PERMISSIONS = {
  owner: FULL_ACCESS_PERMISSIONS,
  developer: FULL_ACCESS_PERMISSIONS,
  manager: ['dashboard.read', 'customers.read', 'customers.write', 'catalog.read', 'catalog.write', 'stock.read', 'stock.write', 'stock.adjust', 'vehicles.read', 'vehicles.write', 'sales.read', 'sales.write', 'sales.void', 'payments.write', 'payments.reverse', 'expenses.read', 'expenses.write', 'reports.read', 'settings.read', 'account.write'],
  cashier: ['dashboard.read', 'customers.read', 'customers.write', 'catalog.read', 'stock.read', 'vehicles.read', 'sales.read', 'sales.write', 'payments.write', 'account.write'],
  dispatcher: ['dashboard.read', 'customers.read', 'catalog.read', 'stock.read', 'stock.write', 'vehicles.read', 'sales.read', 'sales.write', 'account.write']
};
const ROLE_NAMES = { owner: 'Owner', developer: 'Developer', manager: 'Manager', cashier: 'Cashier', dispatcher: 'Dispatcher' };
const MATERIALS = [
  ['34M', '3/4 Metal'],
  ['12M', '1/2 Metal'],
  ['DUST', 'Stone Dust'],
  ['ABC', 'Aggregate Base Course (ABC)']
];

let mainWindow;
let db;
let dbPath;
let userData;
let session = null;
const loginFailures = new Map();

function now() { return new Date().toISOString(); }
function today() {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Colombo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date());
  const values = Object.fromEntries(parts.filter(part => part.type !== 'literal').map(part => [part.type, part.value]));
  return `${values.year}-${values.month}-${values.day}`;
}
function id() { return crypto.randomUUID(); }
function text(value, label, max = 180, optional = false) {
  const clean = String(value ?? '').trim();
  if (!optional && !clean) throw new Error(`${label} is required.`);
  if (clean.length > max) throw new Error(`${label} must be ${max} characters or fewer.`);
  return clean;
}
function positive(value, label, allowZero = false) {
  const num = Number(value);
  if (!Number.isFinite(num) || (allowZero ? num < 0 : num <= 0)) throw new Error(`${label} must be ${allowZero ? 'zero or more' : 'greater than zero'}.`);
  if (num > 100000000) throw new Error(`${label} is too large.`);
  return num;
}
function moneyCents(value, label = 'Amount', allowZero = true) {
  const num = Number(value);
  if (!Number.isFinite(num) || (allowZero ? num < 0 : num <= 0)) throw new Error(`${label} must be ${allowZero ? 'zero or more' : 'greater than zero'}.`);
  if (num > 9999999999) throw new Error(`${label} is too large.`);
  return Math.round(num * 100);
}
function requirePermission(permission) {
  if (!session) throw new Error('Your session has ended. Sign in again.');
  if (!PERMISSIONS[session.role]?.includes(permission)) throw new Error('Your account does not have permission to do that.');
  return session;
}
function audit(action, entity, entityId, summary) {
  db.prepare('INSERT INTO audit_log (id, actor_id, actor_name, action, entity, entity_id, summary, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .run(id(), session?.id ?? null, session?.name ?? 'System', action, entity, entityId ?? null, String(summary).slice(0, 500), now());
}
function transaction(fn) {
  db.exec('BEGIN IMMEDIATE');
  try { const result = fn(); db.exec('COMMIT'); return result; }
  catch (error) { db.exec('ROLLBACK'); throw error; }
}
function openDatabase(filePath) {
  const next = new DatabaseSync(filePath);
  next.exec('PRAGMA foreign_keys = ON; PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  return next;
}
function initializeDatabase() {
  const version = db.prepare('PRAGMA user_version').get().user_version;
  if (version < 1) {
    const existingTables = db.prepare("SELECT COUNT(*) n FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").get().n;
    if (existingTables > 0) {
      const backupDir = path.join(userData, 'backups');
      fs.mkdirSync(backupDir, { recursive: true });
      writeEncryptedBackup(path.join(backupDir, `before-migration-${Date.now()}.nscbak`));
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL,
        password_hash TEXT NOT NULL, password_salt TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('owner','developer','manager','cashier','dispatcher')),
        active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY, name TEXT NOT NULL, company TEXT NOT NULL DEFAULT '', phone TEXT NOT NULL DEFAULT '',
        address TEXT NOT NULL DEFAULT '', credit_limit_cents INTEGER NOT NULL DEFAULT 0, notes TEXT NOT NULL DEFAULT '',
        active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY, sku TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL, unit TEXT NOT NULL,
        price_cents INTEGER NOT NULL DEFAULT 0, on_hand REAL NOT NULL DEFAULT 0, reorder_level REAL NOT NULL DEFAULT 0,
        active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS vehicles (
        id TEXT PRIMARY KEY, registration TEXT NOT NULL UNIQUE COLLATE NOCASE, description TEXT NOT NULL DEFAULT '',
        capacity REAL NOT NULL DEFAULT 0, unit TEXT NOT NULL DEFAULT 'Cube', driver_name TEXT NOT NULL DEFAULT '',
        driver_phone TEXT NOT NULL DEFAULT '', active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS invoices (
        id TEXT PRIMARY KEY, invoice_no TEXT NOT NULL UNIQUE, business_date TEXT NOT NULL, customer_id TEXT,
        customer_name TEXT NOT NULL, customer_phone TEXT NOT NULL DEFAULT '', vehicle_id TEXT, vehicle_registration TEXT NOT NULL DEFAULT '',
        subtotal_cents INTEGER NOT NULL, discount_cents INTEGER NOT NULL DEFAULT 0, tax_percent REAL NOT NULL DEFAULT 0,
        tax_cents INTEGER NOT NULL DEFAULT 0, total_cents INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'UNPAID',
        notes TEXT NOT NULL DEFAULT '', created_by TEXT NOT NULL, created_at TEXT NOT NULL,
        FOREIGN KEY(customer_id) REFERENCES customers(id) ON DELETE SET NULL,
        FOREIGN KEY(vehicle_id) REFERENCES vehicles(id) ON DELETE SET NULL
      );
      CREATE TABLE IF NOT EXISTS invoice_items (
        id TEXT PRIMARY KEY, invoice_id TEXT NOT NULL, product_id TEXT, sku_snapshot TEXT NOT NULL,
        name_snapshot TEXT NOT NULL, unit_snapshot TEXT NOT NULL, quantity REAL NOT NULL,
        unit_price_cents INTEGER NOT NULL, line_total_cents INTEGER NOT NULL,
        FOREIGN KEY(invoice_id) REFERENCES invoices(id) ON DELETE CASCADE,
        FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE SET NULL
      );
      CREATE TABLE IF NOT EXISTS payments (
        id TEXT PRIMARY KEY, invoice_id TEXT NOT NULL, amount_cents INTEGER NOT NULL, method TEXT NOT NULL,
        business_date TEXT NOT NULL, reference TEXT NOT NULL DEFAULT '', status TEXT NOT NULL DEFAULT 'POSTED', created_by TEXT NOT NULL, created_at TEXT NOT NULL,
        FOREIGN KEY(invoice_id) REFERENCES invoices(id) ON DELETE RESTRICT
      );
      CREATE TABLE IF NOT EXISTS payment_reversals (
        id TEXT PRIMARY KEY, payment_id TEXT NOT NULL, amount_cents INTEGER NOT NULL, method TEXT NOT NULL,
        business_date TEXT NOT NULL, reason TEXT NOT NULL, created_by TEXT NOT NULL, created_at TEXT NOT NULL,
        FOREIGN KEY(payment_id) REFERENCES payments(id) ON DELETE RESTRICT
      );
      CREATE TABLE IF NOT EXISTS stock_movements (
        id TEXT PRIMARY KEY, product_id TEXT NOT NULL, movement_type TEXT NOT NULL, quantity_delta REAL NOT NULL,
        unit_snapshot TEXT NOT NULL, reference TEXT NOT NULL DEFAULT '', notes TEXT NOT NULL DEFAULT '',
        created_by TEXT NOT NULL, created_at TEXT NOT NULL,
        FOREIGN KEY(product_id) REFERENCES products(id) ON DELETE RESTRICT
      );
      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY, category TEXT NOT NULL, description TEXT NOT NULL, amount_cents INTEGER NOT NULL,
        method TEXT NOT NULL, business_date TEXT NOT NULL, reference TEXT NOT NULL DEFAULT '',
        created_by TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE TABLE IF NOT EXISTS audit_log (
        id TEXT PRIMARY KEY, actor_id TEXT, actor_name TEXT NOT NULL, action TEXT NOT NULL,
        entity TEXT NOT NULL, entity_id TEXT, summary TEXT NOT NULL, created_at TEXT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS idx_invoices_date ON invoices(business_date);
      CREATE INDEX IF NOT EXISTS idx_invoices_customer ON invoices(customer_id);
      CREATE INDEX IF NOT EXISTS idx_items_invoice ON invoice_items(invoice_id);
      CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_id);
      CREATE INDEX IF NOT EXISTS idx_movements_product ON stock_movements(product_id, created_at);
      CREATE INDEX IF NOT EXISTS idx_expenses_date ON expenses(business_date);
      CREATE INDEX IF NOT EXISTS idx_audit_date ON audit_log(created_at);
    `);
    const defaults = {
      businessName: 'Nimsara Construction', businessType: 'Stone crusher / construction material business', businessStatus: 'Registered business',
      country: 'Sri Lanka', currency: 'LKR', timezone: 'Asia/Colombo',
      address: 'Podu Susana Bumiya, Maradankulama, Pitipasa (50300)', phone: '071 305 7047',
      alternatePhone: '077 602 2049', ownerName: 'Suminda Senadheera', managerName: 'Sirima Senadheera',
      invoicePrefix: 'NSC', taxPercent: '0', backupRetention: '14', lastAutoBackupDate: ''
    };
    const insertSetting = db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)');
    for (const [key, value] of Object.entries(defaults)) insertSetting.run(key, String(value));
    const insertProduct = db.prepare('INSERT OR IGNORE INTO products (id, sku, name, unit, price_cents, on_hand, reorder_level, active, created_at, updated_at) VALUES (?, ?, ?, ?, 0, 0, 0, 1, ?, ?)');
    for (const [sku, name] of MATERIALS) insertProduct.run(id(), sku, name, 'Cube', now(), now());
    db.exec('PRAGMA user_version = 1');
  }
  const currentVersion = db.prepare('PRAGMA user_version').get().user_version;
  if (currentVersion < 2) {
    if (db.prepare('SELECT COUNT(*) AS n FROM users').get().n > 0) {
      const backupDir = path.join(userData, 'backups');
      fs.mkdirSync(backupDir, { recursive: true });
      writeEncryptedBackup(path.join(backupDir, `before-developer-role-${Date.now()}.nscbak`));
    }
    transaction(() => {
      db.exec(`
        CREATE TABLE users_v2 (
          id TEXT PRIMARY KEY, username TEXT NOT NULL UNIQUE COLLATE NOCASE, display_name TEXT NOT NULL,
          password_hash TEXT NOT NULL, password_salt TEXT NOT NULL,
          role TEXT NOT NULL CHECK(role IN ('owner','developer','manager','cashier','dispatcher')),
          active INTEGER NOT NULL DEFAULT 1, created_at TEXT NOT NULL
        );
        INSERT INTO users_v2 (id, username, display_name, password_hash, password_salt, role, active, created_at)
          SELECT id, username, display_name, password_hash, password_salt, role, active, created_at FROM users;
        DROP TABLE users;
        ALTER TABLE users_v2 RENAME TO users;
        PRAGMA user_version = 2;
      `);
    });
  }
}
function settingsObject() {
  return Object.fromEntries(db.prepare('SELECT key, value FROM settings').all().map(row => [row.key, row.value]));
}
function userView(row) {
  return { id: row.id, username: row.username, name: row.display_name, role: row.role, roleName: ROLE_NAMES[row.role], permissions: PERMISSIONS[row.role] };
}
function countRows(table) { return db.prepare(`SELECT COUNT(*) AS n FROM ${table}`).get().n; }
function balanceForCustomer(customerId) {
  return db.prepare(`SELECT COALESCE(SUM(i.total_cents - COALESCE(p.paid, 0)), 0) AS balance
    FROM invoices i LEFT JOIN (SELECT p.invoice_id, SUM(p.amount_cents - COALESCE(r.reversed, 0)) AS paid FROM payments p
      LEFT JOIN (SELECT payment_id, SUM(amount_cents) AS reversed FROM payment_reversals GROUP BY payment_id) r ON r.payment_id=p.id
      WHERE p.status='POSTED' GROUP BY p.invoice_id) p ON p.invoice_id=i.id
    WHERE i.customer_id=? AND i.status!='VOID'`).get(customerId).balance;
}
function paidForInvoice(invoiceId) {
  return db.prepare(`SELECT COALESCE(SUM(p.amount_cents - COALESCE(r.reversed, 0)), 0) AS paid FROM payments p
    LEFT JOIN (SELECT payment_id, SUM(amount_cents) AS reversed FROM payment_reversals GROUP BY payment_id) r ON r.payment_id=p.id
    WHERE p.invoice_id=? AND p.status='POSTED'`).get(invoiceId).paid;
}
function updateInvoiceStatus(invoiceId) {
  const invoice = db.prepare('SELECT total_cents, status FROM invoices WHERE id=?').get(invoiceId);
  if (!invoice || invoice.status === 'VOID') return;
  const paid = paidForInvoice(invoiceId);
  const status = paid >= invoice.total_cents ? 'PAID' : paid > 0 ? 'PARTIAL' : 'UNPAID';
  db.prepare('UPDATE invoices SET status=? WHERE id=?').run(status, invoiceId);
}
function invoiceRows(search = '') {
  const query = `%${String(search).trim()}%`;
  return db.prepare(`SELECT i.*, COALESCE(c.name, i.customer_name) AS customer_display,
    COALESCE((SELECT SUM(p.amount_cents - COALESCE((SELECT SUM(r.amount_cents) FROM payment_reversals r WHERE r.payment_id=p.id), 0)) FROM payments p WHERE p.invoice_id=i.id AND p.status='POSTED'), 0) AS paid_cents
    FROM invoices i LEFT JOIN customers c ON c.id=i.customer_id
    WHERE (?='' OR i.invoice_no LIKE ? OR i.customer_name LIKE ? OR i.vehicle_registration LIKE ?)
    ORDER BY i.created_at DESC LIMIT 400`).all(search.trim(), query, query, query);
}
function customerRows(search = '') {
  const query = `%${String(search).trim()}%`;
  return db.prepare(`SELECT c.*, COALESCE(x.balance, 0) AS balance_cents, COALESCE(x.trips, 0) AS trip_count FROM customers c
    LEFT JOIN (SELECT i.customer_id, SUM(i.total_cents-COALESCE(p.paid,0)) balance, COUNT(*) trips FROM invoices i
      LEFT JOIN (SELECT p.invoice_id, SUM(p.amount_cents-COALESCE(r.reversed,0)) paid FROM payments p
        LEFT JOIN (SELECT payment_id,SUM(amount_cents) reversed FROM payment_reversals GROUP BY payment_id) r ON r.payment_id=p.id
        WHERE p.status='POSTED' GROUP BY p.invoice_id) p ON p.invoice_id=i.id WHERE i.status!='VOID' GROUP BY i.customer_id) x ON x.customer_id=c.id
    WHERE c.active=1 AND (?='' OR c.name LIKE ? OR c.company LIKE ? OR c.phone LIKE ?) ORDER BY c.name COLLATE NOCASE`).all(search.trim(), query, query, query);
}
function productRows(search = '') {
  const query = `%${String(search).trim()}%`;
  return db.prepare("SELECT * FROM products WHERE active=1 AND (?='' OR name LIKE ? OR sku LIKE ?) ORDER BY name COLLATE NOCASE").all(search.trim(), query, query);
}
function vehicleRows(search = '') {
  const query = `%${String(search).trim()}%`;
  return db.prepare(`SELECT v.*, (SELECT COUNT(*) FROM invoices i WHERE i.vehicle_id=v.id AND i.status!='VOID') AS dispatch_count FROM vehicles v
    WHERE v.active=1 AND (?='' OR v.registration LIKE ? OR v.description LIKE ? OR v.driver_name LIKE ?) ORDER BY v.registration COLLATE NOCASE`).all(search.trim(), query, query, query);
}
function invoiceDetail(invoiceId) {
  const invoice = db.prepare(`SELECT i.*, COALESCE(c.name,i.customer_name) customer_display, COALESCE(c.phone,i.customer_phone) customer_phone_display,
    COALESCE((SELECT SUM(p.amount_cents-COALESCE((SELECT SUM(r.amount_cents) FROM payment_reversals r WHERE r.payment_id=p.id),0)) FROM payments p WHERE p.invoice_id=i.id AND p.status='POSTED'),0) paid_cents
    FROM invoices i LEFT JOIN customers c ON c.id=i.customer_id WHERE i.id=?`).get(invoiceId);
  if (!invoice) throw new Error('Dispatch record not found.');
  invoice.items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id=? ORDER BY rowid').all(invoiceId);
  invoice.payments = db.prepare(`SELECT p.*, COALESCE((SELECT SUM(r.amount_cents) FROM payment_reversals r WHERE r.payment_id=p.id),0) reversed_cents FROM payments p WHERE p.invoice_id=? ORDER BY p.created_at`).all(invoiceId);
  return invoice;
}
function requireActiveSession() {
  if (!session) throw new Error('Your session has ended. Sign in again.');
  return session;
}

function registerIpc() {
  const handle = (channel, permission, fn) => ipcMain.handle(channel, async (_event, args) => {
    if (permission) requirePermission(permission);
    else requireActiveSession();
    return fn(args ?? {});
  });

  ipcMain.handle('setup:status', () => ({ needed: countRows('users') === 0 }));
  ipcMain.handle('setup:create-owner', (_event, args) => transaction(() => {
    if (countRows('users') !== 0) throw new Error('Owner setup is already complete. Sign in with an existing account.');
    const name = text(args.name, 'Name', 100);
    const username = text(args.username, 'Username', 40).toLowerCase();
    const password = text(args.password, 'Password', 200);
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new Error('Username must be 3–40 characters using letters, numbers, dots, underscores or hyphens.');
    if (password.length < 8) throw new Error('Use a password with at least 8 characters.');
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const userId = id();
    db.prepare('INSERT INTO users (id, username, display_name, password_hash, password_salt, role, active, created_at) VALUES (?, ?, ?, ?, ?, ?, 1, ?)').run(userId, username, name, hash, salt, 'owner', now());
    session = { id: userId, username, name, role: 'owner' };
    audit('CREATE', 'user', userId, `Initial owner account created (${username})`);
    return { user: userView({ id: userId, username, display_name: name, role: 'owner' }) };
  }));
  ipcMain.handle('auth:login', (_event, args) => {
    const username = text(args.username, 'Username', 40).toLowerCase();
    const key = username.toLowerCase();
    const failures = loginFailures.get(key) ?? { count: 0, until: 0 };
    if (failures.until > Date.now()) throw new Error('Too many sign-in attempts. Try again in a moment.');
    const row = db.prepare('SELECT * FROM users WHERE username=? AND active=1').get(username);
    let ok = false;
    if (row) {
      const attempt = crypto.scryptSync(String(args.password ?? ''), row.password_salt, 64);
      ok = crypto.timingSafeEqual(attempt, Buffer.from(row.password_hash, 'hex'));
    }
    if (!ok) {
      failures.count += 1;
      if (failures.count >= 5) { failures.count = 0; failures.until = Date.now() + 30000; }
      loginFailures.set(key, failures);
      throw new Error('Username or password is incorrect.');
    }
    loginFailures.delete(key);
    session = { id: row.id, username: row.username, name: row.display_name, role: row.role };
    return { user: userView(row) };
  });
  ipcMain.handle('auth:session', () => session ? { user: userView({ id: session.id, username: session.username, display_name: session.name, role: session.role }) } : null);
  ipcMain.handle('auth:logout', () => { session = null; return true; });
  handle('auth:change-password', null, args => {
    const user = requireActiveSession();
    const oldPassword = String(args.currentPassword ?? '');
    const newPassword = text(args.newPassword, 'New password', 200);
    if (newPassword.length < 8) throw new Error('Use a new password with at least 8 characters.');
    const row = db.prepare('SELECT * FROM users WHERE id=?').get(user.id);
    const attempt = crypto.scryptSync(oldPassword, row.password_salt, 64);
    if (!crypto.timingSafeEqual(attempt, Buffer.from(row.password_hash, 'hex'))) throw new Error('Current password is incorrect.');
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(newPassword, salt, 64).toString('hex');
    db.prepare('UPDATE users SET password_hash=?, password_salt=? WHERE id=?').run(hash, salt, user.id);
    audit('PASSWORD_CHANGE', 'user', user.id, 'User changed their password');
    return true;
  });

  handle('dashboard:get', 'dashboard.read', () => {
    const date = today();
    const sales = db.prepare("SELECT COALESCE(SUM(total_cents),0) total, COUNT(*) trips FROM invoices WHERE business_date=? AND status!='VOID'").get(date);
    const payments = db.prepare("SELECT COALESCE(SUM(p.amount_cents),0) amount FROM payments p WHERE p.business_date=? AND p.status='POSTED'").get(date);
    const due = db.prepare("SELECT COALESCE(SUM(i.total_cents-COALESCE(p.paid,0)),0) amount FROM invoices i LEFT JOIN (SELECT p.invoice_id,SUM(p.amount_cents-COALESCE(r.reversed,0)) paid FROM payments p LEFT JOIN (SELECT payment_id,SUM(amount_cents) reversed FROM payment_reversals GROUP BY payment_id) r ON r.payment_id=p.id WHERE p.status='POSTED' GROUP BY p.invoice_id) p ON p.invoice_id=i.id WHERE i.status!='VOID'").get();
    const lowStock = db.prepare('SELECT COUNT(*) n FROM products WHERE active=1 AND reorder_level>0 AND on_hand<=reorder_level').get().n;
    const recent = invoiceRows('').slice(0, 6);
    const lowItems = db.prepare('SELECT id,sku,name,unit,on_hand,reorder_level FROM products WHERE active=1 AND reorder_level>0 AND on_hand<=reorder_level ORDER BY on_hand LIMIT 5').all();
    return { date, salesCents: sales.total, trips: sales.trips, receivedCents: payments.amount, dueCents: due.amount, lowStock, recent, lowItems };
  });

  handle('customers:list', 'customers.read', args => customerRows(args.search));
  handle('customers:save', 'customers.write', args => {
    const name = text(args.name, 'Customer name', 120);
    const company = text(args.company, 'Company', 120, true);
    const phone = text(args.phone, 'Phone', 40, true);
    const address = text(args.address, 'Address', 250, true);
    const notes = text(args.notes, 'Notes', 1000, true);
    const current = args.id ? db.prepare('SELECT credit_limit_cents FROM customers WHERE id=? AND active=1').get(args.id) : null;
    const credit = ['owner','developer','manager'].includes(session.role) ? moneyCents(args.creditLimit ?? 0, 'Credit limit') : current?.credit_limit_cents ?? 0;
    if (args.id) {
      db.prepare('UPDATE customers SET name=?,company=?,phone=?,address=?,credit_limit_cents=?,notes=?,updated_at=? WHERE id=? AND active=1').run(name, company, phone, address, credit, notes, now(), args.id);
      audit('UPDATE', 'customer', args.id, `Updated customer ${name}`);
      return args.id;
    }
    const customerId = id();
    db.prepare('INSERT INTO customers (id,name,company,phone,address,credit_limit_cents,notes,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)').run(customerId, name, company, phone, address, credit, notes, now(), now());
    audit('CREATE', 'customer', customerId, `Added customer ${name}`);
    return customerId;
  });
  handle('customers:delete', 'customers.write', args => {
    const row = db.prepare('SELECT name FROM customers WHERE id=? AND active=1').get(args.id);
    if (!row) throw new Error('Customer not found.');
    if (balanceForCustomer(args.id) > 0) throw new Error('This customer has an outstanding balance. Collect or reverse the balance before archiving.');
    db.prepare('UPDATE customers SET active=0,updated_at=? WHERE id=?').run(now(), args.id);
    audit('ARCHIVE', 'customer', args.id, `Archived customer ${row.name}`);
    return true;
  });
  handle('customers:history', 'customers.read', args => {
    const row = db.prepare('SELECT * FROM customers WHERE id=?').get(args.id);
    if (!row) throw new Error('Customer not found.');
    return { customer: row, invoices: db.prepare('SELECT * FROM invoices WHERE customer_id=? ORDER BY created_at DESC LIMIT 200').all(args.id) };
  });

  handle('catalog:list', 'catalog.read', args => productRows(args.search));
  handle('catalog:save', 'catalog.write', args => {
    const sku = text(args.sku, 'Product code', 24).toUpperCase();
    const name = text(args.name, 'Product name', 100);
    const unit = text(args.unit, 'Selling unit', 30);
    const price = moneyCents(args.price ?? 0, 'Price');
    const reorder = positive(args.reorderLevel ?? 0, 'Low stock alert level', true);
    if (!/^[A-Z0-9._-]{1,24}$/.test(sku)) throw new Error('Product code may use letters, numbers, dots, underscores and hyphens.');
    if (args.id) {
      const current = db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(args.id);
      if (!current) throw new Error('Product not found.');
      if (current.unit !== unit && countRows('invoice_items') && db.prepare('SELECT COUNT(*) n FROM invoice_items WHERE product_id=?').get(args.id).n > 0) throw new Error('Selling unit cannot change after this product has appeared on a dispatch.');
      db.prepare('UPDATE products SET sku=?,name=?,unit=?,price_cents=?,reorder_level=?,updated_at=? WHERE id=?').run(sku, name, unit, price, reorder, now(), args.id);
      audit('UPDATE', 'product', args.id, `Updated ${name}; current stock ${current.on_hand} ${current.unit}`);
      return args.id;
    }
    const productId = id();
    db.prepare('INSERT INTO products (id,sku,name,unit,price_cents,on_hand,reorder_level,created_at,updated_at) VALUES (?,?,?,?,?,0,?,?,?)').run(productId, sku, name, unit, price, reorder, now(), now());
    audit('CREATE', 'product', productId, `Added product ${name}`);
    return productId;
  });
  handle('catalog:delete', 'catalog.write', args => {
    const row = db.prepare('SELECT name FROM products WHERE id=? AND active=1').get(args.id);
    if (!row) throw new Error('Product not found.');
    const balance = db.prepare('SELECT on_hand FROM products WHERE id=?').get(args.id).on_hand;
    if (balance > 0) throw new Error(`This material still has ${balance} in stock. Adjust the stock to zero before archiving.`);
    db.prepare('UPDATE products SET active=0,updated_at=? WHERE id=?').run(now(), args.id);
    audit('ARCHIVE', 'product', args.id, `Archived product ${row.name}`);
    return true;
  });

  handle('stock:movements', 'stock.read', args => {
    const where = args.productId ? 'WHERE m.product_id=?' : '';
    const rows = args.productId
      ? db.prepare(`SELECT m.*,p.name product_name,p.sku FROM stock_movements m JOIN products p ON p.id=m.product_id ${where} ORDER BY m.created_at DESC LIMIT 400`).all(args.productId)
      : db.prepare('SELECT m.*,p.name product_name,p.sku FROM stock_movements m JOIN products p ON p.id=m.product_id ORDER BY m.created_at DESC LIMIT 400').all();
    return rows;
  });
  handle('stock:move', 'stock.write', args => transaction(() => {
    const product = db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(args.productId);
    if (!product) throw new Error('Choose an active product.');
    const type = text(args.type, 'Movement type', 20);
    if (!['PRODUCTION', 'ADJUST_IN', 'ADJUST_OUT'].includes(type)) throw new Error('Choose production or a stock adjustment.');
    if (type !== 'PRODUCTION') requirePermission('stock.adjust');
    const quantity = positive(args.quantity, 'Quantity');
    const note = text(args.notes, 'Reason or note', 300, type === 'PRODUCTION');
    const delta = type === 'ADJUST_OUT' ? -quantity : quantity;
    if (product.on_hand + delta < -0.000001) throw new Error('This adjustment would make stock negative.');
    db.prepare('UPDATE products SET on_hand=?,updated_at=? WHERE id=?').run(product.on_hand + delta, now(), product.id);
    const movementId = id();
    db.prepare('INSERT INTO stock_movements (id,product_id,movement_type,quantity_delta,unit_snapshot,notes,created_by,created_at) VALUES (?,?,?,?,?,?,?,?)').run(movementId, product.id, type, delta, product.unit, note, session.id, now());
    audit(type, 'stock', movementId, `${type.replace('_', ' ')} ${quantity} ${product.unit} of ${product.name}${note ? ` — ${note}` : ''}`);
    return movementId;
  }));

  handle('vehicles:list', 'vehicles.read', args => vehicleRows(args.search));
  handle('vehicles:save', 'vehicles.write', args => {
    const registration = text(args.registration, 'Registration', 24).toUpperCase();
    const description = text(args.description, 'Vehicle description', 100, true);
    const capacity = positive(args.capacity ?? 0, 'Capacity', true);
    const unit = text(args.unit ?? 'Cube', 'Capacity unit', 30);
    const driverName = text(args.driverName, 'Driver name', 100, true);
    const driverPhone = text(args.driverPhone, 'Driver phone', 40, true);
    if (args.id) {
      db.prepare('UPDATE vehicles SET registration=?,description=?,capacity=?,unit=?,driver_name=?,driver_phone=?,updated_at=? WHERE id=? AND active=1').run(registration, description, capacity, unit, driverName, driverPhone, now(), args.id);
      audit('UPDATE', 'vehicle', args.id, `Updated vehicle ${registration}`);
      return args.id;
    }
    const vehicleId = id();
    db.prepare('INSERT INTO vehicles (id,registration,description,capacity,unit,driver_name,driver_phone,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?)').run(vehicleId, registration, description, capacity, unit, driverName, driverPhone, now(), now());
    audit('CREATE', 'vehicle', vehicleId, `Added vehicle ${registration}`);
    return vehicleId;
  });
  handle('vehicles:delete', 'vehicles.write', args => {
    const row = db.prepare('SELECT registration FROM vehicles WHERE id=? AND active=1').get(args.id);
    if (!row) throw new Error('Vehicle not found.');
    db.prepare('UPDATE vehicles SET active=0,updated_at=? WHERE id=?').run(now(), args.id);
    audit('ARCHIVE', 'vehicle', args.id, `Archived vehicle ${row.registration}`);
    return true;
  });

  handle('sales:list', 'sales.read', args => invoiceRows(args.search));
  handle('sales:detail', 'sales.read', args => invoiceDetail(text(args.id, 'Dispatch id', 50)));
  handle('sales:create', 'sales.write', args => transaction(() => {
    if (!Array.isArray(args.items) || args.items.length < 1 || args.items.length > 50) throw new Error('Add between 1 and 50 products to the dispatch.');
    const selectedCustomer = args.customerId ? db.prepare('SELECT * FROM customers WHERE id=? AND active=1').get(args.customerId) : null;
    if (args.customerId && !selectedCustomer) throw new Error('Selected customer is not active.');
    const selectedVehicle = args.vehicleId ? db.prepare('SELECT * FROM vehicles WHERE id=? AND active=1').get(args.vehicleId) : null;
    if (args.vehicleId && !selectedVehicle) throw new Error('Selected vehicle is not active.');
    let subtotal = 0;
    const lines = args.items.map(item => {
      const product = db.prepare('SELECT * FROM products WHERE id=? AND active=1').get(item.productId);
      if (!product) throw new Error('A product in this dispatch is no longer available.');
      const quantity = positive(item.quantity, `Quantity for ${product.name}`);
      const unitPrice = moneyCents(item.unitPrice, `Price for ${product.name}`, false);
      if (!['owner','developer','manager'].includes(session.role) && unitPrice !== product.price_cents) throw new Error(`Only an owner, developer or manager can change the catalog price for ${product.name}.`);
      if (product.on_hand + 0.000001 < quantity) throw new Error(`Not enough ${product.name} in stock. Available: ${product.on_hand} ${product.unit}.`);
      const lineTotal = Math.round(unitPrice * quantity);
      subtotal += lineTotal;
      return { product, quantity, unitPrice, lineTotal };
    });
    const discount = moneyCents(args.discount ?? 0, 'Discount');
    if (discount > subtotal) throw new Error('Discount cannot exceed the product total.');
    if (discount > 0 && !['owner','developer','manager'].includes(session.role)) throw new Error('Only an owner, developer or manager can apply a discount.');
    const settings = settingsObject();
    const taxPercent = Number(settings.taxPercent || 0);
    if (!Number.isFinite(taxPercent) || taxPercent < 0 || taxPercent > 100) throw new Error('Tax setting must be between 0 and 100%.');
    const tax = Math.round((subtotal - discount) * taxPercent / 100);
    const total = subtotal - discount + tax;
    const initialPayment = moneyCents(args.paidNow ?? 0, 'Amount received');
    if (initialPayment > total) throw new Error('Amount received cannot exceed the dispatch total.');
    if (initialPayment > 0 && !PERMISSIONS[session.role].includes('payments.write')) throw new Error('Your role cannot accept a payment during dispatch.');
    if (selectedCustomer && selectedCustomer.credit_limit_cents > 0 && initialPayment < total) {
      const oldBalance = balanceForCustomer(selectedCustomer.id);
      if (oldBalance + total - initialPayment > selectedCustomer.credit_limit_cents) throw new Error(`This would exceed ${selectedCustomer.name}’s credit limit.`);
    }
    const date = today();
    const prefix = (settings.invoicePrefix || 'NSC').replace(/[^a-z0-9-]/gi, '').slice(0, 10) || 'NSC';
    const count = db.prepare('SELECT COUNT(*) n FROM invoices WHERE business_date=?').get(date).n + 1;
    const invoiceNo = `${prefix}-${date.replaceAll('-', '')}-${String(count).padStart(4, '0')}`;
    const invoiceId = id();
    const customerName = selectedCustomer?.name ?? 'Walk-in customer';
    const phone = selectedCustomer?.phone ?? '';
    const registration = selectedVehicle?.registration ?? text(args.vehicleRegistration, 'Vehicle registration', 24, true).toUpperCase();
    db.prepare(`INSERT INTO invoices (id,invoice_no,business_date,customer_id,customer_name,customer_phone,vehicle_id,vehicle_registration,subtotal_cents,discount_cents,tax_percent,tax_cents,total_cents,status,notes,created_by,created_at)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,'UNPAID',?,?,?)`).run(invoiceId, invoiceNo, date, selectedCustomer?.id ?? null, customerName, phone, selectedVehicle?.id ?? null, registration, subtotal, discount, taxPercent, tax, total, text(args.notes, 'Dispatch notes', 500, true), session.id, now());
    for (const line of lines) {
      db.prepare('INSERT INTO invoice_items (id,invoice_id,product_id,sku_snapshot,name_snapshot,unit_snapshot,quantity,unit_price_cents,line_total_cents) VALUES (?,?,?,?,?,?,?,?,?)').run(id(), invoiceId, line.product.id, line.product.sku, line.product.name, line.product.unit, line.quantity, line.unitPrice, line.lineTotal);
      db.prepare('UPDATE products SET on_hand=on_hand-?,updated_at=? WHERE id=?').run(line.quantity, now(), line.product.id);
      db.prepare('INSERT INTO stock_movements (id,product_id,movement_type,quantity_delta,unit_snapshot,reference,notes,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?)').run(id(), line.product.id, 'SALE', -line.quantity, line.product.unit, invoiceNo, 'Dispatch', session.id, now());
    }
    if (initialPayment > 0) db.prepare('INSERT INTO payments (id,invoice_id,amount_cents,method,business_date,reference,created_by,created_at) VALUES (?,?,?,?,?,?,?,?)').run(id(), invoiceId, initialPayment, text(args.method ?? 'Cash', 'Payment method', 30), date, text(args.reference, 'Payment reference', 80, true), session.id, now());
    updateInvoiceStatus(invoiceId);
    audit('CREATE', 'dispatch', invoiceId, `Created ${invoiceNo} for ${customerName}; total LKR ${(total / 100).toFixed(2)}`);
    return invoiceDetail(invoiceId);
  }));
  handle('sales:void', 'sales.void', args => transaction(() => {
    const invoice = db.prepare('SELECT * FROM invoices WHERE id=?').get(args.id);
    if (!invoice) throw new Error('Dispatch record not found.');
    if (invoice.status === 'VOID') throw new Error('This dispatch is already void.');
    if (paidForInvoice(invoice.id) > 0) throw new Error('Reverse or refund the recorded payments before voiding this dispatch.');
    const items = db.prepare('SELECT * FROM invoice_items WHERE invoice_id=?').all(invoice.id);
    for (const item of items) {
      const product = db.prepare('SELECT on_hand,unit FROM products WHERE id=?').get(item.product_id);
      if (!product) continue;
      db.prepare('UPDATE products SET on_hand=on_hand+?,updated_at=? WHERE id=?').run(item.quantity, now(), item.product_id);
      db.prepare('INSERT INTO stock_movements (id,product_id,movement_type,quantity_delta,unit_snapshot,reference,notes,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?)').run(id(), item.product_id, 'VOID_RESTOCK', item.quantity, item.unit_snapshot, invoice.invoice_no, 'Restocked after dispatch void', session.id, now());
    }
    db.prepare("UPDATE invoices SET status='VOID' WHERE id=?").run(invoice.id);
    audit('VOID', 'dispatch', invoice.id, `Voided ${invoice.invoice_no}: ${text(args.reason, 'Reason', 300)}`);
    return true;
  }));
  handle('payments:collect', 'payments.write', args => transaction(() => {
    const invoice = db.prepare('SELECT * FROM invoices WHERE id=?').get(args.invoiceId);
    if (!invoice || invoice.status === 'VOID') throw new Error('Choose an open dispatch.');
    const due = invoice.total_cents - paidForInvoice(invoice.id);
    const amount = moneyCents(args.amount, 'Payment amount', false);
    if (amount > due) throw new Error(`Payment is greater than the remaining balance of LKR ${(due / 100).toFixed(2)}.`);
    const method = text(args.method ?? 'Cash', 'Payment method', 30);
    const paymentId = id();
    db.prepare('INSERT INTO payments (id,invoice_id,amount_cents,method,business_date,reference,created_by,created_at) VALUES (?,?,?,?,?,?,?,?)').run(paymentId, invoice.id, amount, method, today(), text(args.reference, 'Reference', 80, true), session.id, now());
    updateInvoiceStatus(invoice.id);
    audit('PAYMENT', 'payment', paymentId, `Received LKR ${(amount / 100).toFixed(2)} against ${invoice.invoice_no} by ${method}`);
    return invoiceDetail(invoice.id);
  }));
  handle('payments:reverse', 'payments.reverse', args => transaction(() => {
    const payment = db.prepare('SELECT * FROM payments WHERE id=? AND status=\'POSTED\'').get(args.paymentId);
    if (!payment) throw new Error('Payment not found.');
    const already = db.prepare('SELECT COALESCE(SUM(amount_cents),0) n FROM payment_reversals WHERE payment_id=?').get(payment.id).n;
    const remaining = payment.amount_cents - already;
    const amount = moneyCents(args.amount, 'Reversal amount', false);
    if (amount > remaining) throw new Error(`Maximum reversal is LKR ${(remaining / 100).toFixed(2)}.`);
    const reversalId = id();
    const method = text(args.method ?? payment.method, 'Refund method', 30);
    const reason = text(args.reason, 'Reason', 300);
    db.prepare('INSERT INTO payment_reversals (id,payment_id,amount_cents,method,business_date,reason,created_by,created_at) VALUES (?,?,?,?,?,?,?,?)').run(reversalId, payment.id, amount, method, today(), reason, session.id, now());
    updateInvoiceStatus(payment.invoice_id);
    audit('PAYMENT_REVERSAL', 'payment', payment.id, `Reversed LKR ${(amount / 100).toFixed(2)} from ${payment.method}; returned by ${method}: ${reason}`);
    return invoiceDetail(payment.invoice_id);
  }));

  handle('expenses:list', 'expenses.read', args => {
    const start = args.start || '0000-01-01';
    const end = args.end || '9999-12-31';
    return db.prepare('SELECT * FROM expenses WHERE business_date BETWEEN ? AND ? ORDER BY business_date DESC,created_at DESC LIMIT 500').all(start, end);
  });
  handle('expenses:save', 'expenses.write', args => {
    const category = text(args.category, 'Category', 50);
    const description = text(args.description, 'Description', 220);
    const amount = moneyCents(args.amount, 'Amount', false);
    const method = text(args.method ?? 'Cash', 'Payment method', 30);
    const date = text(args.date ?? today(), 'Date', 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('Choose a valid expense date.');
    if (args.id) {
      db.prepare('UPDATE expenses SET category=?,description=?,amount_cents=?,method=?,business_date=?,reference=? WHERE id=?').run(category, description, amount, method, date, text(args.reference, 'Reference', 80, true), args.id);
      audit('UPDATE', 'expense', args.id, `Updated ${category}: LKR ${(amount / 100).toFixed(2)}`);
      return args.id;
    }
    const expenseId = id();
    db.prepare('INSERT INTO expenses (id,category,description,amount_cents,method,business_date,reference,created_by,created_at) VALUES (?,?,?,?,?,?,?,?,?)').run(expenseId, category, description, amount, method, date, text(args.reference, 'Reference', 80, true), session.id, now());
    audit('CREATE', 'expense', expenseId, `${category}: LKR ${(amount / 100).toFixed(2)} — ${description}`);
    return expenseId;
  });
  handle('expenses:delete', 'expenses.write', args => {
    const row = db.prepare('SELECT category,amount_cents FROM expenses WHERE id=?').get(args.id);
    if (!row) throw new Error('Expense not found.');
    db.prepare('DELETE FROM expenses WHERE id=?').run(args.id);
    audit('DELETE', 'expense', args.id, `Deleted ${row.category} expense LKR ${(row.amount_cents / 100).toFixed(2)}. Reason: ${text(args.reason, 'Reason', 300)}`);
    return true;
  });

  handle('reports:get', 'reports.read', args => {
    const start = text(args.start, 'Start date', 10);
    const end = text(args.end, 'End date', 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end) || start > end) throw new Error('Choose a valid date range.');
    const sales = db.prepare("SELECT COUNT(*) trips,COALESCE(SUM(total_cents),0) total FROM invoices WHERE business_date BETWEEN ? AND ? AND status!='VOID'").get(start, end);
    const collections = db.prepare("SELECT COALESCE(SUM(p.amount_cents),0) total FROM payments p WHERE p.business_date BETWEEN ? AND ? AND p.status='POSTED'").get(start, end);
    const refunds = db.prepare('SELECT COALESCE(SUM(r.amount_cents),0) total FROM payment_reversals r WHERE r.business_date BETWEEN ? AND ?').get(start, end);
    const expenses = db.prepare('SELECT COALESCE(SUM(amount_cents),0) total FROM expenses WHERE business_date BETWEEN ? AND ?').get(start, end);
    const due = db.prepare("SELECT COALESCE(SUM(i.total_cents-COALESCE(p.paid,0)),0) total FROM invoices i LEFT JOIN (SELECT p.invoice_id,SUM(p.amount_cents-COALESCE(r.amount,0)) paid FROM payments p LEFT JOIN (SELECT payment_id,SUM(amount_cents) amount FROM payment_reversals GROUP BY payment_id) r ON r.payment_id=p.id WHERE p.status='POSTED' GROUP BY p.invoice_id) p ON p.invoice_id=i.id WHERE i.business_date BETWEEN ? AND ? AND i.status!='VOID'").get(start, end);
    const products = db.prepare(`SELECT ii.sku_snapshot sku,ii.name_snapshot name,ii.unit_snapshot unit,SUM(ii.quantity) quantity,SUM(ii.line_total_cents) sales_cents
      FROM invoice_items ii JOIN invoices i ON i.id=ii.invoice_id WHERE i.business_date BETWEEN ? AND ? AND i.status!='VOID' GROUP BY ii.sku_snapshot,ii.name_snapshot,ii.unit_snapshot ORDER BY sales_cents DESC`).all(start, end);
    const daily = db.prepare(`WITH days AS (
        SELECT business_date FROM invoices WHERE business_date BETWEEN ? AND ? AND status!='VOID'
        UNION SELECT business_date FROM payments WHERE business_date BETWEEN ? AND ? AND status='POSTED'
        UNION SELECT business_date FROM payment_reversals WHERE business_date BETWEEN ? AND ?
        UNION SELECT business_date FROM expenses WHERE business_date BETWEEN ? AND ?
      ), sales_by_day AS (
        SELECT business_date,COUNT(*) trips,SUM(total_cents) sales_cents FROM invoices
        WHERE business_date BETWEEN ? AND ? AND status!='VOID' GROUP BY business_date
      ), collections_by_day AS (
        SELECT business_date,SUM(amount_cents) collected_cents FROM payments
        WHERE business_date BETWEEN ? AND ? AND status='POSTED' GROUP BY business_date
      ), refunds_by_day AS (
        SELECT business_date,SUM(amount_cents) refunds_cents FROM payment_reversals
        WHERE business_date BETWEEN ? AND ? GROUP BY business_date
      ), expenses_by_day AS (
        SELECT business_date,SUM(amount_cents) expenses_cents FROM expenses
        WHERE business_date BETWEEN ? AND ? GROUP BY business_date
      )
      SELECT days.business_date,COALESCE(sales_by_day.trips,0) trips,COALESCE(sales_by_day.sales_cents,0) sales_cents,
        COALESCE(collections_by_day.collected_cents,0) collections_cents,COALESCE(refunds_by_day.refunds_cents,0) refunds_cents,
        COALESCE(expenses_by_day.expenses_cents,0) expenses_cents
      FROM days LEFT JOIN sales_by_day USING(business_date) LEFT JOIN collections_by_day USING(business_date)
        LEFT JOIN refunds_by_day USING(business_date) LEFT JOIN expenses_by_day USING(business_date)
      ORDER BY days.business_date`).all(start,end,start,end,start,end,start,end,start,end,start,end,start,end,start,end);
    const stock = db.prepare('SELECT sku,name,unit,on_hand,reorder_level,price_cents FROM products WHERE active=1 ORDER BY name').all();
    const auditRows = db.prepare("SELECT actor_name,action,entity,summary,created_at FROM audit_log WHERE substr(datetime(created_at,'+5 hours 30 minutes'),1,10) BETWEEN ? AND ? ORDER BY created_at DESC LIMIT 100").all(start, end);
    return { start, end, sales, collectionsCents: collections.total, refundsCents: refunds.total, expensesCents: expenses.total, netCashCents: collections.total - refunds.total - expenses.total, dueCents: due.total, products, daily, stock, audit: auditRows };
  });
  handle('reports:export', 'reports.read', async args => {
    const rows = args.rows;
    if (!Array.isArray(rows) || rows.length > 10000) throw new Error('Report is too large to export.');
    const header = Array.isArray(args.header) ? args.header : [];
    const csvCell = value => `"${String(value ?? '').replaceAll('"', '""')}"`;
    const csv = [header, ...rows].map(row => row.map(csvCell).join(',')).join('\r\n');
    const result = await dialog.showSaveDialog(mainWindow, { title: 'Export report', defaultPath: `Nimsara-report-${today()}.csv`, filters: [{ name: 'CSV spreadsheet', extensions: ['csv'] }] });
    if (result.canceled || !result.filePath) return { canceled: true };
    fs.writeFileSync(result.filePath, `\uFEFF${csv}`, 'utf8');
    return { canceled: false, filePath: result.filePath };
  });

  handle('settings:get', 'settings.read', () => settingsObject());
  handle('settings:save', 'settings.write', args => transaction(() => {
    const allowed = ['businessName','address','phone','alternatePhone','ownerName','managerName','invoicePrefix','taxPercent','backupRetention'];
    for (const key of allowed) {
      if (args[key] === undefined || args[key] === null) continue;
      const value = text(args[key], key, key === 'address' ? 250 : 100, ['address','phone','alternatePhone','ownerName','managerName'].includes(key));
      if (key === 'taxPercent') { const tax = Number(value || 0); if (!Number.isFinite(tax) || tax < 0 || tax > 100) throw new Error('Tax must be between 0 and 100%.'); }
      if (key === 'backupRetention') { const retention = Number(value); if (!Number.isInteger(retention) || retention < 3 || retention > 60) throw new Error('Keep between 3 and 60 backup copies.'); }
      if (key === 'invoicePrefix' && !/^[a-z0-9-]{1,10}$/i.test(value)) throw new Error('Receipt prefix must be 1–10 letters, numbers or hyphens.');
      db.prepare('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run(key, String(value));
    }
    audit('UPDATE', 'settings', 'business', 'Updated business settings, tax and backup retention');
    return settingsObject();
  }));
  handle('users:list', 'users.write', () => db.prepare('SELECT id,username,display_name,role,active,created_at FROM users ORDER BY created_at').all());
  handle('users:create', 'users.write', args => {
    const name = text(args.name, 'Name', 100);
    const username = text(args.username, 'Username', 40).toLowerCase();
    const password = text(args.password, 'Temporary password', 200);
    const role = text(args.role, 'Role', 20);
    if (!['developer','manager','cashier','dispatcher'].includes(role)) throw new Error('Choose a staff role.');
    if (!/^[a-z0-9._-]{3,40}$/.test(username)) throw new Error('Username must be 3–40 characters using letters, numbers, dots, underscores or hyphens.');
    if (password.length < 8) throw new Error('Use a temporary password with at least 8 characters.');
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(password, salt, 64).toString('hex');
    const userId = id();
    db.prepare('INSERT INTO users (id,username,display_name,password_hash,password_salt,role,created_at) VALUES (?,?,?,?,?,?,?)').run(userId, username, name, hash, salt, role, now());
    audit('CREATE', 'user', userId, `Added ${ROLE_NAMES[role]} account ${username}`);
    return userId;
  });
  handle('users:toggle', 'users.write', args => {
    if (args.id === session.id) throw new Error('You cannot disable the account you are using.');
    const user = db.prepare('SELECT id,username,role,active FROM users WHERE id=?').get(args.id);
    if (!user) throw new Error('Staff account not found.');
    if (user.role === 'owner') throw new Error('The owner account cannot be disabled here.');
    const active = user.active ? 0 : 1;
    db.prepare('UPDATE users SET active=? WHERE id=?').run(active, user.id);
    audit(active ? 'ENABLE' : 'DISABLE', 'user', user.id, `${active ? 'Enabled' : 'Disabled'} staff account ${user.username}`);
    return true;
  });
  handle('audit:list', 'settings.read', args => db.prepare('SELECT * FROM audit_log ORDER BY created_at DESC LIMIT ?').all(Math.min(Number(args.limit) || 100, 500)));

  handle('backup:status', 'backup.write', () => backupStatus());
  handle('backup:create', 'backup.write', async () => {
    const result = await dialog.showSaveDialog(mainWindow, { title: 'Save encrypted backup', defaultPath: `Nimsara-backup-${today()}.nscbak`, filters: [{ name: 'Encrypted Nimsara backup', extensions: ['nscbak'] }] });
    if (result.canceled || !result.filePath) return { canceled: true };
    writeEncryptedBackup(result.filePath);
    audit('BACKUP', 'database', 'manual', 'Created a manual encrypted database backup');
    return { canceled: false, filePath: result.filePath };
  });
  handle('backup:restore', 'backup.write', async () => {
    const result = await dialog.showOpenDialog(mainWindow, { title: 'Restore Nimsara backup', properties: ['openFile'], filters: [{ name: 'Encrypted Nimsara backup', extensions: ['nscbak'] }] });
    if (result.canceled || !result.filePaths?.[0]) return { canceled: true };
    restoreBackup(result.filePaths[0]);
    return { canceled: false };
  });
  handle('system:open-data-folder', 'backup.write', async () => { await shell.openPath(userData); return true; });
}

function backupKey() {
  if (!safeStorage.isEncryptionAvailable()) throw new Error('Windows credential encryption is unavailable. Backup creation has been disabled.');
  const keyPath = path.join(userData, 'backup-key.dat');
  if (!fs.existsSync(keyPath)) {
    const encrypted = safeStorage.encryptString(crypto.randomBytes(32).toString('base64'));
    fs.writeFileSync(keyPath, encrypted, { mode: 0o600 });
  }
  const key = Buffer.from(safeStorage.decryptString(fs.readFileSync(keyPath)), 'base64');
  if (key.length !== 32) throw new Error('The local backup key could not be read.');
  return key;
}
function encryptedBytes(sqliteBytes) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', backupKey(), iv);
  const ciphertext = Buffer.concat([cipher.update(sqliteBytes), cipher.final()]);
  return Buffer.concat([Buffer.from('NSCB1'), iv, cipher.getAuthTag(), ciphertext]);
}
function decryptBackup(filePath) {
  const bytes = fs.readFileSync(filePath);
  if (bytes.length < 34 || bytes.subarray(0, 5).toString() !== 'NSCB1') throw new Error('That file is not an encrypted Nimsara backup.');
  const iv = bytes.subarray(5, 17);
  const tag = bytes.subarray(17, 33);
  const decipher = crypto.createDecipheriv('aes-256-gcm', backupKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(bytes.subarray(33)), decipher.final()]);
}
function writeEncryptedBackup(filePath) {
  db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
  const bytes = fs.readFileSync(dbPath);
  fs.writeFileSync(filePath, encryptedBytes(bytes), { mode: 0o600 });
}
function setLastBackupDate(date) {
  db.prepare('INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value').run('lastAutoBackupDate', date);
}
function backupStatus() {
  const backupDir = path.join(userData, 'backups');
  const items = fs.existsSync(backupDir) ? fs.readdirSync(backupDir).filter(name => name.endsWith('.nscbak')) : [];
  const last = items.map(name => ({ name, time: fs.statSync(path.join(backupDir, name)).mtime.toISOString() })).sort((a, b) => b.time.localeCompare(a.time))[0];
  return { folder: backupDir, count: items.length, last: last?.time ?? null, encryption: safeStorage.isEncryptionAvailable() ? 'Windows account protected' : 'unavailable' };
}
function runAutoBackup() {
  try {
    const date = today();
    if (settingsObject().lastAutoBackupDate === date) return;
    const backupDir = path.join(userData, 'backups');
    fs.mkdirSync(backupDir, { recursive: true });
    const filePath = path.join(backupDir, `auto-${date}.nscbak`);
    writeEncryptedBackup(filePath);
    setLastBackupDate(date);
    const keep = Math.max(3, Math.min(60, Number(settingsObject().backupRetention) || 14));
    const backups = fs.readdirSync(backupDir).filter(name => name.startsWith('auto-') && name.endsWith('.nscbak')).sort().reverse();
    for (const name of backups.slice(keep)) fs.rmSync(path.join(backupDir, name));
  } catch (error) { console.error('Scheduled backup failed:', error.message); }
}
function restoreBackup(filePath) {
  const temp = `${dbPath}.restore`;
  const previous = `${dbPath}.previous-${Date.now()}`;
  let candidate;
  try {
    fs.writeFileSync(temp, decryptBackup(filePath), { mode: 0o600 });
    candidate = openDatabase(temp);
    const check = candidate.prepare('PRAGMA integrity_check').get();
    const version = candidate.prepare('PRAGMA user_version').get().user_version;
    const names = candidate.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(row => row.name);
    if (check.integrity_check !== 'ok' || version < 1 || !['users','products','invoices'].every(name => names.includes(name))) throw new Error('The backup file is incomplete or damaged.');
    candidate.close(); candidate = null;
    db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
    const backupDir = path.join(userData, 'backups');
    fs.mkdirSync(backupDir, { recursive: true });
    writeEncryptedBackup(path.join(backupDir, `before-restore-${Date.now()}.nscbak`));
    db.close();
    fs.renameSync(dbPath, previous);
    try {
      fs.renameSync(temp, dbPath);
      for (const suffix of ['-wal', '-shm']) fs.rmSync(`${dbPath}${suffix}`, { force: true });
      db = openDatabase(dbPath);
      fs.rmSync(previous, { force: true });
    } catch (error) {
      try { db?.close(); } catch {}
      fs.rmSync(dbPath, { force: true });
      fs.renameSync(previous, dbPath);
      db = openDatabase(dbPath);
      throw error;
    }
    fs.rmSync(temp, { force: true });
    session = null;
    if (mainWindow) mainWindow.webContents.send('auth:restored');
  } catch (error) {
    try { candidate?.close(); } catch {}
    fs.rmSync(temp, { force: true });
    if (!db || !db.isOpen) db = openDatabase(dbPath);
    throw new Error(`Restore failed: ${error.message}`);
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1460, height: 940, minWidth: 1060, minHeight: 720, show: false,
    backgroundColor: '#f3f4f1', title: APP_NAME,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), contextIsolation: true, nodeIntegration: false, sandbox: true }
  });
  mainWindow.loadFile(path.join(__dirname, 'index.html'));
  mainWindow.once('ready-to-show', () => mainWindow.show());
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', event => event.preventDefault());
}

app.whenReady().then(() => {
  app.setName(APP_NAME);
  userData = path.join(app.getPath('appData'), 'NimsaraConstructionDesk');
  fs.mkdirSync(userData, { recursive: true });
  dbPath = path.join(userData, 'nimsara.sqlite');
  db = openDatabase(dbPath);
  initializeDatabase();
  registerIpc();
  createWindow();
  runAutoBackup();
  setInterval(runAutoBackup, 6 * 60 * 60 * 1000);
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('before-quit', () => { try { db?.exec('PRAGMA wal_checkpoint(TRUNCATE)'); db?.close(); } catch {} });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
