import { useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';
import { formatRupiah, formatDate, toInputDate } from '../lib/utils';

export default function Transactions() {
  const [data, setData] = useState<{ data: any[]; total: number; page: number; totalPages: number }>({ data: [], total: 0, page: 1, totalPages: 1 });
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [labels, setLabels] = useState<any[]>([]);
  const [filters, setFilters] = useState<Record<string, string>>({ page: '1', limit: '30' });
  const [editing, setEditing] = useState<any | null>(null);
  const [showForm, setShowForm] = useState(false);

  useEffect(() => {
    api.getAccounts().then(setAccounts);
    api.getCategories().then(setCategories);
    api.getLabels().then(setLabels);
  }, []);

  const load = useCallback(() => {
    const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.getTransactions(clean).then(setData);
  }, [filters]);

  useEffect(() => { load(); }, [load]);

  const setFilter = (k: string, v: string) => setFilters((f) => ({ ...f, [k]: v, page: '1' }));

  const handleSave = async (form: any) => {
    if (editing?.id) await api.updateTransaction(editing.id, form);
    else await api.createTransaction(form);
    setShowForm(false);
    setEditing(null);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this transaction?')) return;
    await api.deleteTransaction(id);
    load();
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Transactions</h2>
        <button onClick={() => { setEditing(null); setShowForm(true); }} className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg text-sm">+ Add</button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <select value={filters.accountId || ''} onChange={(e) => setFilter('accountId', e.target.value)} className="bg-gray-800 rounded px-3 py-1.5 text-sm border border-gray-700">
          <option value="">All Accounts</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select value={filters.categoryId || ''} onChange={(e) => setFilter('categoryId', e.target.value)} className="bg-gray-800 rounded px-3 py-1.5 text-sm border border-gray-700">
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filters.type || ''} onChange={(e) => setFilter('type', e.target.value)} className="bg-gray-800 rounded px-3 py-1.5 text-sm border border-gray-700">
          <option value="">All Types</option>
          <option value="Income">Income</option>
          <option value="Expenses">Expenses</option>
        </select>
        <input type="date" value={filters.startDate || ''} onChange={(e) => setFilter('startDate', e.target.value)} className="bg-gray-800 rounded px-3 py-1.5 text-sm border border-gray-700" />
        <input type="date" value={filters.endDate || ''} onChange={(e) => setFilter('endDate', e.target.value)} className="bg-gray-800 rounded px-3 py-1.5 text-sm border border-gray-700" />
        <input type="text" placeholder="Search notes..." value={filters.search || ''} onChange={(e) => setFilter('search', e.target.value)} className="bg-gray-800 rounded px-3 py-1.5 text-sm border border-gray-700" />
      </div>

      {/* Table */}
      <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-800 text-gray-400 text-left">
              <th className="p-3">Date</th>
              <th className="p-3">Account</th>
              <th className="p-3">Category</th>
              <th className="p-3">Note</th>
              <th className="p-3">Labels</th>
              <th className="p-3 text-right">Amount</th>
              <th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {data.data.map((t) => (
              <tr key={t.id} className="border-b border-gray-800/50 hover:bg-gray-800/50 cursor-pointer" onClick={() => { setEditing(t); setShowForm(true); }}>
                <td className="p-3 text-gray-400">{formatDate(t.date)}</td>
                <td className="p-3">{t.account?.name}</td>
                <td className="p-3">{t.category?.name}</td>
                <td className="p-3 text-gray-300 max-w-xs truncate">{t.note}</td>
                <td className="p-3">{t.labels?.map((tl: any) => <span key={tl.labelId} className="bg-gray-700 text-xs px-2 py-0.5 rounded mr-1">{tl.label?.name}</span>)}</td>
                <td className={`p-3 text-right font-semibold ${t.amount >= 0 ? 'text-green-400' : 'text-red-400'}`}>{formatRupiah(t.amount)}</td>
                <td className="p-3">
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(t.id); }} className="text-red-500 hover:text-red-400 text-xs">✕</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-gray-400">
        <span>{data.total} transactions</span>
        <div className="flex gap-2">
          <button disabled={data.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: String(data.page - 1) }))} className="px-3 py-1 bg-gray-800 rounded disabled:opacity-30">Prev</button>
          <span className="px-3 py-1">{data.page} / {data.totalPages}</span>
          <button disabled={data.page >= data.totalPages} onClick={() => setFilters((f) => ({ ...f, page: String(data.page + 1) }))} className="px-3 py-1 bg-gray-800 rounded disabled:opacity-30">Next</button>
        </div>
      </div>

      {/* Modal */}
      {showForm && (
        <TransactionForm
          accounts={accounts}
          categories={categories}
          labels={labels}
          initial={editing}
          onSave={handleSave}
          onClose={() => { setShowForm(false); setEditing(null); }}
        />
      )}
    </div>
  );
}

