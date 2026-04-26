import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { getApiUrl } from '../../lib/sync';

export default function DashboardScreen() {
  const [balances, setBalances] = useState<any[]>([]);
  const [summary, setSummary] = useState({ income: 0, expenses: 0, net: 0 });
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      const url = await getApiUrl();
      const [bRes, sRes] = await Promise.all([
        fetch(`${url}/dashboard/balances`),
        fetch(`${url}/dashboard/summary`),
      ]);
      setBalances(await bRes.json());
      setSummary(await sRes.json());
    } catch {}
  }, []);

  useEffect(() => { load(); }, [load]);

  const onRefresh = async () => { setRefreshing(true); await load(); setRefreshing(false); };

  const fmt = (n: number) => `${n < 0 ? '-' : ''}Rp${Math.abs(n).toLocaleString('id-ID')}`;
  const total = balances.filter(a => !a.hidden).reduce((s, a) => s + a.balance, 0);

  return (
    <View style={s.container}>
      <View style={s.card}>
        <Text style={s.label}>Total Balance</Text>
        <Text style={[s.total, { color: total >= 0 ? '#4ade80' : '#f87171' }]}>{fmt(total)}</Text>
      </View>
      <View style={s.row}>
        <View style={[s.card, { flex: 1 }]}>
          <Text style={s.label}>Income</Text>
          <Text style={[s.amount, { color: '#4ade80' }]}>{fmt(summary.income)}</Text>
        </View>
        <View style={[s.card, { flex: 1 }]}>
          <Text style={s.label}>Expenses</Text>
          <Text style={[s.amount, { color: '#f87171' }]}>{fmt(summary.expenses)}</Text>
        </View>
      </View>
      <Text style={[s.label, { marginTop: 16, marginBottom: 8 }]}>Accounts</Text>
      <FlatList
        data={balances}
        keyExtractor={a => a.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#3b82f6" />}
        renderItem={({ item: a }) => (
          <View style={s.accRow}>
            <Text style={[s.accName, a.hidden && { color: '#555' }]}>{a.name}</Text>
            <Text style={{ color: a.hidden ? '#555' : a.balance >= 0 ? '#4ade80' : '#f87171', fontWeight: '600' }}>
              {a.hidden ? '••••••' : fmt(a.balance)}
            </Text>
          </View>
        )}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#111', padding: 16 },
  card: { backgroundColor: '#1a1a1a', borderRadius: 12, padding: 16, marginBottom: 8, borderWidth: 1, borderColor: '#222' },
  label: { color: '#888', fontSize: 12, textTransform: 'uppercase', letterSpacing: 1 },
  total: { fontSize: 28, fontWeight: '700', marginTop: 4 },
  amount: { fontSize: 18, fontWeight: '600', marginTop: 4 },
  row: { flexDirection: 'row', gap: 8 },
  accRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#222' },
  accName: { color: '#ccc', fontSize: 15 },
});
