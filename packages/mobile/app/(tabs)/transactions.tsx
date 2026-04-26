import { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { getDb } from '../../lib/database';
import { formatRupiah, formatDate } from '../../lib/utils';

interface Transaction {
  id: string; account_name: string; category_name: string;
  amount: number; type: string; note: string; date: string;
}

export default function TransactionsScreen() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    const db = await getDb();
    const rows = await db.getAllAsync<Transaction>(
      `SELECT t.*, a.name as account_name, c.name as category_name
       FROM transactions t
       LEFT JOIN accounts a ON t.account_id = a.id
       LEFT JOIN categories c ON t.category_id = c.id
       WHERE t.deleted_at IS NULL AND a.deleted_at IS NULL
       ORDER BY t.date DESC LIMIT 100`
    );
    setTransactions(rows);
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  return (
    <View style={s.container}>
      <FlatList
        data={transactions}
        keyExtractor={(t) => t.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
        ListEmptyComponent={<Text style={s.empty}>No transactions yet. Sync or add one!</Text>}
        renderItem={({ item: t }) => (
          <View style={s.row}>
            <View style={{ flex: 1 }}>
              <Text style={s.note}>{t.note || t.category_name}</Text>
              <Text style={s.meta}>{t.account_name} · {formatDate(t.date)}</Text>
            </View>
            <Text style={[s.amount, { color: t.amount >= 0 ? '#4ade80' : '#f87171' }]}>{formatRupiah(t.amount)}</Text>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0a0a0a' },
  row: { flexDirection: 'row', alignItems: 'center', padding: 16, borderBottomWidth: 1, borderBottomColor: '#222' },
  note: { color: '#e5e5e5', fontSize: 14 },
  meta: { color: '#666', fontSize: 12, marginTop: 2 },
  amount: { fontSize: 15, fontWeight: '600' },
  empty: { color: '#666', textAlign: 'center', marginTop: 40, fontSize: 14 },
});
