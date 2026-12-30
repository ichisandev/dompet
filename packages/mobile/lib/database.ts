import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('dompet.db');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, name TEXT UNIQUE, currency TEXT DEFAULT 'IDR', color INTEGER DEFAULT 0, hidden INTEGER DEFAULT 0, asset_type TEXT DEFAULT 'cash', initial_balance REAL DEFAULT 0, deleted_at TEXT);
      CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, name TEXT UNIQUE, envelope_id INTEGER DEFAULT 0, is_custom INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS labels (id TEXT PRIMARY KEY, name TEXT UNIQUE, color INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY, account_id TEXT, category_id TEXT, amount REAL,
        type TEXT, payment_type TEXT DEFAULT 'CASH', note TEXT DEFAULT '',
        date TEXT, transfer INTEGER DEFAULT 0, payee TEXT DEFAULT '',
        warranty_in_months INTEGER DEFAULT 0, deleted_at TEXT,
        synced INTEGER DEFAULT 0, updated_at TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS transaction_labels (transaction_id TEXT, label_id TEXT, PRIMARY KEY (transaction_id, label_id));
      CREATE TABLE IF NOT EXISTS pending_deletions (id TEXT PRIMARY KEY, deleted_at TEXT DEFAULT (datetime('now')));
    `);
    for (const stmt of [
      "ALTER TABLE accounts ADD COLUMN color INTEGER DEFAULT 0",
      "ALTER TABLE accounts ADD COLUMN initial_balance REAL DEFAULT 0",
      "ALTER TABLE accounts ADD COLUMN hidden INTEGER DEFAULT 0",
      "ALTER TABLE accounts ADD COLUMN asset_type TEXT DEFAULT 'cash'",
      "ALTER TABLE accounts ADD COLUMN deleted_at TEXT",
      "ALTER TABLE labels ADD COLUMN color INTEGER DEFAULT 0",
    ]) {
      try { await db.execAsync(stmt); } catch {}
    }
  }
  return db;
}
