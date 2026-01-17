import { db, nowISO } from "../../db/database";
import * as Crypto from "expo-crypto";

function safeNum(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x : 0;
}

export function createParty({ name, phone = null, notes = null } = {}) {
  const t = nowISO();
  const uuid = Crypto.randomUUID();

  const nm = String(name || "").trim();
  if (!nm) throw new Error("name is required");

  db.runSync(
    `INSERT INTO a_parties
     (uuid, name, phone, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [uuid, nm, phone ?? null, notes ?? null, t, t]
  );

  return uuid;
}

export function softDeleteParty(uuid) {
  const t = nowISO();
  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE a_parties SET deleted_at = ?, updated_at = ?
       WHERE uuid = ? AND deleted_at IS NULL`,
      [t, t, uuid]
    );

    db.runSync(
      `UPDATE a_party_txns SET deleted_at = ?, updated_at = ?
       WHERE party_uuid = ? AND deleted_at IS NULL`,
      [t, t, uuid]
    );
  });
}

export function listParties({ q = "" } = {}) {
  const qq = String(q || "").trim();
  const where = ["deleted_at IS NULL"];
  const params = [];

  if (qq) {
    where.push("(name LIKE ? OR phone LIKE ? OR notes LIKE ?)");
    params.push(`%${qq}%`, `%${qq}%`, `%${qq}%`);
  }

  return db.getAllSync(
    `SELECT *
     FROM a_parties
     WHERE ${where.join(" AND ")}
     ORDER BY name`,
    params
  );
}

export function getParty(uuid) {
  return db.getFirstSync(
    `SELECT * FROM a_parties WHERE uuid = ? AND deleted_at IS NULL`,
    [uuid]
  );
}

/**
 * الرصيد = مجموع الديون - مجموع الدفعات
 */
export function getPartyBalance(party_uuid) {
  const row = db.getFirstSync(
    `SELECT
       COALESCE(SUM(CASE WHEN type='DEBT' THEN amount ELSE 0 END), 0) AS debts,
       COALESCE(SUM(CASE WHEN type='PAYMENT' THEN amount ELSE 0 END), 0) AS payments
     FROM a_party_txns
     WHERE party_uuid = ? AND deleted_at IS NULL`,
    [party_uuid]
  );

  const debts = safeNum(row?.debts);
  const payments = safeNum(row?.payments);
  return { debts, payments, balance: debts - payments };
}

export function listPartyTxns(party_uuid, { limit = 300 } = {}) {
  return db.getAllSync(
    `SELECT *
     FROM a_party_txns
     WHERE party_uuid = ? AND deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT ?`,
    [party_uuid, limit]
  );
}

export function createPartyTxn({
  party_uuid,
  type, // 'DEBT' | 'PAYMENT'
  amount = 0,
  due_date = null, // PRO (for DEBT)
  notes = null,
  created_at = null,
} = {}) {
  if (!party_uuid) throw new Error("party_uuid is required");

  const t = nowISO();
  const uuid = Crypto.randomUUID();
  const tp = String(type || "").toUpperCase();

  const a = safeNum(amount);
  const safeAmount = a > 0 ? a : 0;
  if (!safeAmount) throw new Error("amount must be > 0");

  if (tp !== "DEBT" && tp !== "PAYMENT") throw new Error("invalid type");

  const when = created_at || t;

  db.runSync(
    `INSERT INTO a_party_txns
     (uuid, party_uuid, type, amount, due_date, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [uuid, party_uuid, tp, safeAmount, due_date ?? null, notes ?? null, when, t]
  );

  return uuid;
}

export function softDeletePartyTxn(txn_uuid) {
  const t = nowISO();
  db.runSync(
    `UPDATE a_party_txns
     SET deleted_at = ?, updated_at = ?
     WHERE uuid = ? AND deleted_at IS NULL`,
    [t, t, txn_uuid]
  );
}

/**
 * Pro helpers: متأخر / قريب الاستحقاق
 */
export function countOverdueDebts(party_uuid) {
  const now = nowISO();
  const row = db.getFirstSync(
    `SELECT COUNT(*) AS c
     FROM a_party_txns
     WHERE party_uuid = ?
       AND deleted_at IS NULL
       AND type='DEBT'
       AND due_date IS NOT NULL
       AND due_date < ?`,
    [party_uuid, now]
  );
  return Number(row?.c ?? 0);
}
