import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDate } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { Eye, EyeOff, ChevronUp, ChevronDown } from 'lucide-react';
import { PieChart, Pie, Cell, BarChart, Bar, LineChart, Line, AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

type Granularity = 'weekly' | 'monthly';
type Period = 'week' | 'month' | 'quarter' | 'year' | 'all' | 'custom';

function toLocalDate(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function getPeriodDates(period: Period, cycleDay = 1) {
  const now = new Date();
  const end = toLocalDate(now);
  if (period === 'all') return {};
  if (period === 'week') {
    const start = new Date(now);
    start.setDate(start.getDate() - 7);
    return { startDate: toLocalDate(start), endDate: end };
  }
  if (period === 'month') {
    let start: Date;
    if (now.getDate() >= cycleDay) {
      start = new Date(now.getFullYear(), now.getMonth(), cycleDay);
    } else {
      start = new Date(now.getFullYear(), now.getMonth() - 1, cycleDay);
    }
    return { startDate: toLocalDate(start), endDate: end };
  }
  const start = new Date(now);
  if (period === 'quarter') start.setMonth(start.getMonth() - 3);
  else start.setFullYear(start.getFullYear() - 1);
  return { startDate: toLocalDate(start), endDate: end };
}

export default function Dashboard() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [balances, setBalances] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [cashflow, setCashflow] = useState<any[]>([]);
  const [recent, setRecent] = useState<any[]>([]);
  const [summary, setSummary] = useState({ income: 0, expenses: 0, net: 0 });
  const [networth, setNetworth] = useState<any[]>([]);
  const [widgets, setWidgets] = useState<string[]>(['summary', 'accounts', 'expenses', 'cashflow', 'networth', 'recent']);
  const [trends, setTrends] = useState<any[]>([]);
  const [savingsRate, setSavingsRate] = useState<any[]>([]);
  const [dailySpending, setDailySpending] = useState<any[]>([]);
  const [granularity, setGranularity] = useState<Granularity>('monthly');
  const [period, setPeriod] = useState<Period>('month');
  const [cycleDay, setCycleDay] = useState<number | null>(null);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  useEffect(() => {
    api.getDashboardAll().then((d) => {
      setBalances(d.balances);
      setRecent(d.recent);
      setNetworth(d.networth);
      setExpenses(d.expenseStructure);
      setCashflow(d.cashflow);
      setSummary(d.summary);
      setDailySpending(d.dailySpending);
      setCycleDay(d.cycleStartDay);
    }).catch(() => setCycleDay(1));
    api.getTrends().then(setTrends).catch(() => {});
    api.getSavingsRate().then(setSavingsRate).catch(() => {});
    api.getDashboardWidgets().then((r) => setWidgets(r.widgets)).catch(() => {});
  }, []);

  useEffect(() => {
    if (cycleDay === null) return; // wait for cycle day to load
    const params = period === 'custom'
      ? { ...(customStart && { startDate: customStart }), ...(customEnd && { endDate: customEnd }), granularity }
      : { ...getPeriodDates(period, cycleDay || 1), granularity };
    api.getExpenseStructure(params as any).then(setExpenses);
    api.getCashflow(params as any).then(setCashflow);
    api.getSummary(params as any).then(setSummary);
  }, [period, granularity, cycleDay, customStart, customEnd]);

  const totalBalance = balances.filter((a) => !a.hidden).reduce((s, a) => s + (a.convertedBalance ?? a.balance), 0);

  const moveAccount = async (idx: number, dir: -1 | 1) => {
    const ids = balances.map((a: any) => a.id);
    const target = idx + dir;
    if (target < 0 || target >= ids.length) return;
    [ids[idx], ids[target]] = [ids[target], ids[idx]];
    await api.reorderAccounts(ids);
    api.getDashboardAll().then((d: any) => { setBalances(d.balances); });
  };

  const toggleHidden = async (a: any) => {
    await api.updateAccount(a.id, { hidden: !a.hidden });
    api.getBalances().then(setBalances);
    const params = period === 'custom'
      ? { ...(customStart && { startDate: customStart }), ...(customEnd && { endDate: customEnd }), granularity }
      : { ...getPeriodDates(period, cycleDay || 1), granularity };
    api.getExpenseStructure(params as any).then(setExpenses);
    api.getCashflow(params as any).then(setCashflow);
    api.getSummary(params as any).then(setSummary);
    api.getRecent(10).then(setRecent);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <div className="flex gap-2 items-center">
          {(['week', 'month', 'quarter', 'year', 'all', 'custom'] as Period[]).map((p) => (
            <button key={p} onClick={() => setPeriod(p)} className="px-3 py-1 rounded text-sm" style={{ background: period === p ? theme.primary : theme.surface, color: period === p ? theme.bg : theme.textMuted }}>
              {p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
          {period === 'custom' && (
            <>
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)}
                style={{ background: theme.surface, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 6, padding: '4px 8px', fontSize: 12 }} />
              <span style={{ color: theme.textFaint }}>→</span>
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)}
                style={{ background: theme.surface, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 6, padding: '4px 8px', fontSize: 12 }} />
            </>
          )}
        </div>
      </div>

      {widgets.includes('accounts') && (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="rounded-xl p-4 col-span-2 md:col-span-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <p className="text-sm" style={{ color: theme.textMuted }}>Total Balance</p>
          <p className="text-3xl font-bold" style={{ color: totalBalance >= 0 ? theme.positive : theme.negative }}>{fmt(totalBalance)}</p>
        </div>
        {balances.map((a, idx) => {
          const c = theme.accent[a.color % theme.accent.length];
          return (
            <div key={a.id} className="rounded-xl p-4 flex items-center" style={{ background: c, opacity: a.hidden ? 0.4 : 1 }}>
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate" style={{ color: 'rgba(255,255,255,0.8)' }}>{a.name}</p>
                <p className="text-lg font-semibold" style={{ color: '#fff' }}>{a.hidden ? '••••••' : fmt(a.balance)}</p>
                {!a.hidden && a.grams != null && <p className="text-xs" style={{ color: 'rgba(255,255,255,0.6)' }}>{a.grams}g</p>}
              </div>
              <div className="flex flex-col gap-0.5 ml-1">
                <button onClick={() => moveAccount(idx, -1)} style={{ color: 'rgba(255,255,255,0.5)' }}><ChevronUp size={14} /></button>
                <button onClick={() => moveAccount(idx, 1)} style={{ color: 'rgba(255,255,255,0.5)' }}><ChevronDown size={14} /></button>
              </div>
              <button onClick={() => toggleHidden(a)} className="ml-1"
                style={{ color: 'rgba(255,255,255,0.6)' }} title={a.hidden ? 'Show' : 'Hide'}>
                {a.hidden ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
          );
        })}
      </div>
      )}

      {widgets.includes('summary') && (
      <div className="grid grid-cols-3 gap-3">
        {[{ label: 'Income', value: summary.income, color: theme.positive }, { label: 'Expenses', value: summary.expenses, color: theme.negative }, { label: 'Net', value: summary.net, color: summary.net >= 0 ? theme.positive : theme.negative }].map((s) => (
          <div key={s.label} className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
            <p className="text-sm" style={{ color: theme.textMuted }}>{s.label}</p>
            <p className="text-xl font-bold" style={{ color: s.color }}>{fmt(s.value)}</p>
          </div>
        ))}
      </div>
      )}

      {widgets.includes('expenses') && (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <h3 className="font-semibold mb-4">Expense Structure</h3>
          {expenses.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={expenses.slice(0, 10)} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={100} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}>
                  {expenses.slice(0, 10).map((_, i) => <Cell key={i} fill={theme.accent[i % theme.accent.length]} />)}
                </Pie>
                <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: theme.surface, border: `1px solid ${theme.border}`, color: theme.text }} />
              </PieChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-12" style={{ color: theme.textFaint }}>No data</p>}
        </div>

        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Cash Flow</h3>
            <div className="flex gap-1">
              {(['weekly', 'monthly'] as Granularity[]).map((g) => (
                <button key={g} onClick={() => setGranularity(g)} className="px-2 py-1 rounded text-xs" style={{ background: granularity === g ? theme.primary : theme.surfaceHover, color: granularity === g ? theme.bg : theme.textMuted }}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          {cashflow.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={cashflow}>
                <XAxis dataKey="period" tick={{ fill: theme.textMuted, fontSize: 11 }} />
                <YAxis tick={{ fill: theme.textMuted, fontSize: 11 }} tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} />
                <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: theme.surface, border: `1px solid ${theme.border}`, color: theme.text }} />
                <Legend />
                <Bar dataKey="income" fill={theme.positive} name="Income" />
                <Bar dataKey="expenses" fill={theme.negative} name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          ) : <p className="text-center py-12" style={{ color: theme.textFaint }}>No data</p>}
        </div>
      </div>
      )}

      {cashflow.length > 1 && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <h3 className="font-semibold mb-4">Income vs Expenses</h3>
          <ResponsiveContainer width="100%" height={250}>
            <AreaChart data={cashflow}>
              <XAxis dataKey="period" tick={{ fill: theme.textMuted, fontSize: 11 }} />
              <YAxis tick={{ fill: theme.textMuted, fontSize: 11 }} tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} />
              <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: theme.surface, border: `1px solid ${theme.border}`, color: theme.text }} />
              <Area type="monotone" dataKey="income" stroke={theme.positive} fill={`${theme.positive}30`} name="Income" />
              <Area type="monotone" dataKey="expenses" stroke={theme.negative} fill={`${theme.negative}30`} name="Expenses" />
              <Legend />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {expenses.length > 0 && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <h3 className="font-semibold mb-4">Top Spending Categories</h3>
          <ResponsiveContainer width="100%" height={Math.min(expenses.length * 35 + 20, 350)}>
            <BarChart data={expenses.slice(0, 10)} layout="vertical">
              <XAxis type="number" tick={{ fill: theme.textMuted, fontSize: 11 }} tickFormatter={(v) => v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : `${v}`} />
              <YAxis type="category" dataKey="category" tick={{ fill: theme.textMuted, fontSize: 11 }} width={120} />
              <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: theme.surface, border: `1px solid ${theme.border}`, color: theme.text }} />
              <Bar dataKey="total" fill={theme.negative} radius={[0, 4, 4, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {dailySpending.length > 0 && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <h3 className="font-semibold mb-4">Daily Spending (90 days)</h3>
          <div className="flex flex-wrap gap-[3px]">
            {(() => {
              const max = Math.max(...dailySpending.map(d => d.total));
              const dayMap = new Map(dailySpending.map(d => [d.date, d.total]));
              const cells = [];
              const now = new Date();
              for (let i = 89; i >= 0; i--) {
                const d = new Date(now);
                d.setDate(d.getDate() - i);
                const key = d.toISOString().slice(0, 10);
                const val = dayMap.get(key) || 0;
                const intensity = max > 0 ? val / max : 0;
                const opacity = val === 0 ? 0.05 : 0.15 + intensity * 0.85;
                cells.push(
                  <div key={key} title={`${key}: ${fmt(val)}`}
                    className="w-3 h-3 rounded-sm"
                    style={{ background: theme.negative, opacity }} />
                );
              }
              return cells;
            })()}
          </div>
          <div className="flex justify-between mt-2 text-xs" style={{ color: theme.textFaint }}>
            <span>90 days ago</span><span>Today</span>
          </div>
        </div>
      )}

      {trends.length > 0 && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <h3 className="font-semibold mb-3">Spending Trends (vs Last Month)</h3>
          <div className="space-y-1">
            {trends.slice(0, 8).map((t) => (
              <div key={t.categoryId} className="flex items-center justify-between text-sm py-1">
                <span>{t.category}</span>
                <div className="flex items-center gap-3">
                  <span style={{ color: theme.textMuted }}>{fmt(t.current)}</span>
                  <span className="text-xs font-semibold" style={{ color: t.change > 0 ? theme.negative : t.change < 0 ? theme.positive : theme.textFaint }}>
                    {t.change > 0 ? '↑' : t.change < 0 ? '↓' : '='}{Math.abs(t.change)}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {widgets.includes('networth') && networth.length > 1 && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <h3 className="font-semibold mb-4">Net Worth Over Time</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={networth}>
              <XAxis dataKey="period" tick={{ fill: theme.textMuted, fontSize: 11 }} />
              <YAxis tick={{ fill: theme.textMuted, fontSize: 11 }} tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} />
              <Tooltip formatter={(v: number) => fmt(v)} contentStyle={{ background: theme.surface, border: `1px solid ${theme.border}`, color: theme.text }} />
              <Line type="monotone" dataKey="balance" stroke={theme.primary} strokeWidth={2} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {savingsRate.length > 1 && (
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <h3 className="font-semibold mb-4">Savings Rate</h3>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={savingsRate.slice(-12)}>
              <XAxis dataKey="period" tick={{ fill: theme.textMuted, fontSize: 11 }} />
              <YAxis tick={{ fill: theme.textMuted, fontSize: 11 }} tickFormatter={(v) => `${v}%`} />
              <Tooltip formatter={(v: number, name: string) => name === 'rate' ? `${v}%` : fmt(v)} contentStyle={{ background: theme.surface, border: `1px solid ${theme.border}`, color: theme.text }} />
              <Bar dataKey="rate" fill={theme.primary} name="rate" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {widgets.includes('recent') && (
      <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <h3 className="font-semibold mb-4">Recent Transactions</h3>
        <div className="space-y-2">
          {recent.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-2" style={{ borderBottom: `1px solid ${theme.border}` }}>
              <div>
                <p className="text-sm">{t.note || t.category?.name}</p>
                <p className="text-xs" style={{ color: theme.textFaint }}>
                  <span style={{ color: theme.accent[t.account?.color % theme.accent.length] || theme.textMuted }}>{t.account?.name}</span> · {formatDate(t.date)}
                </p>
              </div>
              <p className="font-semibold" style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}>{fmt(t.amount)}</p>
            </div>
          ))}
        </div>
      </div>
      )}
    </div>
  );
}
