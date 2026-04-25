import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatRupiah, formatDate } from '../lib/utils';
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Legend } from 'recharts';

const COLORS = ['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316', '#84cc16', '#6366f1'];

type Granularity = 'weekly' | 'monthly';
type Period = 'month' | 'quarter' | 'year' | 'all';

function getPeriodDates(period: Period) {
  const now = new Date();
  const end = now.toISOString().slice(0, 10);
  if (period === 'all') return {};
  const start = new Date(now);
  if (period === 'month') start.setMonth(start.getMonth() - 1);
  else if (period === 'quarter') start.setMonth(start.getMonth() - 3);
  else start.setFullYear(start.getFullYear() - 1);
  return { startDate: start.toISOString().slice(0, 10), endDate: end };
}

export default function Dashboard() {
  const [balances, setBalances] = useState<any[]>([]);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [cashflow, setCashflow] = useState<any[]>([]);
  const [recent, setRecent] = useState<any[]>([]);
  const [summary, setSummary] = useState({ income: 0, expenses: 0, net: 0 });
  const [granularity, setGranularity] = useState<Granularity>('monthly');
  const [period, setPeriod] = useState<Period>('year');

  useEffect(() => {
    api.getBalances().then(setBalances);
    api.getRecent(10).then(setRecent);
  }, []);

  useEffect(() => {
    const params = { ...getPeriodDates(period), granularity };
    api.getExpenseStructure(params as any).then(setExpenses);
    api.getCashflow(params as any).then(setCashflow);
    api.getSummary(params as any).then(setSummary);
  }, [period, granularity]);

  const totalBalance = balances.reduce((s, a) => s + a.balance, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Dashboard</h2>
        <div className="flex gap-2">
          {(['month', 'quarter', 'year', 'all'] as Period[]).map((p) => (
            <button key={p} onClick={() => setPeriod(p)} className={`px-3 py-1 rounded text-sm ${period === p ? 'bg-blue-600' : 'bg-gray-800 hover:bg-gray-700'}`}>
              {p === 'all' ? 'All' : p.charAt(0).toUpperCase() + p.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Balance cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800 col-span-2 md:col-span-4">
          <p className="text-gray-400 text-sm">Total Balance</p>
          <p className={`text-3xl font-bold ${totalBalance >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatRupiah(totalBalance)}</p>
        </div>
        {balances.map((a) => (
          <div key={a.id} className="bg-gray-900 rounded-xl p-4 border border-gray-800">
            <p className="text-gray-400 text-xs truncate">{a.name}</p>
            <p className={`text-lg font-semibold ${a.balance >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatRupiah(a.balance)}</p>
          </div>
        ))}
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-3">
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
          <p className="text-gray-400 text-sm">Income</p>
          <p className="text-xl font-bold text-green-400">{formatRupiah(summary.income)}</p>
        </div>
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
          <p className="text-gray-400 text-sm">Expenses</p>
          <p className="text-xl font-bold text-red-400">{formatRupiah(summary.expenses)}</p>
        </div>
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
          <p className="text-gray-400 text-sm">Net</p>
          <p className={`text-xl font-bold ${summary.net >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatRupiah(summary.net)}</p>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Expense structure pie */}
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
          <h3 className="font-semibold mb-4">Expense Structure</h3>
          {expenses.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie data={expenses.slice(0, 10)} dataKey="total" nameKey="category" cx="50%" cy="50%" outerRadius={100} label={({ category, percent }) => `${category} ${(percent * 100).toFixed(0)}%`}>
                  {expenses.slice(0, 10).map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatRupiah(v)} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No data</p>
          )}
        </div>

        {/* Cash flow bar */}
        <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold">Cash Flow</h3>
            <div className="flex gap-1">
              {(['weekly', 'monthly'] as Granularity[]).map((g) => (
                <button key={g} onClick={() => setGranularity(g)} className={`px-2 py-1 rounded text-xs ${granularity === g ? 'bg-blue-600' : 'bg-gray-800'}`}>
                  {g}
                </button>
              ))}
            </div>
          </div>
          {cashflow.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={cashflow}>
                <XAxis dataKey="period" tick={{ fill: '#9ca3af', fontSize: 11 }} />
                <YAxis tick={{ fill: '#9ca3af', fontSize: 11 }} tickFormatter={(v) => `${(v / 1e6).toFixed(0)}M`} />
                <Tooltip formatter={(v: number) => formatRupiah(v)} />
                <Legend />
                <Bar dataKey="income" fill="#10b981" name="Income" />
                <Bar dataKey="expenses" fill="#ef4444" name="Expenses" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p className="text-gray-500 text-center py-12">No data</p>
          )}
        </div>
      </div>

      {/* Recent transactions */}
      <div className="bg-gray-900 rounded-xl p-4 border border-gray-800">
        <h3 className="font-semibold mb-4">Recent Transactions</h3>
        <div className="space-y-2">
          {recent.map((t) => (
            <div key={t.id} className="flex items-center justify-between py-2 border-b border-gray-800 last:border-0">
              <div>
                <p className="text-sm">{t.note || t.category?.name}</p>
                <p className="text-xs text-gray-500">{t.account?.name} · {formatDate(t.date)}</p>
              </div>
              <p className={`font-semibold ${t.amount >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatRupiah(t.amount)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
