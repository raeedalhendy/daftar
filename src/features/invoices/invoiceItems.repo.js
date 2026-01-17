import { db, nowISO } from "../../db/database";
import * as Crypto from "expo-crypto";
import { recalcInvoiceTotal, getInvoice } from "./invoices.repo";

/**
 * اختيار السعر الافتراضي حسب نوع الزبون
 * - WHOLESALE -> price_wholesale
 * - RETAIL -> price_retail
 * fallback: item.price (لو عندك عمود قديم) أو 0
 */
export function pickDefaultUnitPrice(itemRow, customerType = "RETAIL") {
  const ct = (customerType || "RETAIL").toUpperCase();

  const retail = itemRow?.price_retail;
  const wholesale = itemRow?.price_wholesale;

  const oldPrice = itemRow?.price; // fallback لو كان موجود بمشاريع سابقة

  const candidate =
    ct === "WHOLESALE"
      ? (wholesale ?? retail ?? oldPrice)
      : (retail ?? wholesale ?? oldPrice);

  const n = Number(candidate);
  return Number.isFinite(n) ? n : 0;
}

export function listInvoiceItems(invoice_uuid) {
  return db.getAllSync(
    `SELECT *
     FROM invoice_items
     WHERE invoice_uuid = ? AND deleted_at IS NULL
     ORDER BY created_at ASC`,
    [invoice_uuid]
  );
}

export function addInvoiceItem({
  invoice_uuid,
  item_uuid,
  item_name,
  qty = 1,
  unit_price = 0,
} = {}) {
  if (!invoice_uuid) throw new Error("invoice_uuid is required");
  if (!item_uuid) throw new Error("item_uuid is required");
  if (!item_name) throw new Error("item_name is required");

  const t = nowISO();
  const uuid = Crypto.randomUUID();

  const q = Number(qty);
  const p = Number(unit_price);

  const safeQty = Number.isFinite(q) && q > 0 ? q : 1;
  const safePrice = Number.isFinite(p) && p >= 0 ? p : 0;

  const lineTotal = safeQty * safePrice;

  db.withTransactionSync(() => {
    db.runSync(
      `INSERT INTO invoice_items
       (uuid, invoice_uuid, item_uuid, item_name, qty, unit_price, line_total, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [uuid, invoice_uuid, item_uuid, item_name, safeQty, safePrice, lineTotal, t, t]
    );

    recalcInvoiceTotal(invoice_uuid);
  });

  return uuid;
}

export function updateInvoiceItem(line_uuid, { qty, unit_price, item_name } = {}) {
  const t = nowISO();

  const row = db.getFirstSync(
    `SELECT * FROM invoice_items WHERE uuid = ? AND deleted_at IS NULL`,
    [line_uuid]
  );
  if (!row) return;

  const newQty = qty == null ? Number(row.qty) : Number(qty);
  const newPrice = unit_price == null ? Number(row.unit_price) : Number(unit_price);

  const safeQty = Number.isFinite(newQty) && newQty > 0 ? newQty : 1;
  const safePrice = Number.isFinite(newPrice) && newPrice >= 0 ? newPrice : 0;

  const lineTotal = safeQty * safePrice;

  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE invoice_items
       SET item_name = ?,
           qty = ?,
           unit_price = ?,
           line_total = ?,
           updated_at = ?
       WHERE uuid = ? AND deleted_at IS NULL`,
      [item_name ?? row.item_name, safeQty, safePrice, lineTotal, t, line_uuid]
    );

    recalcInvoiceTotal(row.invoice_uuid);
  });
}

export function softDeleteInvoiceItem(line_uuid) {
  const t = nowISO();

  const row = db.getFirstSync(
    `SELECT uuid, invoice_uuid FROM invoice_items WHERE uuid = ? AND deleted_at IS NULL`,
    [line_uuid]
  );
  if (!row) return;

  db.withTransactionSync(() => {
    db.runSync(
      `UPDATE invoice_items
       SET deleted_at = ?, updated_at = ?
       WHERE uuid = ? AND deleted_at IS NULL`,
      [t, t, line_uuid]
    );

    recalcInvoiceTotal(row.invoice_uuid);
  });
}

/**
 * helper: إضافة منتج للفاتورة بسعر افتراضي حسب نوع الزبون
 * - يقرأ نوع الزبون من invoice نفسها
 * - يقرأ أسعار المنتج من items
 */
export function addItemToInvoiceUsingDefaultPrice({ invoice_uuid, item_uuid, qty = 1 } = {}) {
  const inv = getInvoice(invoice_uuid);
  if (!inv) throw new Error("Invoice not found");

  const item = db.getFirstSync(
    `SELECT * FROM items WHERE uuid = ? AND deleted_at IS NULL`,
    [item_uuid]
  );
  if (!item) throw new Error("Item not found");

  const unitPrice = pickDefaultUnitPrice(item, inv.customer_type);

  return addInvoiceItem({
    invoice_uuid,
    item_uuid,
    item_name: item.name,
    qty,
    unit_price: unitPrice,
  });
}