function TransactionForm({ accounts, categories, labels, initial, onSave, onClose }: {
  accounts: any[]; categories: any[]; labels: any[]; initial: any | null;
  onSave: (data: any) => void; onClose: () => void;
}) {
  const [form, setForm] = useState({
    accountId: initial?.accountId || accounts[0]?.id || '',
    categoryId: initial?.categoryId || categories[0]?.id || '',
    amount: initial ? Math.abs(initial.amount) : 0,
    type: initial?.type || 'Expenses',
    paymentType: initial?.paymentType || 'CASH',
    note: initial?.note || '',
    date: initial ? toInputDate(initial.date) : new Date().toISOString().slice(0, 10),
    transfer: initial?.transfer || false,
    payee: initial?.payee || '',
    warrantyInMonths: initial?.warrantyInMonths || 0,
    labelIds: initial?.labels?.map((l: any) => l.labelId) || [],
  });

  const set = (k: string, v: any) => setForm((f) => ({ ...f, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = form.type === 'Expenses' ? -Math.abs(form.amount) : Math.abs(form.amount);
    onSave({ ...form, amount });
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50" onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="bg-gray-900 rounded-xl p-6 w-full max-w-lg space-y-4 border border-gray-700">
        <h3 className="text-lg font-bold">{initial?.id ? 'Edit' : 'Add'} Transaction</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1">
            <span className="text-xs text-gray-400">Type</span>
            <select value={form.type} onChange={(e) => set('type', e.target.value)} className="w-full bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700">
              <option value="Expenses">Expenses</option>
              <option value="Income">Income</option>
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-gray-400">Amount</span>
            <input type="number" step="any" value={form.amount} onChange={(e) => set('amount', parseFloat(e.target.value) || 0)} className="w-full bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700" required />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-gray-400">Account</span>
            <select value={form.accountId} onChange={(e) => set('accountId', e.target.value)} className="w-full bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700">
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-xs text-gray-400">Category</span>
            <select value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)} className="w-full bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700">
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label className="space-y-1 col-span-2">
            <span className="text-xs text-gray-400">Note</span>
            <input type="text" value={form.note} onChange={(e) => set('note', e.target.value)} className="w-full bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700" />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-gray-400">Date</span>
            <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} className="w-full bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700" required />
          </label>
          <label className="space-y-1">
            <span className="text-xs text-gray-400">Labels</span>
            <select multiple value={form.labelIds} onChange={(e) => set('labelIds', Array.from(e.target.selectedOptions, (o) => o.value))} className="w-full bg-gray-800 rounded px-3 py-2 text-sm border border-gray-700 h-20">
              {labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
          </label>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 bg-gray-800 rounded-lg text-sm">Cancel</button>
          <button type="submit" className="px-4 py-2 bg-blue-600 hover:bg-blue-700 rounded-lg text-sm">Save</button>
        </div>
      </form>
    </div>
  );
}
