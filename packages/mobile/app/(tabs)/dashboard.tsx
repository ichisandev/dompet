import { useState, useEffect, useCallback } from 'react';
import { View, Text, FlatList, StyleSheet, RefreshControl } from 'react-native';
import { getApiUrl } from '../../lib/sync';
import { ledgerTheme as t } from '../../lib/theme';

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

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const fmt = (n: number) => `${n < 0 ? '-' : ''}Rp${Math.abs(n).toLocaleString('id-ID')}`;
  const total = balances.filter((a) => !a.hidden).reduce((sum, a) => sum + a.balance, 0);

  return (
    <View style={s.container}>
      <View style={s.card}>
        <Text style={s.label}>Total balance</Text>
        <Text style={[s.total, { color: total >= 0 ? t.text : t.negative }]}>{fmt(total)}</Text>
      </View>

      <View style={s.row}>
        <View style={[s.card, { flex: 1 }]}>
          <Text style={s.label}>Income</Text>
          <Text style={[s.amount, { color: t.positive }]}>{fmt(summary.income)}</Text>
        </View>
        <View style={[s.card, { flex: 1 }]}>
          <Text style={s.label}>Expenses</Text>
          <Text style={[s.amount, { color: t.negative }]}>{fmt(summary.expenses)}</Text>
        </View>
      </View>

      <Text style={s.sectionTitle}>Accounts</Text>
      <FlatList
        data={balances}
        keyExtractor={(a) => a.id}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={t.accent} />
        }
        renderItem={({ item: a, index }) => {
          const stampColor =
            a.assetType === 'gold'
              ? t.accent
              : t.stamps[(a.color ?? index) % t.stamps.length];
          return (
            <View style={[s.accRow, a.hidden && { opacity: 0.45 }]}>
              <View style={s.accLeft}>
                <View style={[s.stamp, { backgroundColor: stampColor }]} />
                <Text style={s.accName} numberOfLines={1}>
                  {a.name}
                </Text>
              </View>
              <Text
                style={[
                  s.accBal,
                  { color: a.hidden ? t.textMuted : a.balance >= 0 ? t.text : t.negative },
                ]}
              >
                {a.hidden ? '••••••' : fmt(a.balance)}
              </Text>
            </View>
          );
        }}
      />
    </View>
  );
}

const s = StyleSheet.create({
  container: { flex: 1, backgroundColor: t.bg, padding: 16 },
  card: {
    backgroundColor: t.surface,
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: t.border,
  },
  label: { color: t.textSecondary, fontSize: 13 },
  total: {
    fontSize: 28,
    fontWeight: '500',
    marginTop: 8,
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
  amount: {
    fontSize: 18,
    fontWeight: '500',
    marginTop: 8,
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
  row: { flexDirection: 'row', gap: 12 },
  sectionTitle: {
    color: t.textMuted,
    fontSize: 12,
    marginTop: 12,
    marginBottom: 8,
  },
  accRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: t.border,
  },
  accLeft: { flexDirection: 'row', alignItems: 'center', gap: 8, flex: 1, paddingRight: 12 },
  stamp: { width: 6, height: 6, borderRadius: 2 },
  accName: { color: t.text, fontSize: 14 },
  accBal: {
    fontSize: 14,
    fontWeight: '500',
    fontFamily: t.monoFont,
    fontVariant: ['tabular-nums'],
  },
});
