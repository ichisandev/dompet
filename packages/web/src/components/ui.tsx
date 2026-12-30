import { useState, useRef, useEffect, ReactNode } from 'react';
import { AlertTriangle, Check, Info, X } from 'lucide-react';
import { useTheme } from '../lib/theme';

export function LedgerStamp({
  color,
  gold = false,
  size = 6,
}: {
  color: string;
  gold?: boolean;
  size?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="inline-block shrink-0"
      style={{
        width: size,
        height: size,
        borderRadius: 2,
        backgroundColor: gold ? '#d4a054' : color,
        boxShadow: gold ? '0 0 0 1px rgba(212, 160, 84, 0.35)' : undefined,
      }}
    />
  );
}

export function ColorStampPicker({
  colors,
  value,
  onChange,
  label = 'Change color',
}: {
  colors: string[];
  value: number;
  onChange: (idx: number) => void;
  label?: string;
}) {
  const { theme } = useTheme();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, [open]);

  const current = colors[value % colors.length] || theme.primary;

  return (
    <div ref={ref} className="relative inline-flex items-center">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        title={label}
        aria-label={label}
        className="w-6 h-6 rounded-[6px] inline-flex items-center justify-center cursor-pointer transition-colors"
        style={{ background: open ? theme.surfaceHover : 'transparent' }}
      >
        <span
          className="inline-block"
          style={{
            width: 10,
            height: 10,
            borderRadius: 2,
            backgroundColor: current,
            border: `1px solid ${theme.border}`,
          }}
        />
      </button>
      {open && (
        <div
          className="absolute left-0 top-8 z-30 flex items-center gap-1.5 p-2 rounded-[10px]"
          style={{
            background: theme.surface,
            border: `1px solid ${theme.border}`,
            boxShadow: theme.isLight ? '0 8px 24px rgba(0,0,0,0.08)' : '0 8px 24px rgba(0,0,0,0.4)',
          }}
        >
          {colors.map((c, i) => (
            <button
              key={i}
              type="button"
              onClick={() => {
                onChange(i);
                setOpen(false);
              }}
              aria-label={`Color ${i + 1}`}
              className="w-4 h-4 rounded-[3px] cursor-pointer transition-transform active:scale-95"
              style={{
                backgroundColor: c,
                outline: value % colors.length === i ? `1.5px solid ${theme.text}` : 'none',
                outlineOffset: 1,
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  const { theme } = useTheme();
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1
          className="text-[28px] leading-[1.15] font-medium tracking-[-0.015em]"
          style={{ color: theme.text }}
        >
          {title}
        </h1>
        {subtitle && (
          <p className="text-xs num mt-1" style={{ color: theme.textFaint }}>
            {subtitle}
          </p>
        )}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function InlineNotice({
  tone = 'info',
  message,
  onDismiss,
}: {
  tone?: 'info' | 'warn' | 'positive';
  message: string;
  onDismiss?: () => void;
}) {
  const { theme } = useTheme();
  const accent =
    tone === 'positive'
      ? theme.positive
      : tone === 'warn'
        ? theme.negative
        : theme.primary;
  const Icon = tone === 'positive' ? Check : tone === 'warn' ? AlertTriangle : Info;

  return (
    <div
      role="status"
      className="flex items-start justify-between gap-3 rounded-[10px] px-4 py-3 text-sm"
      style={{
        background: theme.surface,
        border: `1px solid ${theme.border}`,
        borderLeft: `2px solid ${accent}`,
      }}
    >
      <div className="flex items-start gap-2.5 min-w-0">
        <Icon size={16} strokeWidth={1.5} className="shrink-0 mt-0.5" style={{ color: accent }} />
        <p className="whitespace-pre-line" style={{ color: theme.text }}>
          {message}
        </p>
      </div>
      {onDismiss && (
        <button type="button" onClick={onDismiss} className="ui-icon-btn shrink-0" aria-label="Dismiss">
          <X size={16} strokeWidth={1.5} />
        </button>
      )}
    </div>
  );
}
