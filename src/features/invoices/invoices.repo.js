import { db, nowISO } from "../../db/database";
import * as Crypto from "expo-crypto";

function n(x, fallback = 0) {
  const v = Number(x ?? fallback);
  return Number.isFinite(v) ? v : fallback;
}

// ===== Invoice Read =====
export function getInvoice(uuid) {
  return db.getFirstSync(
    `SELECT * FROM invoices WHERE uuid = ? AND deleted_at IS NULL`,
    [uuid]
  );
}

export function listInvoices({ limit = 100 } = {}) {
  return db.getAllSync(
    `SELECT * FROM invoices
     WHERE deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT ?`,
    [limit]
  );
}

export function listInvoicesByCustomer(customer_uuid, { limit = 200 } = {}) {
  if (!customer_uuid) return [];
  return db.getAllSync(
    `SELECT * FROM invoices
     WHERE deleted_at IS NULL AND customer_uuid = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [customer_uuid, limit]
  );
}

export function listInvoiceLines(invoice_uuid) {
  return db.getAllSync(
    `SELECT *
     FROM invoice_items
     WHERE invoice_uuid = ? AND deleted_at IS NULL
     ORDER BY created_at ASC`,
    [invoice_uuid]
  );
}

// ===== Stock helpers =====
function applyStockDeltaTx(item_uuid, delta, t) {
  const row = db.getFirstSync(
    `SELECT qty FROM items WHERE uuid = ? AND deleted_at IS NULL`,
    [item_uuid]
  );
  if (!row) throw new Error("ITEM_NOT_FOUND");

  const current = n(row.qty, 0);
  const next = current + delta;

  if (next < 0) {
    throw new Error("INSUFFICIENT_STOCK");
  }

  db.runSync(
    `UPDATE items SET qty = ?, updated_at = ? WHERE uuid = ?`,
    [next, t, item_uuid]
  );
}

function deductStockForLinesTx(lines, t) {
  // ✅ check & deduct
  for (const l of lines) {
    const qty = n(l.qty, 1);
    applyStockDeltaTx(l.item_uuid, -qty, t);
  }
}

function restoreStockForExistingInvoiceTx(invoice_uuid, t) {
  const existing = listInvoiceLines(invoice_uuid);
  for (const x of existing) {
    const qty = n(x.qty, 1);
    applyStockDeltaTx(x.item_uuid, +qty, t);
  }
}

// ===== Totals =====
export function recalcInvoiceTotal(invoice_uuid) {
  const t = nowISO();

  const row = db.getFirstSync(
    `SELECT COALESCE(SUM(line_total), 0) AS total
     FROM invoice_items
     WHERE invoice_uuid = ? AND deleted_at IS NULL`,
    [invoice_uuid]
  );

  const total = n(row?.total, 0);

  db.runSync(
    `UPDATE invoices
     SET total = ?, updated_at = ?
     WHERE uuid = ? AND deleted_at IS NULL`,
    [total, t, invoice_uuid]
  );

  recalcInvoicePayment(invoice_uuid);
  return total;
}

export function recalcInvoicePayment(invoice_uuid) {
  const inv = getInvoice(invoice_uuid);
  if (!inv) return;

  const t = nowISO();

  const pRow = db.getFirstSync(
    `SELECT COALESCE(SUM(amount), 0) AS paid
     FROM payments
     WHERE invoice_uuid = ? AND deleted_at IS NULL`,
    [invoice_uuid]
  );

  const paid = n(pRow?.paid, 0);
  const total = n(inv.total, 0);

  let status = "UNPAID";
  if (paid <= 0) status = "UNPAID";
  else if (paid + 0.000001 >= total && total > 0) status = "PAID";
  else status = "PARTIAL";

  db.runSync(
    `UPDATE invoices
     SET paid_amount = ?, payment_status = ?, updated_at = ?
     WHERE uuid = ? AND deleted_at IS NULL`,
    [paid, status, t, invoice_uuid]
  );

  return { paid, status };
}

// ===== Create / Update / Delete =====
export function createInvoice({
  customer_uuid = null,
  customer_name = "",
  customer_type = "RETAIL",
  notes = null,
  lines = [],
} = {}) {
  if (!lines?.length) throw new Error("EMPTY_LINES");

  const t = nowISO();
  const uuid = Crypto.randomUUID();

  db.withTransactionSync(() => {
    // create header
    db.runSync(
      `INSERT INTO invoices
       (uuid, customer_uuid, customer_name, customer_type, total, paid_amount, payment_status, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuid, customer_uuid, customer_name || "", customer_type || "RETAIL", 0, 0, "UNPAID", notes, t, t]
    );

    // ✅ deduct stock first (throws if insufficient)
    deductStockForLinesTx(lines, t);

    // insert lines
    for (const l of lines) {
      const lineUuid = Crypto.randomUUID();
      const qty = n(l.qty, 1);
      const unitPrice = n(l.price ?? l.unit_price, 0);
      const lineTotal = qty * unitPrice;

      db.runSync(
        `INSERT INTO invoice_items
         (uuid, invoice_uuid, item_uuid, item_name, qty, unit_price, line_total, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [lineUuid, uuid, l.item_uuid, l.name ?? l.item_name ?? "", qty, unitPrice, lineTotal, t, t]
      );
    }

    recalcInvoiceTotal(uuid);
  });

  return uuid;
}

export function updateInvoiceFull(
  invoice_uuid,
  { customer_uuid, customer_name, customer_type, notes, lines = [] } = {}
) {
  if (!invoice_uuid) throw new Error("invoice_uuid required");
  if (!lines?.length) throw new Error("EMPTY_LINES");

  const t = nowISO();

  db.withTransactionSync(() => {
    const inv = getInvoice(invoice_uuid);
    if (!inv) throw new Error("INVOICE_NOT_FOUND");

    // ✅ restore stock for old lines
    restoreStockForExistingInvoiceTx(invoice_uuid, t);

    // ✅ soft delete old lines
    db.runSync(
      `UPDATE invoice_items
       SET deleted_at = ?, updated_at = ?
       WHERE invoice_uuid = ? AND deleted_at IS NULL`,
      [t, t, invoice_uuid]
    );

    // ✅ deduct stock for new lines (may throw)
    deductStockForLinesTx(lines, t);

    // insert new lines
    for (const l of lines) {
      const lineUuid = Crypto.randomUUID();
      const qty = n(l.qty, 1);
      const unitPrice = n(l.price ?? l.unit_price, 0);
      const lineTotal = qty * unitPrice;

      db.runSync(
        `INSERT INTO invoice_items
         (uuid, invoice_uuid, item_uuid, item_name, qty, unit_price, line_total, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [lineUuid, invoice_uuid, l.item_uuid, l.name ?? l.item_name ?? "", qty, unitPrice, lineTotal, t, t]
      );
    }

    // update header
    db.runSync(
      `UPDATE invoices
       SET customer_uuid = ?,
           customer_name = ?,
           customer_type = ?,
           notes = ?,
           updated_at = ?
       WHERE uuid = ? AND deleted_at IS NULL`,
      [
        customer_uuid ?? inv.customer_uuid ?? null,
        customer_name ?? inv.customer_name ?? "",
        customer_type ?? inv.customer_type ?? "RETAIL",
        notes ?? inv.notes ?? null,
        t,
        invoice_uuid,
      ]
    );

    recalcInvoiceTotal(invoice_uuid);
  });
}

export function deleteInvoice(invoice_uuid) {
  const t = nowISO();

  db.withTransactionSync(() => {
    const inv = getInvoice(invoice_uuid);
    if (!inv) return;

    // ✅ restore stock
    restoreStockForExistingInvoiceTx(invoice_uuid, t);

    // soft delete invoice + lines
    db.runSync(
      `UPDATE invoices SET deleted_at = ?, updated_at = ?
       WHERE uuid = ? AND deleted_at IS NULL`,
      [t, t, invoice_uuid]
    );

    db.runSync(
      `UPDATE invoice_items SET deleted_at = ?, updated_at = ?
       WHERE invoice_uuid = ? AND deleted_at IS NULL`,
      [t, t, invoice_uuid]
    );
  });
}
