import { db, nowISO } from "../../db/database";
import * as Crypto from "expo-crypto";
import { recalcInvoicePayment } from "../invoices/invoices.repo";

function normalizeAmount(x) {
  const n = Number(String(x ?? "").replace(",", "."));
  if (!Number.isFinite(n)) return 0;
  return n;
}

export function getPayment(uuid) {
  if (!uuid) return null;
  return db.getFirstSync(
    `SELECT *
     FROM payments
     WHERE uuid = ? AND deleted_at IS NULL`,
    [uuid]
  );
}

export function listPayments({ limit = 200 } = {}) {
  return db.getAllSync(
    `SELECT *
     FROM payments
     WHERE deleted_at IS NULL
     ORDER BY created_at DESC
     LIMIT ?`,
    [limit]
  );
}

export function listPaymentsByCustomer(customer_uuid, { limit = 200 } = {}) {
  if (!customer_uuid) return [];
  return db.getAllSync(
    `SELECT *
     FROM payments
     WHERE deleted_at IS NULL
       AND customer_uuid = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [customer_uuid, limit]
  );
}

export function listPaymentsByInvoice(invoice_uuid, { limit = 200 } = {}) {
  if (!invoice_uuid) return [];
  return db.getAllSync(
    `SELECT *
     FROM payments
     WHERE deleted_at IS NULL
       AND invoice_uuid = ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [invoice_uuid, limit]
  );
}

/**
 * إنشاء دفعة
 * - customer_uuid مطلوب دائماً
 * - invoice_uuid اختياري (لو دفعة على فاتورة محددة)
 * - amount لازم > 0
 */
export function createPayment({
  customer_uuid,
  invoice_uuid = null,
  amount = 0,
  method = null,
  notes = null,
} = {}) {
  if (!customer_uuid) throw new Error("customer_uuid is required");

  const a = normalizeAmount(amount);
  const safeAmount = a > 0 ? a : 0;
  if (safeAmount <= 0) throw new Error("INVALID_AMOUNT");

  const t = nowISO();
  const uuid = Crypto.randomUUID();

  db.withTransactionSync(() => {
    db.runSync(
      `INSERT INTO payments
       (uuid, customer_uuid, invoice_uuid, amount, method, notes, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuid, customer_uuid, invoice_uuid, safeAmount, method, notes, t, t]
    );

    // ✅ إذا الدفعة مرتبطة بفاتورة، نعيد حساب حالة الدفع مباشرة
    if (invoice_uuid) recalcInvoicePayment(invoice_uuid);
  });

  return uuid;
}

/**
 * حذف ناعم لدفعة + تحديث حالة الفاتورة لو مرتبطة
 * returns true if deleted
 */
export function softDeletePayment(payment_uuid) {
  if (!payment_uuid) return false;
  const t = nowISO();

  const row = db.getFirstSync(
    `SELECT uuid, invoice_uuid
     FROM payments
     WHERE uuid = ? AND deleted_at IS NULL`,
    [payment_uuid]
  );
  if (!row) return false;

  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE payments
       SET deleted_at = ?, updated_at = ?
       WHERE uuid = ? AND deleted_at IS NULL`,
      [t, t, payment_uuid]
    );

    if (row.invoice_uuid) recalcInvoicePayment(row.invoice_uuid);
  });

  return true;
}
