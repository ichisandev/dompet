import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDate } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { Trash2, Plus, Play, Pause, Zap } from 'lucide-react';

const FREQUENCIES = ['monthly', 'weekly', 'yearly'];

export default function Recurring() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [items, setItems] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ accountId: '', categoryId: '', amount: '', type: 'Expenses', note: '', frequency: 'monthly', dayOfMonth: '1', nextDue: '' });

  const reload = () => api.getRecurring().then(setItems);
  useEffect(() => {
    reload();
    api.getAccounts().then(setAccounts);
    api.getCategories().then(setCategories);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.accountId || !form.categoryId || !form.amount || !form.nextDue) return;
    const amount = parseFloat(form.amount);
    await api.createRecurring({
      ...form,
      amount: form.type === 'Expenses' ? -Math.abs(amount) : Math.abs(amount),
      dayOfMonth: parseInt(form.dayOfMonth) || 1,
    });
    setShowForm(false);
    setForm({ accountId: '', categoryId: '', amount: '', type: 'Expenses', note: '', frequency: 'monthly', dayOfMonth: '1', nextDue: '' });
    reload();
  };

  const process = async () => {
    const result = await api.processRecurring();
    alert(`Processed ${result.processed} recurring transaction(s)`);
    reload();
  };

  const sel = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14 };
  const inp = { ...sel, flex: 1 };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Recurring Transactions</h2>
        <div className="flex gap-2">
          <button onClick={process} className="px-3 py-2 rounded-lg text-sm flex items-center gap-1" style={{ background: theme.surfaceHover, color: theme.textMuted }}>
            <Zap size={14} /> Process Due
          </button>
          <button onClick={() => setShowForm(!showForm)} className="px-3 py-2 rounded-lg text-sm font-semibold flex items-center gap-1" style={{ background: theme.primary, color: theme.bg }}>
            <Plus size={14} /> Add
          </button>
        </div>
      </div>

      {showForm && (
        <form onSubmit={submit} className="rounded-xl p-4 space-y-3" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <div className="flex gap-2">
            <select value={form.accountId} onChange={e => setForm({ ...form, accountId: e.target.value })} style={inp}>
              <option value="">Account...</option>
              {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
            </select>
            <select value={form.categoryId} onChange={e => setForm({ ...form, categoryId: e.target.value })} style={inp}>
              <option value="">Category...</option>
              {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} style={{ ...sel, width: 120 }}>
              <option value="Expenses">Expense</option>
              <option value="Income">Income</option>
            </select>
          </div>
          <div className="flex gap-2">
            <input type="number" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })} placeholder="Amount" style={inp} />
            <input type="text" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} placeholder="Note" style={inp} />
          </div>
          <div className="flex gap-2">
            <select value={form.frequency} onChange={e => setForm({ ...form, frequency: e.target.value })} style={{ ...sel, width: 130 }}>
              {FREQUENCIES.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            {form.frequency === 'monthly' && (
              <input type="number" min="1" max="28" value={form.dayOfMonth} onChange={e => setForm({ ...form, dayOfMonth: e.target.value })} placeholder="Day" style={{ ...sel, width: 80 }} />
            )}
            <input type="date" value={form.nextDue} onChange={e => setForm({ ...form, nextDue: e.target.value })} style={inp} />
          </div>
          <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Create</button>
        </form>
      )}

      {items.length === 0 && <p style={{ color: theme.textFaint }}>No recurring transactions. Add one above.</p>}

      <div className="space-y-2">
        {items.map(r => (
          <div key={r.id} className="rounded-xl p-4 flex items-center justify-between" style={{ background: theme.surface, border: `1px solid ${theme.border}`, opacity: r.enabled ? 1 : 0.5 }}>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-semibold">{r.note || r.category?.name}</span>
                <span className="text-xs px-2 py-0.5 rounded" style={{ background: theme.surfaceHover, color: theme.textMuted }}>{r.frequency}</span>
              </div>
              <p className="text-xs mt-1" style={{ color: theme.textFaint }}>
                {r.account?.name} · Next: {formatDate(r.nextDue)}
                {r.frequency === 'monthly' && ` · Day ${r.dayOfMonth}`}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="font-bold text-lg" style={{ color: r.amount >= 0 ? theme.positive : theme.negative }}>{fmt(r.amount)}</span>
              <button onClick={() => api.toggleRecurring(r.id).then(reload)} style={{ color: theme.textFaint }} title={r.enabled ? 'Pause' : 'Resume'}>
                {r.enabled ? <Pause size={16} /> : <Play size={16} />}
              </button>
              <button onClick={() => api.deleteRecurring(r.id).then(reload)} style={{ color: theme.textFaint }}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
