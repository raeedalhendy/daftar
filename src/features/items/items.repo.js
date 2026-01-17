import { db, nowISO } from "../../db/database";
import * as Crypto from "expo-crypto";

export function listItems(search = "") {
  const q = search.trim();
  const where = q ? `AND name LIKE ?` : "";
  const params = q ? [`%${q}%`] : [];

  return db.getAllSync(
    `SELECT *
     FROM items
     WHERE deleted_at IS NULL ${where}
     ORDER BY name`,
    params
  );
}

export function createItem({
  name,
  price_retail = null,
  price_wholesale = null,
  price = null,
  cost = null,
  barcode = null,
  qty = 0,
  notes = null,
} = {}) {
  const t = nowISO();
  const uuid = Crypto.randomUUID();

  const qn = Number(qty ?? 0);
  const safeQty = Number.isFinite(qn) && qn >= 0 ? qn : 0;

  db.runSync(
    `INSERT INTO items
     (uuid, name, price, price_retail, price_wholesale, cost, barcode, qty, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      uuid,
      name,
      price ?? null,
      price_retail ?? null,
      price_wholesale ?? null,
      cost ?? null,
      barcode ?? null,
      safeQty,
      notes ?? null,
      t,
      t,
    ]
  );

  return uuid;
}

export function getItem(uuid) {
  return db.getFirstSync(
    `SELECT *
     FROM items
     WHERE uuid = ? AND deleted_at IS NULL`,
    [uuid]
  );
}

export function updateItem(
  uuid,
  { name, price_retail, price_wholesale, cost, barcode, qty, notes }
) {
  const t = nowISO();

  const qn = qty == null ? null : Number(qty);
  const safeQty = qn == null ? null : (Number.isFinite(qn) && qn >= 0 ? qn : 0);

  db.runSync(
    `UPDATE items
     SET name = ?,
         price_retail = ?,
         price_wholesale = ?,
         cost = ?,
         barcode = ?,
         qty = COALESCE(?, qty),
         notes = ?,
         updated_at = ?
     WHERE uuid = ?`,
    [
      name,
      price_retail ?? null,
      price_wholesale ?? null,
      cost ?? null,
      barcode ?? null,
      safeQty,
      notes ?? null,
      t,
      uuid,
    ]
  );
}

export function deleteItem(uuid) {
  const t = nowISO();
  db.runSync(
    `UPDATE items
     SET deleted_at = ?, updated_at = ?
     WHERE uuid = ?`,
    [t, t, uuid]
  );
}

export function getItemByBarcode(barcode) {
  const b = String(barcode || "").trim();
  if (!b) return null;

  return db.getFirstSync(
    `SELECT * FROM items
     WHERE deleted_at IS NULL
       AND barcode = ?
     LIMIT 1`,
    [b]
  );
}

/**
 * ✅ Adjust stock (delta can be negative)
 * Throws error if would go below 0
 */
export function adjustItemStock(item_uuid, delta) {
  const d = Number(delta ?? 0);
  if (!Number.isFinite(d) || d === 0) return;

  db.withTransactionSync(() => {
    const row = db.getFirstSync(
      `SELECT qty FROM items WHERE uuid = ? AND deleted_at IS NULL`,
      [item_uuid]
    );
    if (!row) throw new Error("Item not found");

    const current = Number(row.qty ?? 0);
    const next = current + d;

    if (next < 0) {
      throw new Error("INSUFFICIENT_STOCK");
    }

    db.runSync(
      `UPDATE items SET qty = ?, updated_at = ? WHERE uuid = ?`,
      [next, nowISO(), item_uuid]
    );
  });
}
