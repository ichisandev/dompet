import { useEffect, useRef, useState } from 'react';
import { api } from '../lib/api';
import { formatDate } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { LedgerStamp, PageHeader } from '../components/ui';
import { Eye, EyeOff, ChevronUp, ChevronDown } from 'lucide-react';
import {
  BarChart,
  Bar,
  AreaChart,
  Area,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';

type Granularity = 'weekly' | 'monthly';
type Period = 'week' | 'month' | 'quarter' | 'year' | 'all' | 'custom';
type CashflowView = 'bars' | 'trend';

const PERIOD_LABELS: Record<Period, string> = {
  week: 'Week',
  month: 'Month',
  quarter: 'Quarter',
  year: 'Year',
  all: 'All',
  custom: 'Custom',
};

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
  const { format: fmt, formatCompact } = useCurrency();
  const [balances, setBalances] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [cashflow, setCashflow] = useState<any[]>([]);
  const [recent, setRecent] = useState<any[]>([]);
  const [summary, setSummary] = useState({ income: 0, expenses: 0, net: 0 });
  const [networth, setNetworth] = useState<any[]>([]);
  const [widgets, setWidgets] = useState<string[]>([
    'summary',
    'accounts',
    'expenses',
    'cashflow',
    'networth',
    'recent',
  ]);
  const [trends, setTrends] = useState<any[]>([]);
  const [savingsRate, setSavingsRate] = useState<any[]>([]);
  const [dailySpending, setDailySpending] = useState<any[]>([]);
  const [granularity, setGranularity] = useState<Granularity>('monthly');
  const [cashflowView, setCashflowView] = useState<CashflowView>('bars');
  const [period, setPeriod] = useState<Period>('month');
  const [cycleDay, setCycleDay] = useState<number | null>(null);
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');
  const skipInitialRefetch = useRef(true);

  useEffect(() => {
    api
      .getDashboardAll()
      .then((d) => {
        setBalances(d.balances);
        setRecent(d.recent);
        setNetworth(d.networth);
        setExpenses(d.expenseStructure);
        setCashflow(d.cashflow);
        setSummary(d.summary);
        setDailySpending(d.dailySpending);
        setCycleDay(d.cycleStartDay);
      })
      .catch(() => setCycleDay(1));
    api.getTrends().then(setTrends).catch(() => {});
    api.getSavingsRate().then(setSavingsRate).catch(() => {});
    api
      .getDashboardWidgets()
      .then((r) => setWidgets(r.widgets))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (cycleDay === null) return;
    if (skipInitialRefetch.current) {
      skipInitialRefetch.current = false;
      if (period === 'month' && granularity === 'monthly') return;
    }
    const params =
      period === 'custom'
        ? {
            ...(customStart && { startDate: customStart }),
            ...(customEnd && { endDate: customEnd }),
            granularity,
          }
        : { ...getPeriodDates(period, cycleDay || 1), granularity };
    api.getExpenseStructure(params as any).then(setExpenses);
    api.getCashflow(params as any).then(setCashflow);
    api.getSummary(params as any).then(setSummary);
  }, [period, granularity, cycleDay, customStart, customEnd]);

  const visibleAccounts = balances.filter((a) => !a.hidden);
  const totalBalance = visibleAccounts.reduce(
    (s, a) => s + (a.convertedBalance ?? a.balance),
    0
  );
  const savingsPct =
    summary.income > 0 ? Math.round((summary.net / summary.income) * 100) : null;
  const totalExpenseBreakdown = expenses.reduce((s, e) => s + (e.total || 0), 0);
  const maxExpense = expenses[0]?.total || 1;

  const activeRange =
    cycleDay !== null && period !== 'custom' && period !== 'all'
      ? getPeriodDates(period, cycleDay || 1)
      : null;

  const cycleSubtitle =
    period === 'month' && cycleDay !== null && activeRange?.startDate
      ? `Cycle from day ${cycleDay} · ${activeRange.startDate} to ${activeRange.endDate}`
      : period === 'all'
        ? 'All recorded ledger history'
        : activeRange?.startDate
          ? `${activeRange.startDate} to ${activeRange.endDate}`
          : 'Custom date range';

  const moveAccount = async (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= balances.length) return;
    const next = [...balances];
    [next[idx], next[target]] = [next[target], next[idx]];
    setBalances(next);
    await api.reorderAccounts(next.map((a: any) => a.id));
  };

  const toggleHidden = async (a: any) => {
    await api.updateAccount(a.id, { hidden: !a.hidden });
    api.getBalances().then(setBalances);
    const params =
      period === 'custom'
        ? {
            ...(customStart && { startDate: customStart }),
            ...(customEnd && { endDate: customEnd }),
            granularity,
          }
        : { ...getPeriodDates(period, cycleDay || 1), granularity };
    api.getExpenseStructure(params as any).then(setExpenses);
    api.getCashflow(params as any).then(setCashflow);
    api.getSummary(params as any).then(setSummary);
    api.getRecent(10).then(setRecent);
  };

  const tooltipStyle = {
    background: theme.surface,
    border: `1px solid ${theme.border}`,
    borderRadius: 8,
    color: theme.text,
    fontFamily: 'var(--font-mono)',
    fontSize: 12,
    boxShadow: theme.isLight ? '0 8px 24px rgba(0,0,0,0.08)' : '0 8px 24px rgba(0,0,0,0.45)',
  };

  const axisTick = {
    fill: theme.textFaint,
    fontSize: 11,
    fontFamily: 'Geist Mono, monospace',
  };

  const periodCaption = period === 'month' ? 'This cycle' : PERIOD_LABELS[period];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Dashboard"
        subtitle={cycleSubtitle}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div
              className="inline-flex items-center p-1 rounded-[10px] gap-0.5"
              style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
            >
              {(['week', 'month', 'quarter', 'year', 'all', 'custom'] as Period[]).map((p) => {
                const active = period === p;
                return (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPeriod(p)}
                    className="h-7 px-3 rounded-[6px] text-[13px] cursor-pointer transition-colors"
                    style={{
                      background: active ? theme.surfaceHover : 'transparent',
                      color: active ? theme.text : theme.textMuted,
                      fontWeight: active ? 500 : 400,
                      border: `1px solid ${active ? theme.border : 'transparent'}`,
                    }}
                  >
                    {PERIOD_LABELS[p]}
                  </button>
                );
              })}
            </div>
            {period === 'custom' && (
              <div className="flex items-center gap-2">
                <input
                  type="date"
                  value={customStart}
                  onChange={(e) => setCustomStart(e.target.value)}
                  className="ui-input num text-xs"
                  style={{ height: 32, padding: '0 8px' }}
                />
                <span className="text-xs" style={{ color: theme.textFaint }}>
                  to
                </span>
                <input
                  type="date"
                  value={customEnd}
                  onChange={(e) => setCustomEnd(e.target.value)}
                  className="ui-input num text-xs"
                  style={{ height: 32, padding: '0 8px' }}
                />
              </div>
            )}
          </div>
        }
      />

      {/* Compact Stat Strip — numbers only, uniform height */}
      {(widgets.includes('summary') || widgets.includes('accounts')) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="ui-card flex flex-col justify-between gap-3">
            <span className="text-[13px]" style={{ color: theme.textMuted }}>
              Total balance
            </span>
            <p
              className="text-[26px] leading-none font-medium num truncate"
              style={{ color: totalBalance >= 0 ? theme.text : theme.negative }}
            >
              {fmt(totalBalance)}
            </p>
            <span className="text-xs num" style={{ color: theme.textFaint }}>
              {visibleAccounts.length} active account{visibleAccounts.length === 1 ? '' : 's'}
            </span>
          </div>

          <div className="ui-card flex flex-col justify-between gap-3">
            <span className="text-[13px]" style={{ color: theme.textMuted }}>
              Income
            </span>
            <p
              className="text-[26px] leading-none font-medium num truncate"
              style={{ color: theme.positive }}
            >
              {fmt(summary.income)}
            </p>
            <span className="text-xs" style={{ color: theme.textFaint }}>
              {periodCaption}
            </span>
          </div>

          <div className="ui-card flex flex-col justify-between gap-3">
            <span className="text-[13px]" style={{ color: theme.textMuted }}>
              Expenses
            </span>
            <p
              className="text-[26px] leading-none font-medium num truncate"
              style={{ color: theme.negative }}
            >
              {fmt(summary.expenses)}
            </p>
            <span className="text-xs" style={{ color: theme.textFaint }}>
              {periodCaption}
            </span>
          </div>

          <div className="ui-card flex flex-col justify-between gap-3">
            <span className="text-[13px]" style={{ color: theme.textMuted }}>
              Net flow
            </span>
            <p
              className="text-[26px] leading-none font-medium num truncate"
              style={{ color: summary.net >= 0 ? theme.positive : theme.negative }}
            >
              {summary.net > 0 ? `+${fmt(summary.net)}` : fmt(summary.net)}
            </p>
            <span className="text-xs num" style={{ color: theme.textFaint }}>
              {savingsPct !== null ? `${savingsPct}% of income saved` : 'Inflows minus outflows'}
            </span>
          </div>
        </div>
      )}

      {/* Moment 1: Tactile Account Strip (Neutral Graphite + Bullion Gold Material) */}
      {widgets.includes('accounts') && balances.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {balances.map((a, idx) => {
            const c = theme.accent[a.color % theme.accent.length];
            const isGold = a.assetType === 'gold';
            return (
              <div
                key={a.id}
                className="rounded-[12px] p-4 flex flex-col justify-between gap-3 transition-colors"
                style={{
                  background: isGold
                    ? `linear-gradient(135deg, rgba(212, 160, 84, 0.12) 0%, rgba(212, 160, 84, 0.02) 100%), ${theme.surface}`
                    : theme.surface,
                  border: isGold
                    ? '1px solid rgba(212, 160, 84, 0.24)'
                    : `1px solid ${theme.border}`,
                  opacity: a.hidden ? 0.45 : 1,
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <LedgerStamp color={c} gold={isGold} />
                    <span className="text-[13px] truncate" style={{ color: theme.textMuted }}>
                      {a.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => moveAccount(idx, -1)}
                      className="ui-icon-btn"
                      aria-label={`Move ${a.name} up`}
                    >
                      <ChevronUp size={14} strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveAccount(idx, 1)}
                      className="ui-icon-btn"
                      aria-label={`Move ${a.name} down`}
                    >
                      <ChevronDown size={14} strokeWidth={1.5} />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleHidden(a)}
                      className="ui-icon-btn"
                      title={a.hidden ? 'Show account' : 'Hide account'}
                      aria-label={a.hidden ? `Show ${a.name}` : `Hide ${a.name}`}
                    >
                      {a.hidden ? (
                        <EyeOff size={15} strokeWidth={1.5} />
                      ) : (
                        <Eye size={15} strokeWidth={1.5} />
                      )}
                    </button>
                  </div>
                </div>
                <div className="flex items-baseline justify-between gap-2">
                  <p
                    className="text-[18px] leading-none font-medium num truncate"
                    style={{ color: theme.text }}
                  >
                    {a.hidden ? '••••••' : fmt(a.balance)}
                  </p>
                  {!a.hidden && a.grams != null ? (
                    <span className="text-xs num shrink-0" style={{ color: theme.primary }}>
                      {a.grams} g · Antam
                    </span>
                  ) : (
                    <span className="text-xs num shrink-0" style={{ color: theme.textFaint }}>
                      {a.currency || 'IDR'}
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Moment 2: Primary Cash Flow Stage (2/3) + Ranked Category Breakdown (1/3) */}
      {(widgets.includes('expenses') || widgets.includes('cashflow')) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-8 ui-card flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
              <div>
                <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
                  Cash flow
                </h2>
                <div className="flex items-center gap-4 mt-1 text-xs" style={{ color: theme.textFaint }}>
                  <span className="inline-flex items-center gap-1.5">
                    <LedgerStamp color={theme.positive} size={6} />
                    Income
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <LedgerStamp color={theme.negative} size={6} />
                    Expenses
                  </span>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <div
                  className="inline-flex p-0.5 rounded-[8px] gap-0.5"
                  style={{ background: theme.bg, border: `1px solid ${theme.border}` }}
                >
                  {(['bars', 'trend'] as CashflowView[]).map((v) => {
                    const active = cashflowView === v;
                    return (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setCashflowView(v)}
                        className="h-7 px-2.5 rounded-[6px] text-xs cursor-pointer transition-colors"
                        style={{
                          background: active ? theme.surfaceHover : 'transparent',
                          color: active ? theme.text : theme.textMuted,
                          fontWeight: active ? 500 : 400,
                        }}
                      >
                        {v === 'bars' ? 'Bars' : 'Trend'}
                      </button>
                    );
                  })}
                </div>
                <div
                  className="inline-flex p-0.5 rounded-[8px] gap-0.5"
                  style={{ background: theme.bg, border: `1px solid ${theme.border}` }}
                >
                  {(['weekly', 'monthly'] as Granularity[]).map((g) => {
                    const active = granularity === g;
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setGranularity(g)}
                        className="h-7 px-2.5 rounded-[6px] text-xs cursor-pointer transition-colors"
                        style={{
                          background: active ? theme.surfaceHover : 'transparent',
                          color: active ? theme.text : theme.textMuted,
                          fontWeight: active ? 500 : 400,
                        }}
                      >
                        {g === 'weekly' ? 'Weekly' : 'Monthly'}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {cashflow.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                {cashflowView === 'bars' ? (
                  <BarChart data={cashflow} barGap={4}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={theme.border}
                    />
                    <XAxis
                      dataKey="period"
                      axisLine={false}
                      tickLine={false}
                      tick={axisTick}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={56}
                      tick={axisTick}
                      tickFormatter={formatCompact}
                    />
                    <Tooltip
                      cursor={{ fill: theme.surfaceHover, opacity: 0.5 }}
                      formatter={(v: number) => fmt(v)}
                      contentStyle={tooltipStyle}
                      itemStyle={{ color: theme.text }}
                      labelStyle={{ color: theme.textMuted, marginBottom: 4 }}
                    />
                    <Bar
                      dataKey="income"
                      fill={theme.positive}
                      name="Income"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={24}
                    />
                    <Bar
                      dataKey="expenses"
                      fill={theme.negative}
                      name="Expenses"
                      radius={[3, 3, 0, 0]}
                      maxBarSize={24}
                    />
                  </BarChart>
                ) : (
                  <AreaChart data={cashflow}>
                    <defs>
                      <linearGradient id="cashflowIncomeGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={theme.positive} stopOpacity={0.22} />
                        <stop offset="100%" stopColor={theme.positive} stopOpacity={0} />
                      </linearGradient>
                      <linearGradient id="cashflowExpenseGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={theme.negative} stopOpacity={0.2} />
                        <stop offset="100%" stopColor={theme.negative} stopOpacity={0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke={theme.border}
                    />
                    <XAxis
                      dataKey="period"
                      axisLine={false}
                      tickLine={false}
                      tick={axisTick}
                      dy={6}
                    />
                    <YAxis
                      axisLine={false}
                      tickLine={false}
                      width={56}
                      tick={axisTick}
                      tickFormatter={formatCompact}
                    />
                    <Tooltip
                      formatter={(v: number) => fmt(v)}
                      contentStyle={tooltipStyle}
                      itemStyle={{ color: theme.text }}
                      labelStyle={{ color: theme.textMuted, marginBottom: 4 }}
                    />
                    <Area
                      type="monotone"
                      dataKey="income"
                      stroke={theme.positive}
                      strokeWidth={1.75}
                      fill="url(#cashflowIncomeGrad)"
                      name="Income"
                    />
                    <Area
                      type="monotone"
                      dataKey="expenses"
                      stroke={theme.negative}
                      strokeWidth={1.75}
                      fill="url(#cashflowExpenseGrad)"
                      name="Expenses"
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            ) : (
              <div className="flex-1 flex items-center justify-center min-h-[320px]">
                <p className="text-sm" style={{ color: theme.textFaint }}>
                  No cash flow data in this period
                </p>
              </div>
            )}
          </div>

          {/* Ranked Category Breakdown (replaces rainbow pie + duplicate horizontal bar) */}
          <div className="lg:col-span-4 ui-card flex flex-col">
            <div className="flex items-baseline justify-between gap-2 mb-5">
              <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
                Spending by category
              </h2>
              {totalExpenseBreakdown > 0 && (
                <span className="text-xs num" style={{ color: theme.textFaint }}>
                  {fmt(totalExpenseBreakdown)}
                </span>
              )}
            </div>
            {expenses.length > 0 ? (
              <div className="space-y-3.5">
                {expenses.slice(0, 8).map((item, i) => {
                  const share =
                    totalExpenseBreakdown > 0
                      ? Math.round((item.total / totalExpenseBreakdown) * 100)
                      : 0;
                  const ratio = maxExpense > 0 ? Math.min(item.total / maxExpense, 1) : 0;
                  const stampColor = theme.accent[i % theme.accent.length];
                  return (
                    <div key={item.category} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-2 text-[13px]">
                        <div className="flex items-center gap-2 min-w-0">
                          <LedgerStamp color={stampColor} />
                          <span className="truncate" style={{ color: theme.text }}>
                            {item.category}
                          </span>
                        </div>
                        <div className="flex items-center gap-2.5 shrink-0 num">
                          <span className="text-xs" style={{ color: theme.textFaint }}>
                            {share}%
                          </span>
                          <span style={{ color: theme.textMuted }}>{fmt(item.total)}</span>
                        </div>
                      </div>
                      <div className="ui-progress-track" style={{ height: 4 }}>
                        <div
                          className="ui-progress-fill"
                          style={{
                            transform: `scaleX(${ratio})`,
                            backgroundColor: i === 0 ? theme.primary : theme.textFaint,
                            opacity: i === 0 ? 1 : 0.45,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center min-h-[240px]">
                <p className="text-sm" style={{ color: theme.textFaint }}>
                  No expenses in this period
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Secondary Insights Row 1: Net worth (8 cols) + Monthly savings rate list (4 cols) */}
      {((widgets.includes('networth') && networth.length > 1) || savingsRate.length > 1) && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {widgets.includes('networth') && networth.length > 1 && (
            <div
              className={`${savingsRate.length > 1 ? 'lg:col-span-8' : 'lg:col-span-12'} ui-card`}
            >
              <div className="flex items-baseline justify-between mb-4">
                <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
                  Net worth
                </h2>
                <span className="text-xs num" style={{ color: theme.textFaint }}>
                  {networth.length} periods
                </span>
              </div>
              <ResponsiveContainer width="100%" height={240}>
                <AreaChart data={networth}>
                  <defs>
                    <linearGradient id="networthGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={theme.primary} stopOpacity={0.18} />
                      <stop offset="100%" stopColor={theme.primary} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke={theme.border}
                  />
                  <XAxis
                    dataKey="period"
                    axisLine={false}
                    tickLine={false}
                    tick={axisTick}
                    dy={6}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    width={56}
                    tick={axisTick}
                    tickFormatter={formatCompact}
                  />
                  <Tooltip
                    formatter={(v: number) => fmt(v)}
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: theme.text }}
                    labelStyle={{ color: theme.textMuted, marginBottom: 4 }}
                  />
                  <Area
                    type="monotone"
                    dataKey="balance"
                    name="Net worth"
                    stroke={theme.primary}
                    strokeWidth={1.75}
                    fill="url(#networthGrad)"
                    dot={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}

          {savingsRate.length > 1 && (
            <div
              className={`${widgets.includes('networth') && networth.length > 1 ? 'lg:col-span-4' : 'lg:col-span-12'} ui-card`}
            >
              <h2 className="text-[15px] font-medium mb-4" style={{ color: theme.text }}>
                Savings rate
              </h2>
              <div className="space-y-2.5">
                {savingsRate.slice(-8).map((row) => {
                  const rate = Number(row.rate) || 0;
                  const clamped = Math.min(Math.abs(rate), 100) / 100;
                  return (
                    <div key={row.period} className="flex items-center gap-3 text-[13px]">
                      <span className="w-16 text-xs num shrink-0" style={{ color: theme.textFaint }}>
                        {row.period}
                      </span>
                      <div className="ui-progress-track flex-1" style={{ height: 4 }}>
                        <div
                          className="ui-progress-fill"
                          style={{
                            transform: `scaleX(${clamped})`,
                            backgroundColor: rate >= 0 ? theme.primary : theme.negative,
                          }}
                        />
                      </div>
                      <span
                        className="w-12 text-right text-xs num shrink-0"
                        style={{ color: rate >= 0 ? theme.text : theme.negative }}
                      >
                        {rate}%
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Secondary Insights Row 2: Daily activity & Category changes (5 cols) + Recent transactions (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {(dailySpending.length > 0 || trends.length > 0) && (
          <div
            className={`${widgets.includes('recent') ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-4`}
          >
            {dailySpending.length > 0 && (
              <div className="ui-card">
                <div className="flex items-baseline justify-between mb-4">
                  <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
                    Daily spending
                  </h2>
                  <span className="text-xs num" style={{ color: theme.textFaint }}>
                    Last 90 days
                  </span>
                </div>
                <div className="flex flex-wrap gap-1">
                  {(() => {
                    const max = Math.max(...dailySpending.map((d) => d.total), 1);
                    const dayMap = new Map(dailySpending.map((d) => [d.date, d.total]));
                    const cells = [];
                    const now = new Date();
                    for (let i = 89; i >= 0; i--) {
                      const d = new Date(now);
                      d.setDate(d.getDate() - i);
                      const key = toLocalDate(d);
                      const val = dayMap.get(key) || 0;
                      const intensity = val / max;
                      cells.push(
                        <div
                          key={key}
                          title={`${key}: ${fmt(val)}`}
                          className="w-3 h-3 rounded-[2px]"
                          style={{
                            background: val === 0 ? theme.surfaceHover : theme.primary,
                            opacity: val === 0 ? 1 : 0.24 + intensity * 0.76,
                          }}
                        />
                      );
                    }
                    return cells;
                  })()}
                </div>
                <div
                  className="flex justify-between mt-3 text-xs num"
                  style={{ color: theme.textFaint }}
                >
                  <span>90 days ago</span>
                  <span>Today</span>
                </div>
              </div>
            )}

            {trends.length > 0 && (
              <div className="ui-card">
                <h2 className="text-[15px] font-medium mb-3" style={{ color: theme.text }}>
                  Spending vs last month
                </h2>
                <div className="divide-y" style={{ borderColor: theme.border }}>
                  {trends.slice(0, 6).map((t) => (
                    <div
                      key={t.categoryId}
                      className="flex items-center justify-between h-9 text-[13px]"
                      style={{ borderColor: theme.border }}
                    >
                      <span className="truncate pr-2" style={{ color: theme.text }}>
                        {t.category}
                      </span>
                      <div className="flex items-center gap-3 shrink-0 num">
                        <span style={{ color: theme.textMuted }}>{fmt(t.current)}</span>
                        <span
                          className="text-xs w-24 text-right"
                          style={{
                            color:
                              t.change > 0
                                ? theme.negative
                                : t.change < 0
                                  ? theme.positive
                                  : theme.textFaint,
                          }}
                        >
                          {t.change > 0 ? `+${t.change}%` : `${t.change}%`} vs last mo
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {widgets.includes('recent') && (
          <div
            className={`${dailySpending.length > 0 || trends.length > 0 ? 'lg:col-span-7' : 'lg:col-span-12'} ui-card`}
          >
            <div className="flex items-baseline justify-between mb-3">
              <h2 className="text-[15px] font-medium" style={{ color: theme.text }}>
                Recent transactions
              </h2>
              <span className="text-xs num" style={{ color: theme.textFaint }}>
                {recent.length} entries
              </span>
            </div>
            {recent.length > 0 ? (
              <div>
                {recent.map((t, idx) => {
                  const accColor =
                    theme.accent[(t.account?.color ?? 0) % theme.accent.length] || theme.textFaint;
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-4 py-2.5"
                      style={{
                        borderBottom: idx < recent.length - 1 ? `1px solid ${theme.border}` : 'none',
                      }}
                    >
                      <div className="min-w-0">
                        <p className="text-sm truncate" style={{ color: theme.text }}>
                          {t.note || t.category?.name}
                        </p>
                        <p
                          className="text-xs flex items-center gap-1.5 mt-0.5"
                          style={{ color: theme.textFaint }}
                        >
                          <LedgerStamp color={accColor} />
                          <span className="truncate">{t.account?.name}</span>
                          <span>·</span>
                          <span className="num">{formatDate(t.date)}</span>
                        </p>
                      </div>
                      <p
                        className="text-sm font-medium num shrink-0"
                        style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}
                      >
                        {t.amount > 0 ? `+${fmt(t.amount)}` : fmt(t.amount)}
                      </p>
                    </div>
                  );
                })}
              </div>
            ) : (
              <p className="text-sm py-8 text-center" style={{ color: theme.textFaint }}>
                No recent transactions
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
