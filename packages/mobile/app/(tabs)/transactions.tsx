import { useEffect, useState, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { getDb } from '../../lib/database';
import { formatRupiah, formatDate } from '../../lib/utils';
import { ledgerTheme as t } from '../../lib/theme';

interface Transaction {
  id: string;
  account_name: string;
  category_name: string;
  amount: number;
  type: string;
  note: string;
  date: string;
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

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  return (
    <View style={s.container}>
      <FlatList
        data={transactions}
        keyExtractor={(tx) => tx.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.accent} />
        }
        ListEmptyComponent={
          <Text style={s.empty}>No transactions yet — pull to refresh or add one</Text>
        }
        renderItem={({ item: tx }) => (
          <View style={s.row}>
            <View style={{ flex: 1, paddingRight: 12 }}>
              <Text style={s.note} numberOfLines={1}>
                {tx.note || tx.category_name}
              </Text>
              <Text style={s.meta}>
                {tx.account_name} · {formatDate(tx.date)}
              </Text>
            </View>
            <Text style={[s.amount, { color: tx.amount >= 0 ? t.positive : t.negative }]}>
              {formatRupiah(tx.amount)}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: t.bg },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: t.border,
  },
  note: { color: t.text, fontSize: 14 },
  meta: {
    color: t.textMuted,
    fontSize: 12,
    marginTop: 4,
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
  amount: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
  empty: { color: t.textMuted, textAlign: 'center', marginTop: 48, fontSize: 14 },
});
