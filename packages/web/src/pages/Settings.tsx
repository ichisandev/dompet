import { useTheme } from '../lib/theme';
import { themes } from '@dompet/shared';
import type { ThemeName } from '@dompet/shared';

export default function Settings() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="space-y-6 max-w-2xl">
      <h2 className="text-2xl font-bold">Settings</h2>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>Theme</h3>
        <div className="flex gap-4">
          {(Object.keys(themes) as ThemeName[]).map((name) => {
            const t = themes[name];
            const active = theme.name === name;
            return (
              <button
                key={name}
                onClick={() => setTheme(name)}
                className="rounded-xl p-4 w-48 text-left transition-all"
                style={{
                  background: t.surface,
                  border: `2px solid ${active ? t.primary : t.border}`,
                  boxShadow: active ? `0 0 0 2px ${t.primary}40` : 'none',
                }}
              >
                <p className="font-semibold capitalize mb-3" style={{ color: t.text }}>{name}</p>
                <div className="flex gap-1.5 mb-2">
                  {t.accent.slice(0, 6).map((c, i) => (
                    <div key={i} className="w-5 h-5 rounded-full" style={{ background: c }} />
                  ))}
                </div>
                <div className="flex gap-2 text-xs mt-2">
                  <span className="px-2 py-0.5 rounded" style={{ background: t.positive, color: t.bg }}>+Income</span>
                  <span className="px-2 py-0.5 rounded" style={{ background: t.negative, color: t.bg }}>-Expense</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-3">
        <h3 className="font-semibold" style={{ color: theme.textMuted }}>Preview</h3>
        <div className="rounded-xl p-4" style={{ background: theme.surface, border: `1px solid ${theme.border}` }}>
          <div className="flex gap-3 mb-3">
            {theme.accent.slice(0, 5).map((c, i) => (
              <div key={i} className="flex-1 rounded-lg p-3 text-center text-xs font-semibold" style={{ background: `${c}20`, color: c, border: `1px solid ${c}40` }}>
                Account {i + 1}
              </div>
            ))}
          </div>
          <div className="flex justify-between py-2" style={{ borderBottom: `1px solid ${theme.border}` }}>
            <span style={{ color: theme.text }}>Sample transaction</span>
            <span style={{ color: theme.negative }}>-Rp50,000</span>
          </div>
          <div className="flex justify-between py-2">
            <span style={{ color: theme.text }}>Income entry</span>
            <span style={{ color: theme.positive }}>+Rp200,000</span>
          </div>
        </div>
      </div>
    </div>
  );
}
