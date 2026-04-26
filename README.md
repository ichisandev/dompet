# Dompet 💰

Self-hosted personal finance manager with web dashboard, TUI client, and mobile app.

## Features

- **Dashboard** — account balances, income/expense summary, expense structure pie chart, cash flow bar chart, net worth over time, spending trends, savings rate
- **Transactions** — full CRUD with filters (account, category, label, type, date range, amount range, search), pagination, split transactions, bulk delete/re-categorize, CSV export, trash with restore
- **Accounts** — colored cards, initial balance, hide/show, reorder, gold accounts (balance in grams, converted to IDR via live Antam price)
- **Categories** — color, rename, merge (reassigns all transactions), delete
- **Labels** — colored tags on transactions, rename, delete
- **Budgets** — per-category-group limits with progress bars, threshold alerts, suggestions based on 3-month spending average
- **Recurring transactions** — monthly/weekly/yearly, auto-process via cron, pause/resume
- **Transfers** — atomic account-to-account transfers, excluded from income/expense reports
- **Balance reconciliation** — expected vs actual balance wizard with adjustment transactions
- **Savings goals** — target amount, deadline, progress tracking, contribute button
- **Payee tracking** — spending per payee with transaction drill-down
- **CSV import** — upload CSV, map columns, auto-create accounts/categories
- **10 themes** — Rosé Pine, Nord, Catppuccin, Tokyo Night, Gruvbox, Dracula, Kanagawa, Everforest, Rosé Pine Dawn (light), Catppuccin Latte (light)
- **Configurable cycle start day** — set your payday as the budget/dashboard cycle start
- **Currency setting** — IDR, USD, EUR, GBP, JPY, SGD, MYR
- **Dashboard widget customization** — toggle sections on/off
- **Optional auth** — Bearer token authentication
- **Mobile push notifications** — budget alerts via Expo Push

## Stack

| Component | Tech |
|-----------|------|
| Server | Express + Prisma + SQLite |
| Web | React + Vite + TailwindCSS + Recharts |
| TUI | Rust + ratatui + crossterm |
| Mobile | Expo 54 + expo-sqlite + expo-router |
| Shared | TypeScript types + Zod validation |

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

### Mobile App

```bash
cd packages/mobile

# Set your server URL
export EXPO_PUBLIC_API_URL=http://your-server:3000/api

npx expo start              # Scan QR with Expo Go

# Build APK
npx eas build --platform android --profile preview --local
```

## Configuration

All via environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `DATABASE_URL` | `file:./dompet.db` | SQLite database path |
| `PORT` | `3000` | Server port |
| `AUTH_TOKEN` | *(none)* | Set to enable Bearer token auth |
| `CORS_ORIGIN` | `*` | Allowed CORS origin |
| `DOMPET_API_URL` | `http://localhost:3000` | TUI: server URL |
| `DOMPET_AUTH_TOKEN` | *(none)* | TUI: auth token |
| `EXPO_PUBLIC_API_URL` | `http://localhost:3000/api` | Mobile: server URL |

## TUI Keybindings

| Key | Action |
|-----|--------|
| `1-7` / `Tab` | Switch tabs |
| `j/k` / `↑↓` | Navigate |
| `a` | Add |
| `e` | Edit (transactions) |
| `d` | Delete |
| `t` | Transfer (accounts) / Toggle (recurring) |
| `h` | Toggle hidden (accounts) |
| `/` | Search (transactions) |
| `f` | Filter by type |
| `n/p` | Next/prev page |
| `x` | Toggle trash |
| `u` | Restore from trash |
| `h/l` / `←→` | Change value (settings/forms) |
| `Enter` | Submit |
| `Esc` | Cancel |
| `q` | Quit |

## Backup

```bash
./scripts/backup.sh
# Backups saved to ~/backups/ with integrity verification
# Auto-deletes backups older than 7 days
```

## License

MIT
