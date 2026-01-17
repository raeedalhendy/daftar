import { db, nowISO } from "../../db/database";

/** UUID generator بدون مشاكل crypto */
function makeId() {
  const t = Date.now().toString(16);
  const r = Math.random().toString(16).slice(2);
  return `${t}-${r}-${Math.random().toString(16).slice(2)}`;
}

// =========================
// Customers
// =========================
export function listLedgerCustomers(search = "", { limit = 200 } = {}) {
  const q = String(search || "").trim();
  const where = q ? `AND name LIKE ?` : "";
  const params = q ? [`%${q}%`, limit] : [limit];

  return db.getAllSync(
    `SELECT *
     FROM l_customers
     WHERE deleted_at IS NULL ${where}
     ORDER BY name ASC
     LIMIT ?`,
    params
  );
}

export function getLedgerCustomer(uuid) {
  return db.getFirstSync(
    `SELECT *
     FROM l_customers
     WHERE uuid = ? AND deleted_at IS NULL`,
    [uuid]
  );
}

export function createLedgerCustomer({ name, phone = null, address = null, notes = null } = {}) {
  if (!name?.trim()) throw new Error("name is required");

  const t = nowISO();
  const uuid = makeId();

  db.runSync(
    `INSERT INTO l_customers
     (uuid, name, phone, address, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [uuid, name.trim(), phone?.trim() || null, address?.trim() || null, notes?.trim() || null, t, t]
  );

  return uuid;
}

export function updateLedgerCustomer(uuid, { name, phone, address, notes } = {}) {
  const t = nowISO();
  const cur = getLedgerCustomer(uuid);
  if (!cur) return;

  db.runSync(
    `UPDATE l_customers
     SET name = ?,
         phone = ?,
         address = ?,
         notes = ?,
         updated_at = ?
     WHERE uuid = ? AND deleted_at IS NULL`,
    [
      (name ?? cur.name)?.trim() || cur.name,
      phone?.trim() || null,
      address?.trim() || null,
      notes?.trim() || null,
      t,
      uuid,
    ]
  );
}

export function softDeleteLedgerCustomer(uuid) {
  const t = nowISO();

  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE l_customers
       SET deleted_at = ?, updated_at = ?
       WHERE uuid = ? AND deleted_at IS NULL`,
      [t, t, uuid]
    );

    db.runSync(
      `UPDATE l_entries
       SET deleted_at = ?, updated_at = ?
       WHERE customer_uuid = ? AND deleted_at IS NULL`,
      [t, t, uuid]
    );
  });
}

// =========================
// Entries
// =========================
export function listLedgerEntries(customer_uuid, { limit = 300 } = {}) {
  return db.getAllSync(
    `SELECT *
     FROM l_entries
     WHERE deleted_at IS NULL
       AND customer_uuid = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [customer_uuid, limit]
  );
}

export function createLedgerEntry({
  customer_uuid,
  type = "DEBT",
  amount = 0,
  notes = null,
} = {}) {
  if (!customer_uuid) throw new Error("customer_uuid is required");

  const t = nowISO();
  const uuid = makeId();

  const a = Number(amount);
  const safeAmount = Number.isFinite(a) && a > 0 ? a : 0;

  if (safeAmount <= 0) throw new Error("amount must be > 0");
  const safeType = type === "PAYMENT" ? "PAYMENT" : "DEBT";

  db.runSync(
    `INSERT INTO l_entries
     (uuid, customer_uuid, type, amount, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [uuid, customer_uuid, safeType, safeAmount, notes?.trim() || null, t, t]
  );

  return uuid;
}

export function softDeleteLedgerEntry(entry_uuid) {
  const t = nowISO();

  db.runSync(
    `UPDATE l_entries
     SET deleted_at = ?, updated_at = ?
     WHERE uuid = ? AND deleted_at IS NULL`,
    [t, t, entry_uuid]
  );
}

export function getLedgerBalance(customer_uuid) {
  const row = db.getFirstSync(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'DEBT' THEN amount ELSE 0 END), 0) AS debts,
       COALESCE(SUM(CASE WHEN type = 'PAYMENT' THEN amount ELSE 0 END), 0) AS payments
     FROM l_entries
     WHERE deleted_at IS NULL
       AND customer_uuid = ?`,
    [customer_uuid]
  );

  const debts = Number(row?.debts ?? 0);
  const payments = Number(row?.payments ?? 0);
  return {
    debts,
    payments,
    balance: debts - payments, // إذا موجب => عليه دين
  };
}
// =========================
// Ledger Dashboard / Reports
// =========================

function startOfTodayISO() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.toISOString();
}

function endOfTodayISO() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d.toISOString();
}

export function getLedgerTodayTotals() {
  const s = startOfTodayISO();
  const e = endOfTodayISO();

  const row = db.getFirstSync(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'DEBT' THEN amount ELSE 0 END), 0) AS debts_today,
       COALESCE(SUM(CASE WHEN type = 'PAYMENT' THEN amount ELSE 0 END), 0) AS payments_today
     FROM l_entries
     WHERE deleted_at IS NULL
       AND created_at >= ? AND created_at <= ?`,
    [s, e]
  );

  return {
    debts_today: Number(row?.debts_today ?? 0),
    payments_today: Number(row?.payments_today ?? 0),
  };
}

