import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function Calendar() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [days, setDays] = useState<Record<string, { income: number; expenses: number; items: any[] }>>({});
  const [recurring, setRecurring] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const start = new Date(year, month, 1).toISOString().slice(0, 10);
    const end = new Date(year, month + 1, 0).toISOString().slice(0, 10);
    api.getTransactions({ startDate: start, endDate: end, limit: '500' }).then(res => {
      const map: Record<string, { income: number; expenses: number; items: any[] }> = {};
      for (const t of res.data) {
        if (t.transfer) continue;
        const d = new Date(t.date).toISOString().slice(0, 10);
        if (!map[d]) map[d] = { income: 0, expenses: 0, items: [] };
        map[d].items.push(t);
        if (t.amount >= 0) map[d].income += t.amount;
        else map[d].expenses += Math.abs(t.amount);
      }
      setDays(map);
    });
    api.getRecurring().then(r => setRecurring(r.filter((x: any) => x.enabled)));
  }, [year, month]);

  const prev = () => { if (month === 0) { setMonth(11); setYear(year - 1); } else setMonth(month - 1); };
  const next = () => { if (month === 11) { setMonth(0); setYear(year + 1); } else setMonth(month + 1); };

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month).toLocaleString('default', { month: 'long', year: 'numeric' });

  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const isRecurringDay = (d: number) => recurring.some(r => {
    if (r.frequency === 'monthly') return r.dayOfMonth === d;
    if (r.frequency === 'weekly') return new Date(year, month, d).getDay() === (r.dayOfWeek % 7);
    return false;
  });

  const selectedData = selected ? days[selected] : null;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Calendar</h2>
        <div className="flex items-center gap-3">
          <button onClick={prev} style={{ color: theme.textMuted }}><ChevronLeft size={20} /></button>
          <span className="font-semibold min-w-[160px] text-center">{monthName}</span>
          <button onClick={next} style={{ color: theme.textMuted }}><ChevronRight size={20} /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 gap-1">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <div key={d} className="text-center text-xs py-1 font-semibold" style={{ color: theme.textFaint }}>{d}</div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const data = days[key];
          const isToday = key === new Date().toISOString().slice(0, 10);
          const hasRecurring = isRecurringDay(d);
          const isSelected = selected === key;

          return (
            <div key={i} onClick={() => setSelected(isSelected ? null : key)}
              className="rounded-lg p-1.5 cursor-pointer min-h-[70px] transition-colors"
              style={{
                background: isSelected ? theme.surfaceHover : theme.surface,
                border: isToday ? `2px solid ${theme.primary}` : `1px solid ${theme.border}`,
              }}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold" style={{ color: isToday ? theme.primary : theme.textMuted }}>{d}</span>
                {hasRecurring && <span className="text-xs" title="Recurring">🔄</span>}
              </div>
              {data && (
                <div className="mt-1">
                  {data.income > 0 && <p className="text-xs truncate" style={{ color: theme.positive }}>+{fmt(data.income)}</p>}
                  {data.expenses > 0 && <p className="text-xs truncate" style={{ color: theme.negative }}>-{fmt(data.expenses)}</p>}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {selectedData && (
        <div className="rounded-xl p-4 space-y-1" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <p className="text-sm font-semibold mb-2" style={{ color: theme.textMuted }}>{selected}</p>
          {selectedData.items.map((t: any) => (
            <div key={t.id} className="flex items-center justify-between py-1 text-sm">
              <div>
                <span>{t.note || t.category?.name}</span>
                <span className="text-xs ml-2" style={{ color: theme.textFaint }}>{t.account?.name}</span>
              </div>
              <span className="font-semibold" style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}>{fmt(t.amount)}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
