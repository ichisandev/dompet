import { useState } from 'react';
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { ThemeProvider, useTheme } from './lib/theme';
import { CurrencyProvider } from './lib/currency';
import { LedgerStamp } from './components/ui';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Calendar from './pages/Calendar';
import Accounts from './pages/Accounts';
import Reconcile from './pages/Reconcile';
import Budgets from './pages/Budgets';
import Recurring from './pages/Recurring';
import Goals from './pages/Goals';
import Payees from './pages/Payees';
import Import from './pages/Import';
import Scan from './pages/Scan';
import Categories from './pages/Categories';
import Labels from './pages/Labels';
import Settings from './pages/Settings';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  Scale,
  PiggyBank,
  Settings as SettingsIcon,
  Repeat,
  Tag,
  Bookmark,
  Target,
  Users,
  Upload,
  ChevronDown,
  ChevronRight,
  CalendarDays,
  ScanLine,
  Menu,
  X,
} from 'lucide-react';

const navGroups = [
  {
    items: [
      { to: '/', label: 'Dashboard', icon: LayoutDashboard },
      { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
      { to: '/calendar', label: 'Calendar', icon: CalendarDays },
      { to: '/accounts', label: 'Accounts', icon: Wallet },
    ],
  },
  {
    label: 'Planning',
    items: [
      { to: '/budgets', label: 'Budgets', icon: PiggyBank },
      { to: '/goals', label: 'Goals', icon: Target },
      { to: '/recurring', label: 'Recurring', icon: Repeat },
    ],
  },
  {
    label: 'Manage',
    items: [
      { to: '/categories', label: 'Categories', icon: Tag },
      { to: '/labels', label: 'Labels', icon: Bookmark },
      { to: '/payees', label: 'Payees', icon: Users },
    ],
  },
  {
    label: 'Tools',
    items: [
      { to: '/reconcile', label: 'Reconcile', icon: Scale },
      { to: '/import', label: 'Import', icon: Upload },
      { to: '/scan', label: 'Scan', icon: ScanLine },
      { to: '/settings', label: 'Settings', icon: SettingsIcon },
    ],
  },
];

function BrandMark() {
  const { theme } = useTheme();
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <svg
        width="18"
        height="18"
        viewBox="0 0 24 24"
        fill="none"
        aria-hidden="true"
        className="shrink-0"
      >
        <rect
          x="2.5"
          y="4.5"
          width="19"
          height="15"
          rx="3"
          stroke={theme.text}
          strokeWidth="1.5"
        />
        <line
          x1="2.5"
          y1="9.5"
          x2="21.5"
          y2="9.5"
          stroke={theme.text}
          strokeOpacity="0.35"
          strokeWidth="1.25"
        />
        <rect x="15" y="12.5" width="3.5" height="3.5" rx="0.75" fill={theme.primary} />
      </svg>
      <span
        className="text-[16px] leading-none font-medium tracking-[-0.01em]"
        style={{ color: theme.text }}
      >
        Dompet
      </span>
    </span>
  );
}

function Shell() {
  const { theme } = useTheme();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggle = (label: string) => setCollapsed((c) => ({ ...c, [label]: !c[label] }));

  const sidebar = (
    <div className="flex flex-col">
      {navGroups.map((group, gi) => {
        const isCollapsed = group.label ? (collapsed[group.label] ?? false) : false;
        return (
          <div key={gi}>
            {group.label && (
              <button
                type="button"
                onClick={() => toggle(group.label!)}
                className="flex items-center justify-between w-full px-3 mt-6 mb-2 text-xs font-normal cursor-pointer transition-colors"
                style={{ color: theme.textFaint }}
              >
                <span>{group.label}</span>
                {isCollapsed ? (
                  <ChevronRight size={14} strokeWidth={1.5} />
                ) : (
                  <ChevronDown size={14} strokeWidth={1.5} />
                )}
              </button>
            )}
            {!isCollapsed && (
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className="flex items-center gap-2.5 h-9 px-3 rounded-[8px] text-[14px] transition-colors"
                    style={({ isActive }) => ({
                      background: isActive ? theme.surfaceHover : 'transparent',
                      color: isActive ? theme.text : theme.textMuted,
                      fontWeight: isActive ? 500 : 400,
                      border: `1px solid ${isActive ? theme.border : 'transparent'}`,
                      boxShadow: isActive
                        ? theme.isLight
                          ? '0 1px 2px rgba(0,0,0,0.04)'
                          : 'inset 0 1px 0 rgba(255,255,255,0.07)'
                        : 'none',
                    })}
                  >
                    {({ isActive }) => (
                      <>
                        <span className="w-4 h-4 flex items-center justify-center shrink-0">
                          <item.icon
                            size={16}
                            strokeWidth={1.5}
                            style={{ color: isActive ? theme.text : theme.textFaint }}
                          />
                        </span>
                        <span className="flex-1 truncate">{item.label}</span>
                        {isActive && <LedgerStamp color={theme.primary} size={5} />}
                      </>
                    )}
                  </NavLink>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );

  return (
    <div className="flex h-screen" style={{ background: theme.bg, color: theme.text }}>
      {/* Desktop sidebar */}
      <nav
        aria-label="Primary"
        className="hidden md:flex w-[248px] flex-col p-4 shrink-0 overflow-y-auto"
        style={{ background: theme.bgDeep, borderRight: `1px solid ${theme.border}` }}
      >
        <div className="h-9 px-3 mb-4 flex items-center">
          <BrandMark />
        </div>
        {sidebar}
      </nav>

      {/* Mobile header + content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <header
          className="md:hidden flex items-center justify-between h-14 px-4 shrink-0"
          style={{ background: theme.bgDeep, borderBottom: `1px solid ${theme.border}` }}
        >
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="ui-icon-btn"
              aria-label="Open menu"
            >
              <Menu size={18} strokeWidth={1.5} />
            </button>
            <BrandMark />
          </div>
        </header>

        {mobileOpen && (
          <div
            className="md:hidden fixed inset-0 z-50 flex"
            onClick={() => setMobileOpen(false)}
          >
            <nav
              aria-label="Mobile"
              className="w-[260px] h-full p-4 overflow-y-auto"
              style={{
                background: theme.bgDeep,
                borderRight: `1px solid ${theme.border}`,
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="h-9 px-3 mb-4 flex items-center justify-between">
                <BrandMark />
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  className="ui-icon-btn"
                  aria-label="Close menu"
                >
                  <X size={16} strokeWidth={1.5} />
                </button>
              </div>
              <div onClick={() => setMobileOpen(false)}>{sidebar}</div>
            </nav>
            <div className="flex-1" style={{ background: 'rgba(0,0,0,0.55)' }} />
          </div>
        )}

        <main className="flex-1 overflow-y-auto px-5 py-6 md:px-8 md:py-8">
          <div key={location.pathname} className="mx-auto w-full max-w-[1440px] ui-page-enter">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/calendar" element={<Calendar />} />
              <Route path="/accounts" element={<Accounts />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/labels" element={<Labels />} />
              <Route path="/payees" element={<Payees />} />
              <Route path="/budgets" element={<Budgets />} />
              <Route path="/recurring" element={<Recurring />} />
              <Route path="/goals" element={<Goals />} />
              <Route path="/reconcile" element={<Reconcile />} />
              <Route path="/import" element={<Import />} />
              <Route path="/scan" element={<Scan />} />
              <Route path="/settings" element={<Settings />} />
            </Routes>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <CurrencyProvider>
        <Shell />
      </CurrencyProvider>
    </ThemeProvider>
  );
}
