import { db, nowISO } from "../../db/database";
import * as Crypto from "expo-crypto";

export function listCustomers(search = "") {
  const q = search.trim();
  const where = q ? `AND name LIKE ?` : "";
  const params = q ? [`%${q}%`] : [];

  return db.getAllSync(
    `SELECT * FROM customers
     WHERE deleted_at IS NULL ${where}
     ORDER BY name`,
    params
  );
}

export function createCustomer({ name, phone, address, notes }) {
  const t = nowISO();
  const uuid = Crypto.randomUUID();

  db.runSync(
    `INSERT INTO customers
     (uuid, name, phone, address, notes, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [uuid, name, phone || null, address || null, notes || null, t, t]
  );

  return uuid;
}

export function deleteCustomer(uuid) {
  const t = nowISO();
  db.runSync(
    `UPDATE customers
     SET deleted_at = ?, updated_at = ?
     WHERE uuid = ?`,
    [t, t, uuid]
  );
}

export function getCustomer(uuid) {
  return db.getFirstSync(
    `SELECT * FROM customers WHERE uuid = ? AND deleted_at IS NULL`,
    [uuid]
  );
}

export function updateCustomer(uuid, { name, phone, address, notes }) {
  const t = nowISO();
  db.runSync(
    `UPDATE customers
     SET name = ?, phone = ?, address = ?, notes = ?, updated_at = ?
     WHERE uuid = ?`,
    [name, phone || null, address || null, notes || null, t, uuid]
  );
}
