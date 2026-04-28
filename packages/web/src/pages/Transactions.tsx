import { useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';
import { formatDate, toInputDate } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { Trash2, Paperclip, Image } from 'lucide-react';

export default function Transactions() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [data, setData] = useState<{ data: any[]; total: number; page: number; totalPages: number }>({ data: [], total: 0, page: 1, totalPages: 1 });
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [labels, setLabels] = useState<any[]>([]);
  const [filters, setFilters] = useState<Record<string, string>>({ page: '1', limit: '30' });
  const [editing, setEditing] = useState<any | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [showSplit, setShowSplit] = useState(false);
  const [showTrash, setShowTrash] = useState(false);
  const [trash, setTrash] = useState<any[]>([]);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkCat, setBulkCat] = useState('');
  const [showTransfer, setShowTransfer] = useState(false);
  const [tfFrom, setTfFrom] = useState('');
  const [tfTo, setTfTo] = useState('');
  const [tfAmount, setTfAmount] = useState('');
  const [tfNote, setTfNote] = useState('');

  const toggleSelect = (id: string) => setSelected(s => { const n = new Set(s); n.has(id) ? n.delete(id) : n.add(id); return n; });
  const selectAll = () => setSelected(data.data.length === selected.size ? new Set() : new Set(data.data.map(t => t.id)));
  const bulkDelete = async () => { await api.bulkTransactions({ ids: [...selected], action: 'delete' }); setSelected(new Set()); load(); };
  const bulkRecat = async () => { if (!bulkCat) return; await api.bulkTransactions({ ids: [...selected], action: 'recategorize', categoryId: bulkCat }); setSelected(new Set()); setBulkCat(''); load(); };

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
    else {
      const result = await api.createTransaction(form);
      if (result.budgetAlerts) {
        const msg = result.budgetAlerts.map((a: any) => `${a.name}: ${a.percent}% (${fmt(a.spent)} / ${fmt(a.limit)})`).join('\n');
        alert(`⚠️ Budget Alert\n${msg}`);
      }
    }
    setShowForm(false); setEditing(null); load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this transaction?')) return;
    await api.deleteTransaction(id); load();
  };

  const sel = { background: theme.surface, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 6, padding: '6px 12px', fontSize: 14 };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Transactions</h2>
        <div className="flex gap-2">
          <a href={`/api/transactions/export?${new URLSearchParams(Object.fromEntries(Object.entries(filters).filter(([k, v]) => v && k !== 'page' && k !== 'limit'))).toString()}`}
            className="px-4 py-2 rounded-lg text-sm" style={{ background: theme.surface, color: theme.textMuted }} download>Export CSV</a>
          <button onClick={() => setShowTransfer(!showTransfer)} className="px-4 py-2 rounded-lg text-sm" style={{ background: theme.surface, color: theme.textMuted }}>Transfer</button>
          <button onClick={() => setShowSplit(true)} className="px-4 py-2 rounded-lg text-sm" style={{ background: theme.surface, color: theme.textMuted }}>Split</button>
          <button onClick={() => { setEditing(null); setShowForm(true); }} className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>+ Add</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <select value={filters.accountId || ''} onChange={(e) => setFilter('accountId', e.target.value)} style={sel}>
          <option value="">All Accounts</option>
          {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <select value={filters.categoryId || ''} onChange={(e) => setFilter('categoryId', e.target.value)} style={sel}>
          <option value="">All Categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select value={filters.type || ''} onChange={(e) => setFilter('type', e.target.value)} style={sel}>
          <option value="">All Types</option>
          <option value="Income">Income</option>
          <option value="Expenses">Expenses</option>
        </select>
        <input type="date" value={filters.startDate || ''} onChange={(e) => setFilter('startDate', e.target.value)} style={sel} />
        <input type="date" value={filters.endDate || ''} onChange={(e) => setFilter('endDate', e.target.value)} style={sel} />
        <input type="number" placeholder="Min amount" value={filters.minAmount || ''} onChange={(e) => setFilter('minAmount', e.target.value)} style={{ ...sel, width: 110 }} />
        <input type="number" placeholder="Max amount" value={filters.maxAmount || ''} onChange={(e) => setFilter('maxAmount', e.target.value)} style={{ ...sel, width: 110 }} />
        <select value={filters.labelId || ''} onChange={(e) => setFilter('labelId', e.target.value)} style={sel}>
          <option value="">All Labels</option>
          {labels.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
        </select>
        <input type="text" placeholder="Search notes..." value={filters.search || ''} onChange={(e) => setFilter('search', e.target.value)} style={sel} />
      </div>

      {showTransfer && (
        <form onSubmit={async (e) => {
          e.preventDefault();
          if (!tfFrom || !tfTo || !tfAmount || tfFrom === tfTo) return;
          await api.createTransfer({ fromAccountId: tfFrom, toAccountId: tfTo, amount: parseFloat(tfAmount), note: tfNote });
          setTfAmount(''); setTfNote(''); setShowTransfer(false); load();
        }} className="rounded-xl p-4 flex gap-2 items-end flex-wrap" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <select value={tfFrom} onChange={e => setTfFrom(e.target.value)} style={sel}>
            <option value="">From...</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <span style={{ color: theme.textFaint }}>→</span>
          <select value={tfTo} onChange={e => setTfTo(e.target.value)} style={sel}>
            <option value="">To...</option>
            {accounts.map(a => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
          <input type="number" value={tfAmount} onChange={e => setTfAmount(e.target.value)} placeholder="Amount" style={{ ...sel, width: 120 }} />
          <input type="text" value={tfNote} onChange={e => setTfNote(e.target.value)} placeholder="Note" style={{ ...sel, width: 120 }} />
          <button type="submit" className="px-4 py-1.5 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Transfer</button>
        </form>
      )}

      {selected.size > 0 && (
        <div className="flex items-center gap-2 p-3 rounded-xl" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <span className="text-sm" style={{ color: theme.textMuted }}>{selected.size} selected</span>
          <button onClick={bulkDelete} className="px-3 py-1 rounded text-xs" style={{ background: theme.negative, color: '#fff' }}>Delete</button>
          <select value={bulkCat} onChange={e => setBulkCat(e.target.value)} style={{ background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 6, padding: '4px 8px', fontSize: 12 }}>
            <option value="">Re-categorize to...</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          {bulkCat && <button onClick={bulkRecat} className="px-3 py-1 rounded text-xs" style={{ background: theme.primary, color: theme.bg }}>Apply</button>}
          <button onClick={() => setSelected(new Set())} className="text-xs" style={{ color: theme.textFaint }}>Clear</button>
        </div>
      )}

      <div className="rounded-xl overflow-hidden" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <table className="w-full text-sm">
          <thead>
            <tr style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textMuted, textAlign: 'left' }}>
              <th className="p-3"><input type="checkbox" checked={selected.size === data.data.length && data.data.length > 0} onChange={selectAll} /></th>
              <th className="p-3">Date</th><th className="p-3">Account</th><th className="p-3">Category</th><th className="p-3">Note</th><th className="p-3">Labels</th><th className="p-3 text-right">Amount</th><th className="p-3"></th>
            </tr>
          </thead>
          <tbody>
            {data.data.map((t) => (
              <tr key={t.id} className="cursor-pointer" onClick={() => { setEditing(t); setShowForm(true); }} style={{ borderBottom: `1px solid ${theme.border}` }} onMouseEnter={(e) => (e.currentTarget.style.background = theme.surfaceHover)} onMouseLeave={(e) => (e.currentTarget.style.background = 'transparent')}>
                <td className="p-3" onClick={e => e.stopPropagation()}><input type="checkbox" checked={selected.has(t.id)} onChange={() => toggleSelect(t.id)} /></td>
                <td className="p-3" style={{ color: theme.textMuted }}>{formatDate(t.date)}</td>
                <td className="p-3" style={{ color: theme.accent[t.account?.color % theme.accent.length] || theme.text }}>{t.account?.name}</td>
                <td className="p-3">{t.category?.name}</td>
                <td className="p-3 max-w-xs truncate" style={{ color: theme.textMuted }}>{t.note}</td>
                <td className="p-3">{t.labels?.map((tl: any) => { const lc = theme.accent[tl.label?.color % theme.accent.length] || theme.textFaint; return <span key={tl.labelId} className="text-xs px-2 py-0.5 rounded mr-1" style={{ background: `${lc}30`, color: lc }}>{tl.label?.name}</span>; })}</td>
                <td className="p-3 text-right font-semibold" style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}>{fmt(t.amount)}</td>
                <td className="p-3 flex gap-1">
                  {t.receiptPath && <a href={t.receiptPath} target="_blank" onClick={e => e.stopPropagation()} style={{ color: theme.primary }}><Image size={14} /></a>}
                  <label onClick={e => e.stopPropagation()} className="cursor-pointer" style={{ color: theme.textFaint }}>
                    <Paperclip size={14} />
                    <input type="file" accept="image/*" className="hidden" onChange={async (e) => {
                      const file = e.target.files?.[0]; if (!file) return;
                      const fd = new FormData(); fd.append('receipt', file);
                      const headers: Record<string, string> = {};
                      const token = localStorage.getItem('dompet-auth-token');
                      if (token) headers['Authorization'] = `Bearer ${token}`;
                      await fetch(`/api/transactions/${t.id}/receipt`, { method: 'POST', headers, body: fd });
                      load();
                    }} />
                  </label>
                  <button onClick={(e) => { e.stopPropagation(); handleDelete(t.id); }} style={{ color: theme.negative }} className="text-xs"><Trash2 size={14} /></button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="flex items-center justify-between text-sm" style={{ color: theme.textMuted }}>
        <span>{data.total} transactions</span>
        <div className="flex gap-2">
          <button disabled={data.page <= 1} onClick={() => setFilters((f) => ({ ...f, page: String(data.page - 1) }))} className="px-3 py-1 rounded disabled:opacity-30" style={{ background: theme.surface }}>Prev</button>
          <span className="px-3 py-1">{data.page} / {data.totalPages}</span>
          <button disabled={data.page >= data.totalPages} onClick={() => setFilters((f) => ({ ...f, page: String(data.page + 1) }))} className="px-3 py-1 rounded disabled:opacity-30" style={{ background: theme.surface }}>Next</button>
        </div>
      </div>

      {showForm && <TransactionForm theme={theme} accounts={accounts} categories={categories} labels={labels} initial={editing} onSave={handleSave} onClose={() => { setShowForm(false); setEditing(null); }} />}
      {showSplit && <SplitForm theme={theme} accounts={accounts} categories={categories} onSave={async (data: any) => { await api.createSplit(data); setShowSplit(false); load(); }} onClose={() => setShowSplit(false)} />}

      <button onClick={() => { setShowTrash(!showTrash); if (!showTrash) api.getTrash().then(setTrash); }}
        className="text-xs" style={{ color: theme.textFaint }}>{showTrash ? 'Hide Trash' : `Show Trash`}</button>
      {showTrash && trash.length > 0 && (
        <div className="rounded-xl overflow-hidden" style={{ background: theme.surface, border: `1px solid ${theme.border}`, opacity: 0.7 }}>
          <table className="w-full text-sm">
            <tbody>
              {trash.map((t) => (
                <tr key={t.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td className="px-4 py-2" style={{ color: theme.textFaint }}>{formatDate(t.date)}</td>
                  <td className="px-4 py-2" style={{ color: theme.textFaint }}>{t.note || t.category?.name}</td>
                  <td className="px-4 py-2" style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}>{fmt(t.amount)}</td>
                  <td className="px-4 py-2">
                    <button onClick={async () => { await api.restoreTransaction(t.id); api.getTrash().then(setTrash); load(); }}
                      className="text-xs px-2 py-1 rounded" style={{ background: theme.primary, color: theme.bg }}>Restore</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function TransactionForm({ theme, accounts, categories, labels, initial, onSave, onClose }: any) {
  const lastAcc = localStorage.getItem('dompet-last-account') || accounts[0]?.id || '';
  const lastCat = localStorage.getItem('dompet-last-category') || categories[0]?.id || '';
  const [form, setForm] = useState({
    accountId: initial?.accountId || lastAcc,
    categoryId: initial?.categoryId || lastCat,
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
  const submit = (e: React.FormEvent) => { e.preventDefault(); localStorage.setItem('dompet-last-account', form.accountId); localStorage.setItem('dompet-last-category', form.categoryId); onSave({ ...form, amount: form.type === 'Expenses' ? -Math.abs(form.amount) : Math.abs(form.amount) }); };
  const inp = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, width: '100%' };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="rounded-xl p-6 w-full max-w-lg space-y-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <h3 className="text-lg font-bold">{initial?.id ? 'Edit' : 'Add'} Transaction</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Type</span>
            <select value={form.type} onChange={(e) => set('type', e.target.value)} style={inp}><option value="Expenses">Expenses</option><option value="Income">Income</option></select></label>
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Amount</span>
            <input type="number" step="any" value={form.amount} onChange={(e) => set('amount', parseFloat(e.target.value) || 0)} style={inp} required /></label>
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Account</span>
            <select value={form.accountId} onChange={(e) => set('accountId', e.target.value)} style={inp}>{accounts.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Category</span>
            <select value={form.categoryId} onChange={(e) => set('categoryId', e.target.value)} style={inp}>{categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
          <label className="space-y-1 col-span-2"><span className="text-xs" style={{ color: theme.textMuted }}>Note</span>
            <input type="text" value={form.note} onChange={(e) => set('note', e.target.value)} style={inp} /></label>
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Date</span>
            <input type="date" value={form.date} onChange={(e) => set('date', e.target.value)} style={inp} required /></label>
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Labels</span>
            <select multiple value={form.labelIds} onChange={(e) => set('labelIds', Array.from(e.target.selectedOptions, (o) => o.value))} style={{ ...inp, height: 80 }}>{labels.map((l: any) => <option key={l.id} value={l.id}>{l.name}</option>)}</select></label>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm" style={{ background: theme.surfaceHover, color: theme.textMuted }}>Cancel</button>
          <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Save</button>
        </div>
      </form>
    </div>
  );
}

function SplitForm({ theme, accounts, categories, onSave, onClose }: any) {
  const [accountId, setAccountId] = useState(accounts[0]?.id || '');
  const [type, setType] = useState('Expenses');
  const [note, setNote] = useState('');
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [splits, setSplits] = useState([{ categoryId: categories[0]?.id || '', amount: '' }]);
  const inp = { background: theme.surfaceHover, color: theme.text, border: `1px solid ${theme.border}`, borderRadius: 8, padding: '8px 12px', fontSize: 14, width: '100%' };

  const addSplit = () => setSplits([...splits, { categoryId: categories[0]?.id || '', amount: '' }]);
  const updateSplit = (i: number, k: string, v: string) => setSplits(splits.map((s, j) => j === i ? { ...s, [k]: v } : s));
  const removeSplit = (i: number) => setSplits(splits.filter((_, j) => j !== i));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = splits.filter(s => s.categoryId && parseFloat(s.amount) > 0);
    if (!valid.length) return;
    onSave({ accountId, date, note, type, splits: valid.map(s => ({ categoryId: s.categoryId, amount: parseFloat(s.amount) })) });
  };

  return (
    <div className="fixed inset-0 flex items-center justify-center z-50" style={{ background: 'rgba(0,0,0,0.6)' }} onClick={onClose}>
      <form onClick={(e) => e.stopPropagation()} onSubmit={submit} className="rounded-xl p-6 w-full max-w-lg space-y-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
        <h3 className="text-lg font-bold">Split Transaction</h3>
        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Account</span>
            <select value={accountId} onChange={(e) => setAccountId(e.target.value)} style={inp}>{accounts.map((a: any) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></label>
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Type</span>
            <select value={type} onChange={(e) => setType(e.target.value)} style={inp}><option value="Expenses">Expenses</option><option value="Income">Income</option></select></label>
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Note</span>
            <input type="text" value={note} onChange={(e) => setNote(e.target.value)} style={inp} /></label>
          <label className="space-y-1"><span className="text-xs" style={{ color: theme.textMuted }}>Date</span>
            <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={inp} required /></label>
        </div>
        <div className="space-y-2">
          <p className="text-xs font-semibold" style={{ color: theme.textMuted }}>Splits</p>
          {splits.map((s, i) => (
            <div key={i} className="flex gap-2">
              <select value={s.categoryId} onChange={(e) => updateSplit(i, 'categoryId', e.target.value)} style={{ ...inp, flex: 2 }}>
                {categories.map((c: any) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
              <input type="number" step="any" value={s.amount} onChange={(e) => updateSplit(i, 'amount', e.target.value)} placeholder="Amount" style={{ ...inp, flex: 1 }} />
              {splits.length > 1 && <button type="button" onClick={() => removeSplit(i)} style={{ color: theme.textFaint }}>✕</button>}
            </div>
          ))}
          <button type="button" onClick={addSplit} className="text-xs" style={{ color: theme.primary }}>+ Add split</button>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="px-4 py-2 rounded-lg text-sm" style={{ background: theme.surfaceHover, color: theme.textMuted }}>Cancel</button>
          <button type="submit" className="px-4 py-2 rounded-lg text-sm font-semibold" style={{ background: theme.primary, color: theme.bg }}>Save Split</button>
        </div>
      </form>
    </div>
  );
}
