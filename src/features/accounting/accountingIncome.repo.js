import { db, nowISO } from "../../db/database";
import * as Crypto from "expo-crypto";

function safeNum(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x : 0;
}

export function createOtherIncome({
  title,
  amount,
  category = null, // PRO
  notes = null,
  created_at = null,
} = {}) {
  const t = nowISO();
  const uuid = Crypto.randomUUID();

  const a = safeNum(amount);
  const safeAmount = a > 0 ? a : 0;

  const when = created_at || t;

  db.runSync(
    `INSERT INTO a_other_income
     (uuid, title, amount, category, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [uuid, String(title || "").trim(), safeAmount, category ?? null, notes ?? null, when, t]
  );

  return uuid;
}

export function softDeleteOtherIncome(uuid) {
  const t = nowISO();
  db.runSync(
    `UPDATE a_other_income
     SET deleted_at = ?, updated_at = ?
     WHERE uuid = ? AND deleted_at IS NULL`,
    [t, t, uuid]
  );
}

export function listOtherIncome({ limit = 200, q = "", fromISO = null, toISO = null } = {}) {
  const where = ["deleted_at IS NULL"];
  const params = [];

  if (fromISO) {
    where.push("created_at >= ?");
    params.push(fromISO);
  }
  if (toISO) {
    where.push("created_at <= ?");
    params.push(toISO);
  }

  const qq = String(q || "").trim();
  if (qq) {
    where.push("(title LIKE ? OR notes LIKE ? OR category LIKE ?)");
    params.push(`%${qq}%`, `%${qq}%`, `%${qq}%`);
  }

  params.push(limit);

  return db.getAllSync(
    `SELECT *
     FROM a_other_income
     WHERE ${where.join(" AND ")}
     ORDER BY created_at DESC
     LIMIT ?`,
    params
  );
}

export function sumOtherIncome({ fromISO = null, toISO = null } = {}) {
  const where = ["deleted_at IS NULL"];
  const params = [];

  if (fromISO) {
    where.push("created_at >= ?");
    params.push(fromISO);
  }
  if (toISO) {
    where.push("created_at <= ?");
    params.push(toISO);
  }

  const row = db.getFirstSync(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM a_other_income
     WHERE ${where.join(" AND ")}`,
    params
  );

  return safeNum(row?.total);
}

export function topOtherIncomeCategories({ fromISO = null, toISO = null, limit = 8 } = {}) {
  const where = ["deleted_at IS NULL", "category IS NOT NULL", "TRIM(category) <> ''"];
  const params = [];

  if (fromISO) {
    where.push("created_at >= ?");
    params.push(fromISO);
  }
  if (toISO) {
    where.push("created_at <= ?");
    params.push(toISO);
  }

  params.push(limit);

  return db.getAllSync(
    `SELECT category, COALESCE(SUM(amount), 0) AS total
     FROM a_other_income
     WHERE ${where.join(" AND ")}
     GROUP BY category
     ORDER BY total DESC
     LIMIT ?`,
    params
  );
}

export function getRangePreset(presetKey) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  if (presetKey === "TODAY") return { fromISO: startOfToday.toISOString(), toISO: endOfToday.toISOString(), label: "اليوم" };
  if (presetKey === "LAST_7") {
    const from = new Date(startOfToday);
    from.setDate(from.getDate() - 6);
    return { fromISO: from.toISOString(), toISO: endOfToday.toISOString(), label: "آخر 7 أيام" };
  }
  if (presetKey === "LAST_30") {
    const from = new Date(startOfToday);
    from.setDate(from.getDate() - 29);
    return { fromISO: from.toISOString(), toISO: endOfToday.toISOString(), label: "آخر 30 يوم" };
  }
  if (presetKey === "THIS_MONTH") return { fromISO: startOfMonth.toISOString(), toISO: endOfMonth.toISOString(), label: "هذا الشهر" };
  if (presetKey === "PREV_MONTH") return { fromISO: startOfPrevMonth.toISOString(), toISO: endOfPrevMonth.toISOString(), label: "الشهر الماضي" };

  return { fromISO: null, toISO: null, label: "كل الوقت" };
}
