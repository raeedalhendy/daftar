import * as SQLite from "expo-sqlite";
import { SCHEMA_VERSION } from "./schema";

export const db = SQLite.openDatabaseSync("app.db");

function runManySync(statements) {
  db.withTransactionSync(() => {
    for (const s of statements) {
      const sql = s.trim();
      if (!sql) continue;

      try {
        db.runSync(sql);
      } catch (e) {
        // تجاهل أخطاء ALTER (مثل: duplicate column name)
        // وخلي التطبيق يكمل
      }
    }
  });
}


export function initDb() {
  runManySync([
    "PRAGMA foreign_keys = ON;",

    `CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );`,

    `CREATE TABLE IF NOT EXISTS license (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      is_activated INTEGER NOT NULL DEFAULT 0,
      plan TEXT NOT NULL DEFAULT 'BASIC',
      license_key TEXT,
      device_id TEXT,
      activated_at TEXT
    );`,

    `INSERT OR IGNORE INTO license (id, is_activated, plan)
     VALUES (1, 0, 'BASIC');`,

    `CREATE TABLE IF NOT EXISTS customers (
      uuid TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      phone TEXT,
      address TEXT,
      notes TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      deleted_at TEXT
    );`,
    `CREATE TABLE IF NOT EXISTS items (
  uuid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  price REAL,
  cost REAL,
  barcode TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,
// 1) Customers: add type
`ALTER TABLE customers ADD COLUMN type TEXT NOT NULL DEFAULT 'RETAIL';`,

// 2) Items: replace old price -> add retail/wholesale (إذا price موجود نخليه مؤقتاً)
`ALTER TABLE items ADD COLUMN price_retail REAL;`,
`ALTER TABLE items ADD COLUMN price_wholesale REAL;`,

`CREATE TABLE IF NOT EXISTS invoices (
  uuid TEXT PRIMARY KEY NOT NULL,
  customer_uuid TEXT,
  customer_name TEXT,
  customer_type TEXT NOT NULL DEFAULT 'RETAIL',
  total REAL NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_invoices_created_at ON invoices(created_at);`,

`CREATE TABLE IF NOT EXISTS invoice_items (
  uuid TEXT PRIMARY KEY NOT NULL,
  invoice_uuid TEXT NOT NULL,
  item_uuid TEXT NOT NULL,
  item_name TEXT NOT NULL,
  qty REAL NOT NULL DEFAULT 1,
  unit_price REAL NOT NULL DEFAULT 0,
  line_total REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice ON invoice_items(invoice_uuid);`,
    `CREATE INDEX IF NOT EXISTS idx_items_name ON items(name);`,

    `CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);`,

    // --- invoices: add paid tracking
`ALTER TABLE invoices ADD COLUMN paid_amount REAL NOT NULL DEFAULT 0;`,
`ALTER TABLE invoices ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'UNPAID';`,

// --- payments table
`CREATE TABLE IF NOT EXISTS payments (
  uuid TEXT PRIMARY KEY NOT NULL,
  customer_uuid TEXT NOT NULL,
  invoice_uuid TEXT,
  amount REAL NOT NULL DEFAULT 0,
  method TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_uuid);`,
`CREATE INDEX IF NOT EXISTS idx_payments_invoice ON payments(invoice_uuid);`,
`CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);`,
`ALTER TABLE items ADD COLUMN qty REAL NOT NULL DEFAULT 0;`,

// =========================
// LEDGER MODE TABLES (l_)
// =========================

`CREATE TABLE IF NOT EXISTS l_customers (
  uuid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_l_customers_name ON l_customers(name);`,

/**
 * l_entries: عمليات دفتر الديون
 * type:
 *  - DEBT    (دين)
 *  - PAYMENT (دفعة)
 */
`CREATE TABLE IF NOT EXISTS l_entries (
  uuid TEXT PRIMARY KEY NOT NULL,
  customer_uuid TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('DEBT', 'PAYMENT')),
  amount REAL NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_l_entries_customer ON l_entries(customer_uuid);`,
`CREATE INDEX IF NOT EXISTS idx_l_entries_created_at ON l_entries(created_at);`,


// =========================
// Accounting (a_*)
// =========================
`CREATE TABLE IF NOT EXISTS a_journal (
  uuid TEXT PRIMARY KEY NOT NULL,
  title TEXT,
  notes TEXT,
  total_debit REAL NOT NULL DEFAULT 0,
  total_credit REAL NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_a_journal_created_at ON a_journal(created_at);`,

`CREATE TABLE IF NOT EXISTS a_journal_lines (
  uuid TEXT PRIMARY KEY NOT NULL,
  journal_uuid TEXT NOT NULL,
  side TEXT NOT NULL, -- 'DEBIT' | 'CREDIT'
  account TEXT NOT NULL, -- اسم الحساب (مثلاً: صندوق/مبيعات/مصاريف...)
  amount REAL NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_a_journal_lines_journal ON a_journal_lines(journal_uuid);`,
`CREATE INDEX IF NOT EXISTS idx_a_journal_lines_account ON a_journal_lines(account);`,

`CREATE TABLE IF NOT EXISTS a_expenses (
  uuid TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  category TEXT, -- PRO
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_a_expenses_created_at ON a_expenses(created_at);`,
`CREATE INDEX IF NOT EXISTS idx_a_expenses_category ON a_expenses(category);`,

// =========================
// Accounting Other Income
// =========================
`CREATE TABLE IF NOT EXISTS a_other_income (
  uuid TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  category TEXT, -- PRO
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_a_other_income_created_at ON a_other_income(created_at);`,
`CREATE INDEX IF NOT EXISTS idx_a_other_income_category ON a_other_income(category);`,
// =========================
// Accounting Debts (AR/AP)
// =========================
`CREATE TABLE IF NOT EXISTS a_parties (
  uuid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_a_parties_name ON a_parties(name);`,

`CREATE TABLE IF NOT EXISTS a_party_txns (
  uuid TEXT PRIMARY KEY NOT NULL,
  party_uuid TEXT NOT NULL,
  type TEXT NOT NULL, -- 'DEBT' or 'PAYMENT'
  amount REAL NOT NULL DEFAULT 0,
  due_date TEXT,      -- PRO (only for DEBT)
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_a_party_txns_party ON a_party_txns(party_uuid);`,
`CREATE INDEX IF NOT EXISTS idx_a_party_txns_created_at ON a_party_txns(created_at);`,
`CREATE INDEX IF NOT EXISTS idx_a_party_txns_due_date ON a_party_txns(due_date);`,

// =========================
// Accounting: Debts (Parties + Transactions)
// =========================
`CREATE TABLE IF NOT EXISTS a_parties (
  uuid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_a_parties_name ON a_parties(name);`,

`CREATE TABLE IF NOT EXISTS a_party_txns (
  uuid TEXT PRIMARY KEY NOT NULL,
  party_uuid TEXT NOT NULL,
  type TEXT NOT NULL, -- 'DEBT' | 'PAYMENT'
  amount REAL NOT NULL DEFAULT 0,
  due_date TEXT,      -- PRO: only for DEBT
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_a_party_txns_party ON a_party_txns(party_uuid);`,
`CREATE INDEX IF NOT EXISTS idx_a_party_txns_created_at ON a_party_txns(created_at);`,
`CREATE INDEX IF NOT EXISTS idx_a_party_txns_due_date ON a_party_txns(due_date);`,

// =========================
// PROJECTS MODE (p_*)
// =========================

`CREATE TABLE IF NOT EXISTS p_projects (
  uuid TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,            -- اسم المشروع/الشقة
  client_name TEXT,               -- اسم الزبون/المالك (اختياري)
  location TEXT,                  -- عنوان/موقع (اختياري)
  status TEXT NOT NULL DEFAULT 'ACTIVE', -- ACTIVE | DONE | PAUSED
  budget REAL,                    -- ميزانية تقديرية (اختياري)
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);`,

`CREATE INDEX IF NOT EXISTS idx_p_projects_title ON p_projects(title);`,
`CREATE INDEX IF NOT EXISTS idx_p_projects_created_at ON p_projects(created_at);`,

`CREATE TABLE IF NOT EXISTS p_expenses (
  uuid TEXT PRIMARY KEY NOT NULL,
  project_uuid TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  category TEXT,           -- مواد/أجور/نقل... (اختياري)
  vendor_name TEXT,        -- اسم المورد/العامل (اختياري)
  notes TEXT,
  receipt_uri TEXT,        -- PRO: صورة فاتورة (اختياري)
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (project_uuid) REFERENCES p_projects(uuid) ON DELETE CASCADE
);`,

`CREATE INDEX IF NOT EXISTS idx_p_expenses_project ON p_expenses(project_uuid);`,
`CREATE INDEX IF NOT EXISTS idx_p_expenses_created_at ON p_expenses(created_at);`,
`CREATE INDEX IF NOT EXISTS idx_p_expenses_category ON p_expenses(category);`,

`CREATE TABLE IF NOT EXISTS p_payments (
  uuid TEXT PRIMARY KEY NOT NULL,
  project_uuid TEXT NOT NULL,
  amount REAL NOT NULL DEFAULT 0,
  method TEXT,             -- كاش/تحويل... (اختياري)
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  FOREIGN KEY (project_uuid) REFERENCES p_projects(uuid) ON DELETE CASCADE
);`,

`CREATE INDEX IF NOT EXISTS idx_p_payments_project ON p_payments(project_uuid);`,
`CREATE INDEX IF NOT EXISTS idx_p_payments_created_at ON p_payments(created_at);`,

  ]);

  db.runSync(
    `INSERT OR REPLACE INTO meta (key, value) VALUES ('schema_version', ?)`,
    [String(SCHEMA_VERSION)]
  );
}

export function nowISO() {
  return new Date().toISOString();
}