export function listLedgerTodayEntries(type = "DEBT", { limit = 200 } = {}) {
  const s = startOfTodayISO();
  const e = endOfTodayISO();
  const t = type === "PAYMENT" ? "PAYMENT" : "DEBT";

  return db.getAllSync(
    `SELECT
       e.*,
       c.name AS customer_name,
       c.phone AS customer_phone
     FROM l_entries e
     LEFT JOIN l_customers c
       ON c.uuid = e.customer_uuid AND c.deleted_at IS NULL
     WHERE e.deleted_at IS NULL
       AND e.type = ?
       AND e.created_at >= ? AND e.created_at <= ?
     ORDER BY e.created_at DESC
     LIMIT ?`,
    [t, s, e, limit]
  );
}

/**
 * أكبر 10 ديون: أعلى أرصدة (balance) على الزبائن
 * balance = مجموع الديون - مجموع الدفعات
 */
export function listLedgerTopDebtors({ limit = 10 } = {}) {
  return db.getAllSync(
    `SELECT
       c.uuid,
       c.name,
       c.phone,
       COALESCE(SUM(CASE WHEN e.type='DEBT' THEN e.amount ELSE 0 END), 0) AS debts,
       COALESCE(SUM(CASE WHEN e.type='PAYMENT' THEN e.amount ELSE 0 END), 0) AS payments,
       COALESCE(SUM(CASE WHEN e.type='DEBT' THEN e.amount ELSE 0 END), 0)
       - COALESCE(SUM(CASE WHEN e.type='PAYMENT' THEN e.amount ELSE 0 END), 0) AS balance
     FROM l_customers c
     LEFT JOIN l_entries e
       ON e.customer_uuid = c.uuid AND e.deleted_at IS NULL
     WHERE c.deleted_at IS NULL
     GROUP BY c.uuid
     HAVING balance > 0
     ORDER BY balance DESC
     LIMIT ?`,
    [limit]
  );
}

function toISOStartOfDay(d) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x.toISOString();
}
function toISOEndOfDay(d) {
  const x = new Date(d);
  x.setHours(23, 59, 59, 999);
  return x.toISOString();
}

export function listLedgerHighDebtCustomers({ threshold = 100000, limit = 200 } = {}) {
  const th = Number(threshold ?? 0);

  return db.getAllSync(
    `SELECT
       c.uuid,
       c.name,
       c.phone,
       COALESCE(SUM(CASE WHEN e.type='DEBT' THEN e.amount ELSE 0 END), 0) AS debts,
       COALESCE(SUM(CASE WHEN e.type='PAYMENT' THEN e.amount ELSE 0 END), 0) AS payments,
       COALESCE(SUM(CASE WHEN e.type='DEBT' THEN e.amount ELSE 0 END), 0)
       - COALESCE(SUM(CASE WHEN e.type='PAYMENT' THEN e.amount ELSE 0 END), 0) AS balance
     FROM l_customers c
     LEFT JOIN l_entries e
       ON e.customer_uuid = c.uuid AND e.deleted_at IS NULL
     WHERE c.deleted_at IS NULL
     GROUP BY c.uuid
     HAVING balance >= ?
     ORDER BY balance DESC
     LIMIT ?`,
    [th, limit]
  );
}

