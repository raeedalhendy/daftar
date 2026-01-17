import { db } from "../../db/database";
import { nowISO } from "../../db/database";

function makeUuid() {
  // UUID بسيط كفاية للأوفلاين (بدون مكتبات)
  return (
    "u_" +
    Date.now().toString(16) +
    "_" +
    Math.random().toString(16).slice(2) +
    "_" +
    Math.random().toString(16).slice(2)
  );
}

// =========================
// Projects
// =========================

export function p_listProjects() {
  return db.getAllSync(
    `SELECT * FROM p_projects
     WHERE deleted_at IS NULL
     ORDER BY created_at DESC`
  );
}

export function p_getProject(uuid) {
  return db.getFirstSync(
    `SELECT * FROM p_projects WHERE uuid=? AND deleted_at IS NULL LIMIT 1`,
    [uuid]
  );
}

export function p_createProject({
  title,
  client_name = null,
  location = null,
  status = "ACTIVE",
  budget = null,
  notes = null,
}) {
  const uuid = makeUuid();
  const t = nowISO();
  db.runSync(
    `INSERT INTO p_projects
      (uuid, title, client_name, location, status, budget, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [uuid, title, client_name, location, status, budget, notes, t, t]
  );
  return uuid;
}

export function p_updateProject(uuid, patch = {}) {
  const current = p_getProject(uuid);
  if (!current) return false;

  const next = {
    title: patch.title ?? current.title,
    client_name: patch.client_name ?? current.client_name,
    location: patch.location ?? current.location,
    status: patch.status ?? current.status,
    budget: patch.budget ?? current.budget,
    notes: patch.notes ?? current.notes,
  };

  db.runSync(
    `UPDATE p_projects
     SET title=?, client_name=?, location=?, status=?, budget=?, notes=?, updated_at=?
     WHERE uuid=?`,
    [next.title, next.client_name, next.location, next.status, next.budget, next.notes, nowISO(), uuid]
  );

  return true;
}

export function p_deleteProject(uuid) {
  // soft delete
  db.runSync(`UPDATE p_projects SET deleted_at=?, updated_at=? WHERE uuid=?`, [nowISO(), nowISO(), uuid]);
  return true;
}

// =========================
// Expenses
// =========================

export function p_listExpenses(project_uuid) {
  return db.getAllSync(
    `SELECT * FROM p_expenses
     WHERE project_uuid=? AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [project_uuid]
  );
}

export function p_addExpense({
  project_uuid,
  amount,
  category = null,
  vendor_name = null,
  notes = null,
  receipt_uri = null,
}) {
  const uuid = makeUuid();
  const t = nowISO();
  db.runSync(
    `INSERT INTO p_expenses
      (uuid, project_uuid, amount, category, vendor_name, notes, receipt_uri, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [uuid, project_uuid, amount ?? 0, category, vendor_name, notes, receipt_uri, t, t]
  );
  return uuid;
}

export function p_deleteExpense(uuid) {
  db.runSync(`UPDATE p_expenses SET deleted_at=?, updated_at=? WHERE uuid=?`, [nowISO(), nowISO(), uuid]);
  return true;
}

// =========================
// Payments
// =========================

export function p_listPayments(project_uuid) {
  return db.getAllSync(
    `SELECT * FROM p_payments
     WHERE project_uuid=? AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [project_uuid]
  );
}

export function p_addPayment({ project_uuid, amount, method = null, notes = null }) {
  const uuid = makeUuid();
  const t = nowISO();
  db.runSync(
    `INSERT INTO p_payments
      (uuid, project_uuid, amount, method, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [uuid, project_uuid, amount ?? 0, method, notes, t, t]
  );
  return uuid;
}

export function p_deletePayment(uuid) {
  db.runSync(`UPDATE p_payments SET deleted_at=?, updated_at=? WHERE uuid=?`, [nowISO(), nowISO(), uuid]);
  return true;
}

// =========================
// Summary
// =========================

export function p_getProjectSummary(project_uuid) {
  const exp = db.getFirstSync(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM p_expenses
     WHERE project_uuid=? AND deleted_at IS NULL`,
    [project_uuid]
  );

  const pay = db.getFirstSync(
    `SELECT COALESCE(SUM(amount), 0) AS total
     FROM p_payments
     WHERE project_uuid=? AND deleted_at IS NULL`,
    [project_uuid]
  );

  const total_expenses = Number(exp?.total ?? 0);
  const total_payments = Number(pay?.total ?? 0);

  return {
    total_expenses,
    total_payments,
    net: total_payments - total_expenses, // صافي الربح/الخسارة
  };
}
// =========================
// Reports (All Projects)
// =========================


/**
 * PRO: تقرير بفترة زمنية (من/إلى) اعتماداً على created_at (ISO)
 * fromISO / toISO مثل: 2026-01-01T00:00:00.000Z
 */
export function p_reportAllProjectsRange(fromISO, toISO) {
  return db.getAllSync(
    `
    SELECT
      p.uuid,
      p.title,
      p.client_name,
      p.location,
      p.status,
      p.created_at,

      COALESCE(e.total_expenses, 0) AS total_expenses,
      COALESCE(pay.total_payments, 0) AS total_payments,
      (COALESCE(pay.total_payments, 0) - COALESCE(e.total_expenses, 0)) AS net

    FROM p_projects p
    LEFT JOIN (
      SELECT project_uuid, SUM(amount) AS total_expenses
      FROM p_expenses
      WHERE deleted_at IS NULL
        AND created_at >= ?
        AND created_at <= ?
      GROUP BY project_uuid
    ) e ON e.project_uuid = p.uuid

    LEFT JOIN (
      SELECT project_uuid, SUM(amount) AS total_payments
      FROM p_payments
      WHERE deleted_at IS NULL
        AND created_at >= ?
        AND created_at <= ?
      GROUP BY project_uuid
    ) pay ON pay.project_uuid = p.uuid

    WHERE p.deleted_at IS NULL
    ORDER BY p.created_at DESC
    `,
    [fromISO, toISO, fromISO, toISO]
  );
}
export function p_listExpensesAll(project_uuid) {
  return db.getAllSync(
    `SELECT * FROM p_expenses
     WHERE project_uuid=? AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [project_uuid]
  );
}

export function p_listPaymentsAll(project_uuid) {
  return db.getAllSync(
    `SELECT * FROM p_payments
     WHERE project_uuid=? AND deleted_at IS NULL
     ORDER BY created_at DESC`,
    [project_uuid]
  );
}

export function p_reportAllProjects() {
  return db.getAllSync(
    `
    SELECT
      p.uuid,
      p.title,
      p.client_name,
      p.location,
      p.status,
      p.created_at,
      COALESCE(e.total_expenses, 0) AS total_expenses,
      COALESCE(pay.total_payments, 0) AS total_payments,
      (COALESCE(pay.total_payments, 0) - COALESCE(e.total_expenses, 0)) AS net
    FROM p_projects p
    LEFT JOIN (
      SELECT project_uuid, SUM(amount) AS total_expenses
      FROM p_expenses
      WHERE deleted_at IS NULL
      GROUP BY project_uuid
    ) e ON e.project_uuid = p.uuid
    LEFT JOIN (
      SELECT project_uuid, SUM(amount) AS total_payments
      FROM p_payments
      WHERE deleted_at IS NULL
      GROUP BY project_uuid
    ) pay ON pay.project_uuid = p.uuid
    WHERE p.deleted_at IS NULL
    ORDER BY p.created_at DESC
    `
  );
}