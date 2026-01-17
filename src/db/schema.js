export const SCHEMA_VERSION = 2;


export const createTablesSQL = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS meta (
  key TEXT PRIMARY KEY NOT NULL,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS license (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  is_activated INTEGER NOT NULL DEFAULT 0,
  plan TEXT NOT NULL DEFAULT 'BASIC',
  license_key TEXT,
  device_id TEXT,
  activated_at TEXT
);

INSERT OR IGNORE INTO license (id, is_activated, plan)
VALUES (1, 0, 'BASIC');

CREATE TABLE IF NOT EXISTS customers (
  uuid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  address TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS items (
  uuid TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  price REAL,
  cost REAL,
  barcode TEXT,
  notes TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

`;