/**
 * زبائن متأخرين بالدفع:
 * - عليهم رصيد > 0
 * - آخر دفعة أقدم من N يوم أو ما في دفعات أبداً
 */
export function listLedgerOverdueCustomers({ days = 30, limit = 200 } = {}) {
  const d = Number(days ?? 30);
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - (Number.isFinite(d) ? d : 30));
  const cutoffISO = cutoff.toISOString();

  return db.getAllSync(
    `SELECT
       c.uuid,
       c.name,
       c.phone,
       COALESCE(SUM(CASE WHEN e.type='DEBT' THEN e.amount ELSE 0 END), 0) AS debts,
       COALESCE(SUM(CASE WHEN e.type='PAYMENT' THEN e.amount ELSE 0 END), 0) AS payments,
       COALESCE(SUM(CASE WHEN e.type='DEBT' THEN e.amount ELSE 0 END), 0)
       - COALESCE(SUM(CASE WHEN e.type='PAYMENT' THEN e.amount ELSE 0 END), 0) AS balance,
       MAX(CASE WHEN e.type='PAYMENT' THEN e.created_at ELSE NULL END) AS last_payment_at
     FROM l_customers c
     LEFT JOIN l_entries e
       ON e.customer_uuid = c.uuid AND e.deleted_at IS NULL
     WHERE c.deleted_at IS NULL
     GROUP BY c.uuid
     HAVING balance > 0
       AND (last_payment_at IS NULL OR last_payment_at < ?)
     ORDER BY balance DESC
     LIMIT ?`,
    [cutoffISO, limit]
  );
}

export function getLedgerRangeTotals({ startDate, endDate } = {}) {
  if (!startDate || !endDate) {
    return { debts: 0, payments: 0, net: 0 };
  }

  const s = toISOStartOfDay(startDate);
  const e = toISOEndOfDay(endDate);

  const row = db.getFirstSync(
    `SELECT
       COALESCE(SUM(CASE WHEN type = 'DEBT' THEN amount ELSE 0 END), 0) AS debts,
       COALESCE(SUM(CASE WHEN type = 'PAYMENT' THEN amount ELSE 0 END), 0) AS payments
     FROM l_entries
     WHERE deleted_at IS NULL
       AND created_at >= ? AND created_at <= ?`,
    [s, e]
  );

  const debts = Number(row?.debts ?? 0);
  const payments = Number(row?.payments ?? 0);
  return { debts, payments, net: debts - payments };
}

/**
 * ملخص شهر (YYYY, MM)
 */
export function getLedgerMonthlyTotals({ year, month } = {}) {
  const y = Number(year);
  const m = Number(month); // 1..12

  if (!Number.isFinite(y) || !Number.isFinite(m) || m < 1 || m > 12) {
    return { debts: 0, payments: 0, net: 0 };
  }

  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0); // آخر يوم بالشهر

  return getLedgerRangeTotals({ startDate: start, endDate: end });
}

// Dashboard helper: customers with balances
export function listLedgerCustomersWithBalance(search = "", { limit = 200 } = {}) {
  const q = String(search || "").trim();
  const where = q ? `AND c.name LIKE ?` : "";
  const params = q ? [`%${q}%`, limit] : [limit];

  return db.getAllSync(
    `SELECT
       c.*,
       COALESCE(SUM(CASE WHEN e.type = 'DEBT' THEN e.amount ELSE 0 END), 0) AS debts,
       COALESCE(SUM(CASE WHEN e.type = 'PAYMENT' THEN e.amount ELSE 0 END), 0) AS payments,
       COALESCE(SUM(CASE WHEN e.type = 'DEBT' THEN e.amount ELSE 0 END), 0)
       - COALESCE(SUM(CASE WHEN e.type = 'PAYMENT' THEN e.amount ELSE 0 END), 0) AS balance
     FROM l_customers c
     LEFT JOIN l_entries e
       ON e.customer_uuid = c.uuid AND e.deleted_at IS NULL
     WHERE c.deleted_at IS NULL ${where}
     GROUP BY c.uuid
     ORDER BY balance DESC, c.name ASC
     LIMIT ?`,
    params
  );
  
}
