import { getDb } from './database';
import AsyncStorage from '@react-native-async-storage/async-storage';

const DEFAULT_URL = process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3000/api';

let _cachedUrl: string | null = null;

export async function getApiUrl(): Promise<string> {
  if (_cachedUrl) return _cachedUrl;
  const saved = await AsyncStorage.getItem('dompet-api-url');
  _cachedUrl = saved || DEFAULT_URL;
  return _cachedUrl;
}

export async function setApiUrl(url: string) {
  _cachedUrl = url;
  await AsyncStorage.setItem('dompet-api-url', url);
}

// Keep for backwards compat
export const API_URL = DEFAULT_URL;

export async function syncDown() {
  const db = await getDb();
  const url = await getApiUrl();
  try {
    const lastSync = await AsyncStorage.getItem('dompet-last-sync');
    const syncUrl = lastSync ? `${url}/sync?since=${encodeURIComponent(lastSync)}` : `${url}/sync`;
    const res = await fetch(syncUrl);
    if (!res.ok) return false;
    const data = await res.json();

    await db.withTransactionAsync(async () => {
      for (const a of data.accounts || []) {
        await db.runAsync(
          'INSERT OR REPLACE INTO accounts (id, name, currency, color, hidden, asset_type, initial_balance, deleted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
          a.id, a.name, a.currency, a.color ?? 0, a.hidden ? 1 : 0, a.assetType || 'cash', a.initialBalance || 0, a.deletedAt || null
        );
      }
      for (const c of data.categories || []) {
        await db.runAsync('INSERT OR REPLACE INTO categories (id, name, envelope_id, is_custom) VALUES (?, ?, ?, ?)', c.id, c.name, c.envelopeId ?? 0, c.isCustom ? 1 : 0);
      }
      for (const l of data.labels || []) {
        await db.runAsync('INSERT OR REPLACE INTO labels (id, name, color) VALUES (?, ?, ?)', l.id, l.name, l.color ?? 0);
      }
      for (const t of data.transactions || []) {
        await db.runAsync(
          `INSERT OR REPLACE INTO transactions (id, account_id, category_id, amount, type, payment_type, note, date, transfer, payee, warranty_in_months, deleted_at, synced, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`,
          t.id, t.accountId, t.categoryId, t.amount, t.type, t.paymentType || 'CASH', t.note || '', t.date, t.transfer ? 1 : 0, t.payee || '', t.warrantyInMonths || 0, t.deletedAt || null, t.updatedAt || new Date().toISOString()
        );
      }
    });

    if (data.syncTimestamp) {
      await AsyncStorage.setItem('dompet-last-sync', data.syncTimestamp);
    }
    return true;
  } catch {
    return false;
  }
}

export async function syncUp() {
  const db = await getDb();
  const url = await getApiUrl();
  try {
    const unsynced = await db.getAllAsync<any>('SELECT * FROM transactions WHERE synced = 0');
    for (const t of unsynced) {
      const body = {
        id: t.id,
        accountId: t.account_id, categoryId: t.category_id, amount: t.amount,
        type: t.type, paymentType: t.payment_type, note: t.note,
        date: t.date, transfer: !!t.transfer, payee: t.payee,
        warrantyInMonths: t.warranty_in_months, labelIds: [],
      };
      const res = await fetch(`${url}/transactions`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      });
      if (res.ok) {
        await db.runAsync('UPDATE transactions SET synced = 1 WHERE id = ?', t.id);
      }
    }

    const pendingDeletes = await db.getAllAsync<any>('SELECT id FROM pending_deletions');
    for (const p of pendingDeletes) {
      const res = await fetch(`${url}/transactions/${p.id}`, { method: 'DELETE' });
      if (res.ok || res.status === 404) {
        await db.runAsync('DELETE FROM pending_deletions WHERE id = ?', p.id);
      }
    }
    return true;
  } catch {
    return false;
  }
}
