import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { formatDate, parsePositiveAmount } from '../lib/utils';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { InlineNotice, LedgerStamp, PageHeader } from '../components/ui';
import { Trash2, Plus, Play, Pause } from 'lucide-react';

const FREQUENCIES = ['daily', 'weekdays', 'weekly', 'monthly', 'yearly'];
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export default function Recurring() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [items, setItems] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [form, setForm] = useState({
    accountId: '',
    categoryId: '',
    amount: '',
    type: 'Expenses',
    note: '',
    frequency: 'monthly',
    dayOfMonth: '1',
    daysOfWeek: [] as number[],
    nextDue: '',
  });

  const reload = () => api.getRecurring().then(setItems);
  useEffect(() => {
    reload();
    api.getAccounts().then(setAccounts);
    api.getCategories().then(setCategories);
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parsePositiveAmount(form.amount);
    if (!form.accountId || !form.categoryId || amount === null || !form.nextDue) return;
    await api.createRecurring({
      ...form,
      amount: form.type === 'Expenses' ? -amount : amount,
      dayOfMonth: parseInt(form.dayOfMonth) || 1,
      daysOfWeek: form.frequency === 'weekdays' ? form.daysOfWeek.join(',') : '',
    });
    setShowForm(false);
    setForm({
      accountId: '',
      categoryId: '',
      amount: '',
      type: 'Expenses',
      note: '',
      frequency: 'monthly',
      dayOfMonth: '1',
      daysOfWeek: [],
      nextDue: '',
    });
    reload();
  };

  const process = async () => {
    const result = await api.processRecurring();
    setNotice(
      `Processed ${result.processed} due recurring transaction${result.processed === 1 ? '' : 's'}`
    );
    reload();
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Recurring"
        subtitle={`${items.filter((i) => i.enabled).length} active schedule${items.filter((i) => i.enabled).length === 1 ? '' : 's'}`}
        actions={
          <>
            <button type="button" onClick={process} className="ui-btn ui-btn-secondary">
              <Play size={16} strokeWidth={1.5} style={{ color: theme.textMuted }} />
              <span>Process due</span>
            </button>
            <button
              type="button"
              onClick={() => setShowForm(!showForm)}
              className="ui-btn ui-btn-primary"
            >
              <Plus size={16} strokeWidth={1.5} />
              <span>Add schedule</span>
            </button>
          </>
        }
      />

      {notice && (
        <InlineNotice tone="positive" message={notice} onDismiss={() => setNotice(null)} />
      )}

      {showForm && (
        <form onSubmit={submit} className="ui-card space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <select
              value={form.accountId}
              onChange={(e) => setForm({ ...form, accountId: e.target.value })}
              className="ui-input"
            >
              <option value="">Select account</option>
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
            <select
              value={form.categoryId}
              onChange={(e) => setForm({ ...form, categoryId: e.target.value })}
              className="ui-input"
            >
              <option value="">Select category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            <select
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value })}
              className="ui-input"
            >
              <option value="Expenses">Expense</option>
              <option value="Income">Income</option>
            </select>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input
              type="number"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              placeholder="Amount"
              className="ui-input num"
            />
            <input
              type="text"
              value={form.note}
              onChange={(e) => setForm({ ...form, note: e.target.value })}
              placeholder="Note"
              className="ui-input"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={form.frequency}
              onChange={(e) => setForm({ ...form, frequency: e.target.value })}
              className="ui-input w-36"
            >
              {FREQUENCIES.map((f) => (
                <option key={f} value={f}>
                  {f.charAt(0).toUpperCase() + f.slice(1)}
                </option>
              ))}
            </select>
            {form.frequency === 'monthly' && (
              <input
                type="number"
                min="1"
                max="28"
                value={form.dayOfMonth}
                onChange={(e) => setForm({ ...form, dayOfMonth: e.target.value })}
                placeholder="Day"
                className="ui-input num w-24"
              />
            )}
            {form.frequency === 'weekdays' && (
              <div className="flex gap-1 items-center">
                {DAYS.map((d, i) => {
                  const active = form.daysOfWeek.includes(i);
                  return (
                    <button
                      key={i}
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          daysOfWeek: active
                            ? form.daysOfWeek.filter((x) => x !== i)
                            : [...form.daysOfWeek, i],
                        })
                      }
                      className="w-9 h-9 rounded-[8px] text-xs font-medium cursor-pointer transition-colors"
                      style={{
                        background: active ? theme.buttonBg : theme.surfaceHover,
                        color: active ? theme.buttonText : theme.textMuted,
                        border: `1px solid ${active ? 'transparent' : theme.border}`,
                      }}
                    >
                      {d}
                    </button>
                  );
                })}
              </div>
            )}
            <input
              type="date"
              value={form.nextDue}
              onChange={(e) => setForm({ ...form, nextDue: e.target.value })}
              className="ui-input num flex-1 min-w-[160px]"
            />
          </div>
          <button type="submit" className="ui-btn ui-btn-primary">
            Create schedule
          </button>
        </form>
      )}

      {items.length === 0 && (
        <p className="text-sm" style={{ color: theme.textFaint }}>
          No recurring transactions yet
        </p>
      )}

      {items.length > 0 && (
        <div
          className="rounded-[12px] overflow-hidden"
          style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
        >
          {items.map((r, idx) => {
            const accColor =
              theme.accent[(r.account?.color ?? 0) % theme.accent.length] || theme.textFaint;
            return (
              <div
                key={r.id}
                className="flex items-center justify-between gap-4 px-5 py-4"
                style={{
                  borderBottom: idx < items.length - 1 ? `1px solid ${theme.border}` : 'none',
                  opacity: r.enabled ? 1 : 0.45,
                }}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate" style={{ color: theme.text }}>
                      {r.note || r.category?.name}
                    </span>
                    <span
                      className="text-xs px-2 py-0.5 rounded-[4px] capitalize"
                      style={{
                        background: theme.surfaceHover,
                        border: `1px solid ${theme.border}`,
                        color: theme.textMuted,
                      }}
                    >
                      {r.frequency}
                    </span>
                  </div>
                  <p
                    className="text-xs mt-1 flex items-center gap-1.5"
                    style={{ color: theme.textFaint }}
                  >
                    <LedgerStamp color={accColor} />
                    <span>{r.account?.name}</span>
                    <span>·</span>
                    <span className="num">Next {formatDate(r.nextDue)}</span>
                    {r.frequency === 'monthly' && (
                      <>
                        <span>·</span>
                        <span className="num">Day {r.dayOfMonth}</span>
                      </>
                    )}
                  </p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span
                    className="font-medium text-[15px] num"
                    style={{ color: r.amount >= 0 ? theme.positive : theme.negative }}
                  >
                    {r.amount > 0 ? `+${fmt(r.amount)}` : fmt(r.amount)}
                  </span>
                  <button
                    type="button"
                    onClick={() => api.toggleRecurring(r.id).then(reload)}
                    className="ui-icon-btn"
                    title={r.enabled ? 'Pause' : 'Resume'}
                  >
                    {r.enabled ? (
                      <Pause size={16} strokeWidth={1.5} />
                    ) : (
                      <Play size={16} strokeWidth={1.5} />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => api.deleteRecurring(r.id).then(reload)}
                    className="ui-icon-btn"
                    title="Delete schedule"
                  >
                    <Trash2 size={16} strokeWidth={1.5} />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
