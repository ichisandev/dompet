import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { LedgerStamp, PageHeader } from '../components/ui';
import { ChevronLeft, ChevronRight, Repeat } from 'lucide-react';

function toLocalKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export default function Calendar() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [year, setYear] = useState(new Date().getFullYear());
  const [month, setMonth] = useState(new Date().getMonth());
  const [days, setDays] = useState<
    Record<string, { income: number; expenses: number; items: any[] }>
  >({});
  const [recurring, setRecurring] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);

  useEffect(() => {
    const start = toLocalKey(new Date(year, month, 1));
    const end = toLocalKey(new Date(year, month + 1, 0));
    api.getTransactions({ startDate: start, endDate: end, limit: '500' }).then((res) => {
      const map: Record<string, { income: number; expenses: number; items: any[] }> = {};
      for (const t of res.data) {
        if (t.transfer) continue;
        const d = toLocalKey(new Date(t.date));
        if (!map[d]) map[d] = { income: 0, expenses: 0, items: [] };
        map[d].items.push(t);
        if (t.amount >= 0) map[d].income += t.amount;
        else map[d].expenses += Math.abs(t.amount);
      }
      setDays(map);
    });
    api.getRecurring().then((r) => setRecurring(r.filter((x: any) => x.enabled)));
  }, [year, month]);

  const prev = () => {
    if (month === 0) {
      setMonth(11);
      setYear(year - 1);
    } else setMonth(month - 1);
  };
  const next = () => {
    if (month === 11) {
      setMonth(0);
      setYear(year + 1);
    } else setMonth(month + 1);
  };

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const monthName = new Date(year, month).toLocaleString('default', {
    month: 'long',
    year: 'numeric',
  });
  const todayKey = toLocalKey(new Date());

  const cells: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const isRecurringDay = (d: number) =>
    recurring.some((r) => {
      if (r.frequency === 'monthly') return r.dayOfMonth === d;
      if (r.frequency === 'weekly')
        return new Date(year, month, d).getDay() === r.dayOfWeek % 7;
      return false;
    });

  const selectedData = selected ? days[selected] : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Calendar"
        actions={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={prev}
              className="ui-btn ui-btn-sm ui-btn-secondary"
              aria-label="Previous month"
            >
              <ChevronLeft size={16} strokeWidth={1.5} />
            </button>
            <span
              className="text-sm font-medium min-w-[148px] text-center"
              style={{ color: theme.text }}
            >
              {monthName}
            </span>
            <button
              type="button"
              onClick={next}
              className="ui-btn ui-btn-sm ui-btn-secondary"
              aria-label="Next month"
            >
              <ChevronRight size={16} strokeWidth={1.5} />
            </button>
          </div>
        }
      />

      <div className="grid grid-cols-7 gap-2">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="text-xs px-2 py-1" style={{ color: theme.textFaint }}>
            {d}
          </div>
        ))}
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const key = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          const data = days[key];
          const isToday = key === todayKey;
          const hasRecurring = isRecurringDay(d);
          const isSelected = selected === key;

          return (
            <button
              type="button"
              key={i}
              onClick={() => setSelected(isSelected ? null : key)}
              className="rounded-[8px] p-2.5 text-left cursor-pointer min-h-[84px] flex flex-col justify-between transition-colors"
              style={{
                background: isSelected ? theme.surfaceHover : theme.surface,
                border: `1px solid ${isToday ? theme.primary : theme.border}`,
              }}
            >
              <div className="flex items-center justify-between w-full">
                <span
                  className="text-xs num font-medium"
                  style={{ color: isToday ? theme.primary : theme.textMuted }}
                >
                  {d}
                </span>
                {hasRecurring && (
                  <span title="Recurring scheduled">
                    <Repeat size={13} strokeWidth={1.5} style={{ color: theme.textFaint }} />
                  </span>
                )}
              </div>
              {data && (
                <div className="space-y-0.5 mt-2">
                  {data.income > 0 && (
                    <p className="text-[11px] num truncate" style={{ color: theme.positive }}>
                      +{fmt(data.income)}
                    </p>
                  )}
                  {data.expenses > 0 && (
                    <p className="text-[11px] num truncate" style={{ color: theme.negative }}>
                      -{fmt(data.expenses)}
                    </p>
                  )}
                </div>
              )}
            </button>
          );
        })}
      </div>

      {selectedData && (
        <div className="ui-card">
          <p className="text-xs num mb-3" style={{ color: theme.textFaint }}>
            {selected}
          </p>
          <div>
            {selectedData.items.map((t: any, idx: number) => {
              const accColor =
                theme.accent[(t.account?.color ?? 0) % theme.accent.length] || theme.textFaint;
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between py-2.5 text-sm"
                  style={{
                    borderBottom:
                      idx < selectedData.items.length - 1 ? `1px solid ${theme.border}` : 'none',
                  }}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <LedgerStamp color={accColor} />
                    <span className="truncate" style={{ color: theme.text }}>
                      {t.note || t.category?.name}
                    </span>
                    <span className="text-xs shrink-0" style={{ color: theme.textFaint }}>
                      {t.account?.name}
                    </span>
                  </div>
                  <span
                    className="font-medium num shrink-0"
                    style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}
                  >
                    {t.amount > 0 ? `+${fmt(t.amount)}` : fmt(t.amount)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
