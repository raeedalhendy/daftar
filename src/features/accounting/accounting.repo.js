import { db, nowISO } from "../../db/database";
import * as Crypto from "expo-crypto";

function safeNum(n) {
  const x = Number(n ?? 0);
  return Number.isFinite(x) ? x : 0;
}

export function listJournals({ limit = 200 } = {}) {
  return db.getAllSync(
    `SELECT *
     FROM a_journal
     WHERE deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT ?`,
    [limit]
  );
}

export function listJournalLines(journal_uuid) {
  return db.getAllSync(
    `SELECT *
     FROM a_journal_lines
     WHERE deleted_at IS NULL AND journal_uuid = ?
     ORDER BY created_at ASC`,
    [journal_uuid]
  );
}

export function createJournal({ title = "", notes = "", lines = [] } = {}) {
  const t = nowISO();
  const uuid = Crypto.randomUUID();

  const normalized = Array.isArray(lines) ? lines : [];

  let totalDebit = 0;
  let totalCredit = 0;

  for (const l of normalized) {
    const side = String(l.side || "").toUpperCase();
    const amount = safeNum(l.amount);
    if (side === "DEBIT") totalDebit += amount;
    if (side === "CREDIT") totalCredit += amount;
  }

  db.withTransactionSync(() => {
    db.runSync(
      `INSERT INTO a_journal
       (uuid, title, notes, total_debit, total_credit, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [uuid, title?.trim() || null, notes?.trim() || null, totalDebit, totalCredit, t, t]
    );

    for (const l of normalized) {
      const luuid = Crypto.randomUUID();
      const side = String(l.side || "").toUpperCase() === "CREDIT" ? "CREDIT" : "DEBIT";
      const account = String(l.account || "").trim() || "عام";
      const amount = safeNum(l.amount);
      const lnotes = String(l.notes || "").trim() || null;

      if (amount <= 0) continue;

      db.runSync(
        `INSERT INTO a_journal_lines
         (uuid, journal_uuid, side, account, amount, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [luuid, uuid, side, account, amount, lnotes, t, t]
      );
    }
  });

  return uuid;
}

export function softDeleteJournal(uuid) {
  const t = nowISO();

  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE a_journal
       SET deleted_at = ?, updated_at = ?
       WHERE uuid = ? AND deleted_at IS NULL`,
      [t, t, uuid]
    );

    db.runSync(
      `UPDATE a_journal_lines
       SET deleted_at = ?, updated_at = ?
       WHERE journal_uuid = ? AND deleted_at IS NULL`,
      [t, t, uuid]
    );
  });
}

export function getAccountingSummary() {
  // ✅ ملخص سريع: مجموع المدين/الدائن + الفرق
  const row = db.getFirstSync(
    `SELECT
       COALESCE(SUM(total_debit), 0) AS debit,
       COALESCE(SUM(total_credit), 0) AS credit
     FROM a_journal
     WHERE deleted_at IS NULL`
  );

  const debit = safeNum(row?.debit);
  const credit = safeNum(row?.credit);
  return { debit, credit, diff: debit - credit };
}
function isoDateOnly(d) {
  // yyyy-mm-dd
  const x = new Date(d);
  const yyyy = x.getFullYear();
  const mm = String(x.getMonth() + 1).padStart(2, "0");
  const dd = String(x.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getAccountingSummaryRange({ fromISO, toISO } = {}) {
  // fromISO/toISO: ISO string
  // filter based on journal.created_at
  const where = [];
  const params = [];

  where.push("deleted_at IS NULL");

  if (fromISO) {
    where.push("created_at >= ?");
    params.push(fromISO);
  }
  if (toISO) {
    where.push("created_at <= ?");
    params.push(toISO);
  }

  const row = db.getFirstSync(
    `SELECT
       COALESCE(SUM(total_debit), 0) AS debit,
       COALESCE(SUM(total_credit), 0) AS credit,
       COUNT(*) AS count
     FROM a_journal
     WHERE ${where.join(" AND ")}`,
    params
  );

  const debit = safeNum(row?.debit);
  const credit = safeNum(row?.credit);
  const count = Number(row?.count ?? 0) || 0;

  return { debit, credit, diff: debit - credit, count };
}

export function topAccountsRange({ fromISO, toISO, limit = 5 } = {}) {
  // Based on journal_lines, but join with journal for date filter
  const where = [];
  const params = [];

  where.push("l.deleted_at IS NULL");
  where.push("j.deleted_at IS NULL");

  if (fromISO) {
    where.push("j.created_at >= ?");
    params.push(fromISO);
  }
  if (toISO) {
    where.push("j.created_at <= ?");
    params.push(toISO);
  }

  params.push(limit);

  return db.getAllSync(
    `SELECT
       l.account AS account,
       COALESCE(SUM(CASE WHEN l.side='DEBIT' THEN l.amount ELSE 0 END), 0) AS debit,
       COALESCE(SUM(CASE WHEN l.side='CREDIT' THEN l.amount ELSE 0 END), 0) AS credit,
       COALESCE(SUM(l.amount), 0) AS total
     FROM a_journal_lines l
     JOIN a_journal j ON j.uuid = l.journal_uuid
     WHERE ${where.join(" AND ")}
     GROUP BY l.account
     ORDER BY total DESC
     LIMIT ?`,
    params
  );
}

// helpers for date ranges
export function getRangePreset(presetKey) {
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const startOfPrevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const endOfPrevMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  if (presetKey === "TODAY") {
    return { fromISO: startOfToday.toISOString(), toISO: endOfToday.toISOString(), label: "اليوم" };
  }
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
  if (presetKey === "THIS_MONTH") {
    return { fromISO: startOfMonth.toISOString(), toISO: endOfMonth.toISOString(), label: "هذا الشهر" };
  }
  if (presetKey === "PREV_MONTH") {
    return { fromISO: startOfPrevMonth.toISOString(), toISO: endOfPrevMonth.toISOString(), label: "الشهر الماضي" };
  }

  // fallback
  return { fromISO: null, toISO: null, label: "كل الوقت" };
}
