import { useEffect, useState } from 'react';
import { api } from '../lib/api';
import { useTheme } from '../lib/theme';
import { useCurrency } from '../lib/currency';
import { formatDate } from '../lib/utils';
import { PageHeader } from '../components/ui';

export default function Payees() {
  const { theme } = useTheme();
  const { format: fmt } = useCurrency();
  const [payees, setPayees] = useState<any[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<any[]>([]);

  useEffect(() => {
    api.getPayees().then(setPayees);
  }, []);

  const selectPayee = async (name: string) => {
    setSelected(selected === name ? null : name);
    if (selected !== name) {
      api.getPayeeTransactions(name).then(setTransactions);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Payees"
        subtitle={`${payees.length} recorded payee${payees.length === 1 ? '' : 's'}`}
      />

      {payees.length === 0 ? (
        <p className="text-sm" style={{ color: theme.textFaint }}>
          No payees yet — add a payee when recording transactions
        </p>
      ) : (
        <div
          className="rounded-[12px] overflow-hidden"
          style={{ background: theme.surface, border: `1px solid ${theme.border}` }}
        >
          {payees.map((p, idx) => {
            const active = selected === p.name;
            return (
              <div
                key={p.name}
                style={{
                  borderBottom: idx < payees.length - 1 ? `1px solid ${theme.border}` : 'none',
                }}
              >
                <button
                  type="button"
                  onClick={() => selectPayee(p.name)}
                  className="w-full flex items-center justify-between px-4 h-12 text-left cursor-pointer ui-row-hover"
                  style={{ background: active ? theme.surfaceHover : 'transparent' }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-sm font-medium truncate" style={{ color: theme.text }}>
                      {p.name}
                    </span>
                    <span className="text-xs num shrink-0" style={{ color: theme.textFaint }}>
                      {p.count} {p.count === 1 ? 'entry' : 'entries'}
                    </span>
                  </div>
                  <span
                    className="text-sm font-medium num shrink-0"
                    style={{ color: p.total >= 0 ? theme.positive : theme.negative }}
                  >
                    {p.total > 0 ? `+${fmt(p.total)}` : fmt(p.total)}
                  </span>
                </button>

                {active && (
                  <div
                    className="px-4 py-2 space-y-1"
                    style={{
                      background: theme.bg,
                      borderTop: `1px solid ${theme.border}`,
                    }}
                  >
                    {transactions.map((t) => (
                      <div
                        key={t.id}
                        className="flex items-center justify-between py-2 text-sm"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <span className="text-xs num shrink-0" style={{ color: theme.textFaint }}>
                            {formatDate(t.date)}
                          </span>
                          <span className="truncate" style={{ color: theme.textMuted }}>
                            {t.note || t.category?.name}
                          </span>
                        </div>
                        <span
                          className="text-sm num shrink-0"
                          style={{ color: t.amount >= 0 ? theme.positive : theme.negative }}
                        >
                          {t.amount > 0 ? `+${fmt(t.amount)}` : fmt(t.amount)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
