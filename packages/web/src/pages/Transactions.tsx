import { useEffect, useState, useCallback } from 'react';
import { api } from '../lib/api';
import { buildTransactionPayload, formatDate, parsePositiveAmount, toInputDate } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { InlineNotice, LedgerStamp, PageHeader } from '../components/ui';
import { Trash2, Paperclip, Image, Plus, X, ArrowLeftRight, Split, Download } from 'lucide-react';

export default function Transactions() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [data, setData] = useState<{ data: any[]; total: number; page: number; totalPages: number }>({
    data: [],
    total: 0,
    page: 1,
    totalPages: 1,
  });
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
  const [budgetNotice, setBudgetNotice] = useState<string | null>(null);

  const toggleSelect = (id: string) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  const selectAll = () =>
    setSelected(
      data.data.length === selected.size ? new Set() : new Set(data.data.map((t) => t.id))
    );

  const bulkDelete = async () => {
    await api.bulkTransactions({ ids: [...selected], action: 'delete' });
    setSelected(new Set());
    load();
  };

  const bulkRecat = async () => {
    if (!bulkCat) return;
    await api.bulkTransactions({
      ids: [...selected],
      action: 'recategorize',
      categoryId: bulkCat,
    });
    setSelected(new Set());
    setBulkCat('');
    load();
  };

  useEffect(() => {
    api.getAccounts().then(setAccounts);
    api.getCategories().then(setCategories);
    api.getLabels().then(setLabels);
  }, []);

  const load = useCallback(() => {
    const clean = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    api.getTransactions(clean).then(setData);
  }, [filters]);

  useEffect(() => {
    load();
  }, [load]);

  const setFilter = (k: string, v: string) => setFilters((f) => ({ ...f, [k]: v, page: '1' }));

  const handleSave = async (form: any) => {
    if (editing?.id) {
      await api.updateTransaction(editing.id, form);
    } else {
      const result = await api.createTransaction(form);
      if (result.budgetAlerts?.length) {
        const msg = result.budgetAlerts
          .map((a: any) => `${a.name}: ${a.percent}% (${fmt(a.spent)} / ${fmt(a.limit)})`)
          .join('\n');
        setBudgetNotice(`Budget threshold reached\n${msg}`);
      }
    }
    setShowForm(false);
    setEditing(null);
    load();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this transaction?')) return;
    await api.deleteTransaction(id);
    load();
  };

  const exportQs = new URLSearchParams(
    Object.fromEntries(
      Object.entries(filters).filter(([k, v]) => v && k !== 'page' && k !== 'limit')
    )
  ).toString();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Transactions"
        subtitle={`${data.total} recorded entries`}
        actions={
          <>
            <a href={`/api/transactions/export?${exportQs}`} className="ui-btn ui-btn-secondary" download>
              <Download size={16} strokeWidth={1.5} style={{ color: theme.textMuted }} />
              <span>Export CSV</span>
            </a>
            <button
              type="button"
              onClick={() => setShowTransfer(!showTransfer)}
              className="ui-btn ui-btn-secondary"
            >
              <ArrowLeftRight size={16} strokeWidth={1.5} style={{ color: theme.textMuted }} />
              <span>Transfer</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSplit(true)}
              className="ui-btn ui-btn-secondary"
            >
              <Split size={16} strokeWidth={1.5} style={{ color: theme.textMuted }} />
              <span>Split</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setEditing(null);
                setShowForm(true);
              }}
              className="ui-btn ui-btn-primary"
            >
              <Plus size={16} strokeWidth={1.5} />
              <span>Add transaction</span>
            </button>
          </>
        }
      />

      {budgetNotice && (
        <InlineNotice
          tone="warn"
          message={budgetNotice}
          onDismiss={() => setBudgetNotice(null)}
        />
      )}

      {/* Filter Bar */}
      <div className="flex flex-wrap gap-2">
        <select
          value={filters.accountId || ''}
          onChange={(e) => setFilter('accountId', e.target.value)}
          className="ui-input"
        >
          <option value="">All accounts</option>
          {accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
        <select
          value={filters.categoryId || ''}
          onChange={(e) => setFilter('categoryId', e.target.value)}
          className="ui-input"
        >
          <option value="">All categories</option>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
        <select
          value={filters.type || ''}
          onChange={(e) => setFilter('type', e.target.value)}
          className="ui-input"
        >
          <option value="">All types</option>
          <option value="Income">Income</option>
          <option value="Expenses">Expenses</option>
        </select>
        <input
          type="date"
          value={filters.startDate || ''}
          onChange={(e) => setFilter('startDate', e.target.value)}
          className="ui-input num text-xs"
        />
        <input
          type="date"
          value={filters.endDate || ''}
          onChange={(e) => setFilter('endDate', e.target.value)}
          className="ui-input num text-xs"
        />
        <input
          type="number"
          placeholder="Min"
          value={filters.minAmount || ''}
          onChange={(e) => setFilter('minAmount', e.target.value)}
          className="ui-input num w-28"
        />
        <input
          type="number"
          placeholder="Max"
          value={filters.maxAmount || ''}
          onChange={(e) => setFilter('maxAmount', e.target.value)}
          className="ui-input num w-28"
        />
        <select
          value={filters.labelId || ''}
          onChange={(e) => setFilter('labelId', e.target.value)}
          className="ui-input"
        >
          <option value="">All labels</option>
          {labels.map((l) => (
            <option key={l.id} value={l.id}>
              {l.name}
            </option>
          ))}
        </select>
        <input
          type="text"
          placeholder="Search notes"
          value={filters.search || ''}
          onChange={(e) => setFilter('search', e.target.value)}
          className="ui-input flex-1 min-w-[160px]"
        />
      </div>

      {showTransfer && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const amount = parsePositiveAmount(tfAmount);
            if (!tfFrom || !tfTo || amount === null || tfFrom === tfTo) return;
            await api.createTransfer({
              fromAccountId: tfFrom,
              toAccountId: tfTo,
              amount,
              note: tfNote,
            });
            setTfAmount('');
            setTfNote('');
            setShowTransfer(false);
            load();
          }}
          className="ui-card flex flex-wrap items-center gap-2"
        >
          <select value={tfFrom} onChange={(e) => setTfFrom(e.target.value)} className="ui-input">
            <option value="">From account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <span className="text-xs px-1" style={{ color: theme.textFaint }}>
            to
          </span>
          <select value={tfTo} onChange={(e) => setTfTo(e.target.value)} className="ui-input">
            <option value="">To account</option>
            {accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={tfAmount}
            onChange={(e) => setTfAmount(e.target.value)}
            placeholder="Amount"
            className="ui-input num w-36"
          />
          <input
            type="text"
            value={tfNote}
            onChange={(e) => setTfNote(e.target.value)}
            placeholder="Note"
            className="ui-input flex-1 min-w-[140px]"
          />
          <button type="submit" className="ui-btn ui-btn-primary">
            Record transfer
          </button>
        </form>
      )}

      {selected.size > 0 && (
        <div
          className="flex flex-wrap items-center gap-3 px-4 py-3 rounded-[12px]"
          style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
        >
          <span className="text-sm num" style={{ color: theme.textMuted }}>
            {selected.size} selected
          </span>
          <button
            type="button"
            onClick={bulkDelete}
            className="ui-btn ui-btn-sm"
            style={{ background: theme.negative, color: '#ffffff' }}
          >
            Delete
          </button>
          <select
            value={bulkCat}
            onChange={(e) => setBulkCat(e.target.value)}
            className="ui-input"
            style={{ height: 32, fontSize: 13 }}
          >
            <option value="">Move to category</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {bulkCat && (
            <button type="button" onClick={bulkRecat} className="ui-btn ui-btn-sm ui-btn-primary">
              Apply
            </button>
          )}
          <button
            type="button"
            onClick={() => setSelected(new Set())}
            className="ui-btn ui-btn-sm ui-btn-ghost ml-auto"
          >
            Clear
          </button>
        </div>
      )}

      {/* Ledger Table */}
      <div
        className="rounded-[12px] overflow-x-auto"
        style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
      >
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr
              className="text-xs font-normal"
              style={{ borderBottom: `1px solid ${theme.border}`, color: theme.textFaint }}
            >
              <th className="py-3 pl-4 pr-2 w-10 text-left font-normal">
                <input
                  type="checkbox"
                  checked={selected.size === data.data.length && data.data.length > 0}
                  onChange={selectAll}
                  style={{ accentColor: theme.primary }}
                />
              </th>
              <th className="py-3 px-3 text-left font-normal">Date</th>
              <th className="py-3 px-3 text-left font-normal">Account</th>
              <th className="py-3 px-3 text-left font-normal">Category</th>
              <th className="py-3 px-3 text-left font-normal">Note</th>
              <th className="py-3 px-3 text-left font-normal">Labels</th>
              <th className="py-3 px-3 text-right font-normal">Amount</th>
              <th className="py-3 pl-2 pr-4 w-24"></th>
            </tr>
          </thead>
          <tbody>
            {data.data.map((t) => {
              const isSelected = selected.has(t.id);
              const accColor =
                theme.accent[(t.account?.color ?? 0) % theme.accent.length] || theme.textFaint;
              return (
                <tr
                  key={t.id}
                  onClick={() => {
                    setEditing(t);
                    setShowForm(true);
                  }}
                  className="cursor-pointer ui-row-hover"
                  style={{
                    borderBottom: `1px solid ${theme.border}`,
                    background: isSelected ? theme.surfaceHover : undefined,
                  }}
                >
                  <td className="py-2.5 pl-4 pr-2" onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleSelect(t.id)}
                      style={{ accentColor: theme.primary }}
                    />
                  </td>
                  <td className="py-2.5 px-3 text-xs num whitespace-nowrap" style={{ color: theme.textMuted }}>
                    {formatDate(t.date)}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <span className="inline-flex items-center gap-2" style={{ color: theme.textMuted }}>
                      <LedgerStamp color={accColor} />
                      <span>{t.account?.name}</span>
                    </span>
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap" style={{ color: theme.text }}>
                    {t.category?.name}
                  </td>
                  <td className="py-2.5 px-3 max-w-xs truncate" style={{ color: theme.textMuted }}>
                    {t.note}
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex flex-wrap gap-1">
                      {t.labels?.map((tl: any) => {
                        const lc =
                          theme.accent[(tl.label?.color ?? 0) % theme.accent.length] ||
                          theme.textFaint;
                        return (
                          <span
                            key={tl.labelId}
                            className="inline-flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-[4px]"
                            style={{
                              background: theme.surfaceHover,
                              border: `1px solid ${theme.border}`,
                              color: theme.textMuted,
                            }}
                          >
                            <LedgerStamp color={lc} size={5} />
                            <span>{tl.label?.name}</span>
                          </span>
                        );
                      })}
                    </div>
                  </td>
                  <td
                    className="py-2.5 px-3 text-right font-medium num whitespace-nowrap"
                    style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}
                  >
                    {t.amount > 0 ? `+${fmt(t.amount)}` : fmt(t.amount)}
                  </td>
                  <td className="py-2.5 pl-2 pr-4" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      {t.receiptPath && (
                        <a
                          href={t.receiptPath}
                          target="_blank"
                          rel="noreferrer"
                          className="ui-icon-btn"
                          title="View receipt"
                        >
                          <Image size={16} strokeWidth={1.5} style={{ color: theme.primary }} />
                        </a>
                      )}
                      <label className="ui-icon-btn" title="Attach receipt">
                        <Paperclip size={16} strokeWidth={1.5} />
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={async (e) => {
                            const file = e.target.files?.[0];
                            if (!file) return;
                            const fd = new FormData();
                            fd.append('receipt', file);
                            const headers: Record<string, string> = {};
                            const token = localStorage.getItem('dompet-auth-token');
                            if (token) headers['Authorization'] = `Bearer ${token}`;
                            await fetch(`/api/transactions/${t.id}/receipt`, {
                              method: 'POST',
                              headers,
                              body: fd,
                            });
                            load();
                          }}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={() => handleDelete(t.id)}
                        className="ui-icon-btn"
                        title="Delete transaction"
                      >
                        <Trash2 size={16} strokeWidth={1.5} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
            {data.data.length === 0 && (
              <tr>
                <td colSpan={8} className="py-12 text-center text-sm" style={{ color: theme.textFaint }}>
                  No transactions match these filters
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination & Trash Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-sm">
        <div className="flex items-center gap-4">
          <span className="text-xs num" style={{ color: theme.textFaint }}>
            {data.total} transactions
          </span>
          <button
            type="button"
            onClick={() => {
              setShowTrash(!showTrash);
              if (!showTrash) api.getTrash().then(setTrash);
            }}
            className="text-xs cursor-pointer transition-colors"
            style={{ color: theme.textFaint }}
          >
            {showTrash ? 'Hide trash' : 'Show trash'}
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={data.page <= 1}
            onClick={() => setFilters((f) => ({ ...f, page: String(data.page - 1) }))}
            className="ui-btn ui-btn-sm ui-btn-secondary"
          >
            Prev
          </button>
          <span className="px-2 text-xs num" style={{ color: theme.textMuted }}>
            {data.page} / {data.totalPages}
          </span>
          <button
            type="button"
            disabled={data.page >= data.totalPages}
            onClick={() => setFilters((f) => ({ ...f, page: String(data.page + 1) }))}
            className="ui-btn ui-btn-sm ui-btn-secondary"
          >
            Next
          </button>
        </div>
      </div>

      {showTrash && trash.length > 0 && (
        <div
          className="rounded-[12px] overflow-hidden"
          style={{ background: theme.surface, border: `1px solid ${theme.border}`, opacity: 0.75 }}
        >
          <table className="w-full text-sm">
            <tbody>
              {trash.map((t) => (
                <tr key={t.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td className="px-4 py-2.5 text-xs num" style={{ color: theme.textFaint }}>
                    {formatDate(t.date)}
                  </td>
                  <td className="px-4 py-2.5" style={{ color: theme.textMuted }}>
                    {t.note || t.category?.name}
                  </td>
                  <td
                    className="px-4 py-2.5 text-right num"
                    style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}
                  >
                    {fmt(t.amount)}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={async () => {
                        await api.restoreTransaction(t.id);
                        api.getTrash().then(setTrash);
                        load();
                      }}
                      className="ui-btn ui-btn-sm ui-btn-secondary"
                    >
                      Restore
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showForm && (
        <TransactionForm
          theme={theme}
          accounts={accounts}
          categories={categories}
          labels={labels}
          initial={editing}
          onSave={handleSave}
          onClose={() => {
            setShowForm(false);
            setEditing(null);
          }}
        />
      )}
      {showSplit && (
        <SplitForm
          theme={theme}
          accounts={accounts}
          categories={categories}
          onSave={async (payload: any) => {
            await api.createSplit(payload);
            setShowSplit(false);
            load();
          }}
          onClose={() => setShowSplit(false)}
        />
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
    amount: initial ? String(Math.abs(initial.amount)) : '',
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
    const payload = buildTransactionPayload(form);
    if (!payload) return;
    localStorage.setItem('dompet-last-account', form.accountId);
    localStorage.setItem('dompet-last-category', form.categoryId);
    onSave(payload);
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50 p-4"
      style={{ background: 'rgba(0,0,0,0.65)' }}
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="ui-panel w-full max-w-lg space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[18px] font-medium" style={{ color: theme.text }}>
            {initial?.id ? 'Edit transaction' : 'Add transaction'}
          </h3>
          <button type="button" onClick={onClose} className="ui-icon-btn" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Type
            </span>
            <select
              value={form.type}
              onChange={(e) => set('type', e.target.value)}
              className="ui-input w-full"
            >
              <option value="Expenses">Expenses</option>
              <option value="Income">Income</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Amount
            </span>
            <input
              type="number"
              step="any"
              value={form.amount}
              onChange={(e) => set('amount', e.target.value)}
              placeholder="0"
              min="0"
              className="ui-input num w-full"
              required
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Account
            </span>
            <select
              value={form.accountId}
              onChange={(e) => set('accountId', e.target.value)}
              className="ui-input w-full"
            >
              {accounts.map((a: any) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Category
            </span>
            <select
              value={form.categoryId}
              onChange={(e) => set('categoryId', e.target.value)}
              className="ui-input w-full"
            >
              {categories.map((c: any) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5 col-span-2">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Note
            </span>
            <input
              type="text"
              value={form.note}
              onChange={(e) => set('note', e.target.value)}
              className="ui-input w-full"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Date
            </span>
            <input
              type="date"
              value={form.date}
              onChange={(e) => set('date', e.target.value)}
              className="ui-input num w-full"
              required
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Labels
            </span>
            <select
              multiple
              value={form.labelIds}
              onChange={(e) =>
                set(
                  'labelIds',
                  Array.from(e.target.selectedOptions, (o) => o.value)
                )
              }
              className="ui-input w-full"
              style={{ height: 80, padding: '6px 10px' }}
            >
              {labels.map((l: any) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="ui-btn ui-btn-secondary">
            Cancel
          </button>
          <button type="submit" className="ui-btn ui-btn-primary">
            Save
          </button>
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

  const addSplit = () => setSplits([...splits, { categoryId: categories[0]?.id || '', amount: '' }]);
  const updateSplit = (i: number, k: string, v: string) =>
    setSplits(splits.map((s, j) => (j === i ? { ...s, [k]: v } : s)));
  const removeSplit = (i: number) => setSplits(splits.filter((_, j) => j !== i));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const valid = splits.flatMap((s) => {
      const amount = parsePositiveAmount(s.amount);
      return s.categoryId && amount !== null ? [{ categoryId: s.categoryId, amount }] : [];
    });
    if (!valid.length) return;
    onSave({
      accountId,
      date,
      note,
      type,
      splits: valid,
    });
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center z-50 p-4"
      style={{ background: 'rgba(0,0,0,0.65)' }}
      onClick={onClose}
    >
      <form
        onClick={(e) => e.stopPropagation()}
        onSubmit={submit}
        className="ui-panel w-full max-w-lg space-y-5"
      >
        <div className="flex items-center justify-between">
          <h3 className="text-[18px] font-medium" style={{ color: theme.text }}>
            Split transaction
          </h3>
          <button type="button" onClick={onClose} className="ui-icon-btn" aria-label="Close">
            <X size={16} strokeWidth={1.5} />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Account
            </span>
            <select
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              className="ui-input w-full"
            >
              {accounts.map((a: any) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Type
            </span>
            <select value={type} onChange={(e) => setType(e.target.value)} className="ui-input w-full">
              <option value="Expenses">Expenses</option>
              <option value="Income">Income</option>
            </select>
          </label>
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Note
            </span>
            <input
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className="ui-input w-full"
            />
          </label>
          <label className="space-y-1.5">
            <span className="text-xs block" style={{ color: theme.textMuted }}>
              Date
            </span>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="ui-input num w-full"
              required
            />
          </label>
        </div>

        <div className="space-y-2">
          <p className="text-xs" style={{ color: theme.textMuted }}>
            Splits
          </p>
          {splits.map((s, i) => (
            <div key={i} className="flex items-center gap-2">
              <select
                value={s.categoryId}
                onChange={(e) => updateSplit(i, 'categoryId', e.target.value)}
                className="ui-input flex-[2]"
              >
                {categories.map((c: any) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="any"
                value={s.amount}
                onChange={(e) => updateSplit(i, 'amount', e.target.value)}
                placeholder="Amount"
                className="ui-input num flex-1"
              />
              {splits.length > 1 && (
                <button
                  type="button"
                  onClick={() => removeSplit(i)}
                  className="ui-icon-btn"
                  aria-label="Remove split"
                >
                  <X size={16} strokeWidth={1.5} />
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            onClick={addSplit}
            className="text-xs cursor-pointer"
            style={{ color: theme.primary }}
          >
            Add split
          </button>
        </div>

        <div className="flex justify-end gap-2 pt-1">
          <button type="button" onClick={onClose} className="ui-btn ui-btn-secondary">
            Cancel
          </button>
          <button type="submit" className="ui-btn ui-btn-primary">
            Save split
          </button>
        </div>
      </form>
    </div>
  );
}
