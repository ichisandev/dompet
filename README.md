# Dompet 💰

Self-hosted personal finance manager with web dashboard, TUI client, and mobile app.

## Features

- **Dashboard** — 11 widgets: account balances, income/expense summary, expense structure pie chart, cash flow bar chart, income vs expenses area chart, top spending categories, daily spending heatmap, spending trends, net worth over time, savings rate, recent transactions. All toggleable.
- **Transactions** — full CRUD with filters (account, category, label, type, date range, amount range, search), pagination, split transactions, bulk delete/re-categorize, CSV export, trash with restore, receipt photo attachments
- **Calendar** — monthly grid view with daily income/expense totals, recurring transaction indicators, click to drill down
- **Accounts** — colored cards, initial balance, hide/show, reorder, multi-currency (IDR/USD/EUR/GBP/JPY/SGD/MYR with live exchange rates), gold accounts (balance in grams, converted via live Antam price), account-to-account transfers
- **Categories** — color, rename, merge (reassigns all transactions), delete
- **Labels** — colored tags on transactions, rename, delete
- **Payees** — spending per payee with transaction drill-down
- **Budgets** — per-category-group limits with progress bars, threshold alerts, suggestions based on 3-month spending average
- **Savings goals** — target amount, deadline, progress tracking, contribute button
- **Recurring transactions** — monthly/weekly/yearly, auto-process via hourly cron, pause/resume
- **Balance reconciliation** — expected vs actual balance wizard with adjustment transactions
- **CSV import** — upload CSV, map columns, preview, auto-create accounts/categories
- **10 themes** — Rosé Pine, Nord, Catppuccin, Tokyo Night, Gruvbox, Dracula, Kanagawa, Everforest, Rosé Pine Dawn (light), Catppuccin Latte (light)
- **Configurable cycle start day** — set your payday as the budget/dashboard cycle start
- **Currency setting** — IDR, USD, EUR, GBP, JPY, SGD, MYR with locale-aware formatting
- **Dashboard widget customization** — toggle sections on/off, persisted per server
- **Optional auth** — Bearer token authentication across all clients
- **Rate limiting** — 200 requests/min per IP
- **Mobile push notifications** — budget alerts via Expo Push
- **Duplicate detection** — prevents double-entries on sync or double-submit
- **Sync conflict resolution** — server rejects stale updates with 409

## Stack

| Component | Tech |
|-----------|------|
| Server | Express + Prisma + SQLite (WAL mode) |
| Web | React + Vite + TailwindCSS + Recharts |
| TUI | Rust + ratatui + crossterm |
| Mobile | Expo 54 + expo-sqlite + expo-router |
| Shared | TypeScript types + Zod validation |

## Web Pages

Collapsible sidebar with 4 groups:

| Group | Pages |
|-------|-------|
| **Main** | Dashboard, Transactions, Calendar, Accounts |
| **Manage** | Categories, Labels, Payees |
| **Planning** | Budgets, Goals, Recurring |
| **Tools** | Reconcile, Import, Settings |

## TUI Tabs

Nested navigation with sidebar for grouped tabs:

| Top Tab | Sub-tabs |
|---------|----------|
| Dashboard | — |
| Transactions | — |
| Accounts | — |
| Manage | Categories, Labels, Payees |
| Planning | Budgets, Goals, Recurring |
| Tools | Reconcile, Settings |

## Mobile Screens

Bottom tab bar with Feather icons:

| Tab | Content |
|-----|---------|
| 📊 Dashboard | Balances, income/expenses, account list |
| 📋 Transactions | Local SQLite transaction list |
| ➕ Add | Offline-capable transaction form |
| 🎯 Planning | Sub-tabs: Budgets, Goals, Recurring |
| ☰ More | Categories, Labels, Payees, Reconcile, Sync, Settings |

## Quick Start

### Docker (recommended)

```bash
git clone https://github.com/ichisandev/dompet.git
cd dompet
docker compose up -d
```

Open http://localhost:3000. Done.

To enable auth:
```bash
# docker-compose.yml → uncomment AUTH_TOKEN
AUTH_TOKEN=your-secret-token docker compose up -d
```

### Manual

```bash
git clone https://github.com/ichisandev/dompet.git
cd dompet
npm install

# Server
cd packages/server
cp .env.example .env
npx prisma migrate dev
npx tsx src/index.ts        # → http://localhost:3000

# Optional: load sample data
npx tsx src/sample-seed.ts

# Web (dev)
cd ../web
npx vite                    # → http://localhost:5173

# Web (production — served by the server)
npx vite build
```

### TUI Client

```bash
cd packages/tui
cargo build --release

# Run
./target/release/dompet-tui

# With remote server
DOMPET_API_URL=http://your-server:3000 ./target/release/dompet-tui

# With auth
DOMPET_AUTH_TOKEN=your-token ./target/release/dompet-tui
```

The API URL can also be set in the TUI Settings tab (saved to `~/.config/dompet-tui/api_url`).

### Mobile App

```bash
cd packages/mobile

npx expo start              # Scan QR with Expo Go

# Build APK
npx eas build --platform android --profile preview --local
```

Set your server URL in the app: **More → Settings → API URL**.

## Configuration

All via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `file:./dompet.db` | SQLite database path |
| `PORT` | `3000` | Server port |
| `AUTH_TOKEN` | *(none)* | Set to enable Bearer token auth |
| `CORS_ORIGIN` | `*` | Allowed CORS origin |
| `DOMPET_API_URL` | `http://localhost:3000` | TUI: server URL (or set in Settings) |
| `DOMPET_AUTH_TOKEN` | *(none)* | TUI: auth token |
| `EXPO_PUBLIC_API_URL` | `http://localhost:3000/api` | Mobile: initial server URL |

## TUI Keybindings

| Key | Action |
|-----|--------|
| `1-6` / `Tab` | Switch top tabs |
| `←/→` | Switch sub-tabs (Manage/Planning/Tools) |
| `j/k` / `↑↓` | Navigate |
| `a` | Add |
| `e` | Edit / Rename |
| `d` | Delete |
| `t` | Transfer (accounts) / Toggle (recurring) |
| `c` | Contribute (goals) |
| `h` | Toggle hidden (accounts) |
| `/` | Search (transactions) |
| `f` | Filter by type |
| `n/p` | Next/prev page |
| `x` | Toggle trash |
| `u` | Restore from trash |
| `p` | Process due (recurring) |
| `Enter` | Submit / Edit URL |
| `Esc` | Cancel |
| `q` | Quit |

## Backup

```bash
./scripts/backup.sh
# Uses sqlite3 .backup for safe hot backup
# Verifies integrity with PRAGMA integrity_check
# Backups saved to ~/backups/
# Auto-deletes backups older than 7 days
```

With pm2 (hourly automatic):
```bash
pm2 start ecosystem.config.cjs
```

## License

MIT
