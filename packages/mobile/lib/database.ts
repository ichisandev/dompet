import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase;

export async function getDb() {
  if (!db) {
    db = await SQLite.openDatabaseAsync('dompet.db');
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS accounts (id TEXT PRIMARY KEY, name TEXT UNIQUE, currency TEXT DEFAULT 'IDR');
      CREATE TABLE IF NOT EXISTS categories (id TEXT PRIMARY KEY, name TEXT UNIQUE, envelope_id INTEGER DEFAULT 0, is_custom INTEGER DEFAULT 0);
      CREATE TABLE IF NOT EXISTS labels (id TEXT PRIMARY KEY, name TEXT UNIQUE);
      CREATE TABLE IF NOT EXISTS transactions (
        id TEXT PRIMARY KEY, account_id TEXT, category_id TEXT, amount REAL,
        type TEXT, payment_type TEXT DEFAULT 'CASH', note TEXT DEFAULT '',
        date TEXT, transfer INTEGER DEFAULT 0, payee TEXT DEFAULT '',
        warranty_in_months INTEGER DEFAULT 0, deleted_at TEXT,
        synced INTEGER DEFAULT 0, updated_at TEXT DEFAULT (datetime('now'))
      );
      CREATE TABLE IF NOT EXISTS transaction_labels (transaction_id TEXT, label_id TEXT, PRIMARY KEY (transaction_id, label_id));
    `);
  }
  return db;
}
