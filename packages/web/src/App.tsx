import { useState } from 'react';
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { ThemeProvider, useTheme } from './lib/theme';
import { CurrencyProvider } from './lib/currency';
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
import { LayoutDashboard, ArrowLeftRight, Wallet, Scale, PiggyBank, Settings as SettingsIcon, Repeat, Tag, Bookmark, Target, Users, Upload, ChevronDown, ChevronRight, CalendarDays, ScanLine } from 'lucide-react';

const navGroups = [
  { items: [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/transactions', label: 'Transactions', icon: ArrowLeftRight },
    { to: '/calendar', label: 'Calendar', icon: CalendarDays },
    { to: '/accounts', label: 'Accounts', icon: Wallet },
  ]},
  { label: 'Planning', items: [
    { to: '/budgets', label: 'Budgets', icon: PiggyBank },
    { to: '/goals', label: 'Goals', icon: Target },
    { to: '/recurring', label: 'Recurring', icon: Repeat },
  ]},
  { label: 'Manage', items: [
    { to: '/categories', label: 'Categories', icon: Tag },
    { to: '/labels', label: 'Labels', icon: Bookmark },
    { to: '/payees', label: 'Payees', icon: Users },
  ]},
  { label: 'Tools', items: [
    { to: '/reconcile', label: 'Reconcile', icon: Scale },
    { to: '/import', label: 'Import', icon: Upload },
    { to: '/scan', label: 'Scan', icon: ScanLine },
    { to: '/settings', label: 'Settings', icon: SettingsIcon },
  ]},
];

function Shell() {
  const { theme } = useTheme();
  const location = useLocation();
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const [mobileOpen, setMobileOpen] = useState(false);

  const toggle = (label: string) => setCollapsed(c => ({ ...c, [label]: !c[label] }));

  // Auto-expand group containing active route
  const activeGroup = navGroups.find(g => g.items.some(i => i.to === location.pathname));

  const sidebar = (
    <>
      {navGroups.map((group, gi) => {
          const isCollapsed = group.label ? (collapsed[group.label] ?? false) : false;
          const isActive = group === activeGroup;
          return (
            <div key={gi}>
              {group.label && (
                <button onClick={() => toggle(group.label!)}
                  className="flex items-center gap-1 w-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wider mt-3 mb-0.5"
                  style={{ color: theme.textFaint }}>
                  {isCollapsed ? <ChevronRight size={12} /> : <ChevronDown size={12} />}
                  {group.label}
                </button>
              )}
              {!isCollapsed && group.items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg text-sm transition-colors"
                  style={({ isActive }) => ({
                    background: isActive ? theme.primary : 'transparent',
                    color: isActive ? theme.bg : theme.textMuted,
                  })}
                >
                  <item.icon size={16} />
                  {item.label}
                </NavLink>
              ))}
            </div>
          );
        })}
      </>
    );

  return (
    <div className="flex h-screen" style={{ background: theme.bg, color: theme.text }}>
      {/* Desktop sidebar */}
      <nav className="hidden md:flex w-52 flex-col p-3 gap-0.5 shrink-0 overflow-y-auto" style={{ background: theme.surface, borderRight: `1px solid ${theme.border}` }}>
        <h1 className="text-lg font-bold mb-4 px-3" style={{ color: theme.primary }}>
          <Wallet size={18} className="inline mr-2" />Dompet
        </h1>
        {sidebar}
      </nav>

      {/* Mobile header + overlay */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="md:hidden flex items-center gap-3 p-3 shrink-0" style={{ background: theme.surface, borderBottom: `1px solid ${theme.border}` }}>
          <button onClick={() => setMobileOpen(!mobileOpen)} style={{ color: theme.textMuted }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg>
          </button>
          <span className="font-bold" style={{ color: theme.primary }}>Dompet</span>
        </div>
        {mobileOpen && (
          <div className="md:hidden absolute inset-0 z-50 flex" onClick={() => setMobileOpen(false)}>
            <nav className="w-64 h-full p-3 overflow-y-auto" style={{ background: theme.surface }} onClick={e => e.stopPropagation()}>
              <h1 className="text-lg font-bold mb-4 px-3" style={{ color: theme.primary }}>Dompet</h1>
              <div onClick={() => setMobileOpen(false)}>{sidebar}</div>
            </nav>
            <div className="flex-1" style={{ background: 'rgba(0,0,0,0.5)' }} />
          </div>
        )}
        <main className="flex-1 overflow-y-auto p-4 md:p-6">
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
