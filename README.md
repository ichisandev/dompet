# Dompet 💰

Personal finance manager — self-hosted web app with dashboard, transaction management, balance reconciliation, budgets, and gold tracking. Built to replace BudgetBakers Wallet.

## Stack
- **Server**: Express + Prisma + SQLite
- **Web**: React + Vite + TailwindCSS + Recharts + Lucide icons
- **Mobile**: Expo 54 + expo-sqlite + expo-router (offline-first)
- **Shared**: TypeScript types + Zod validation

## Features
- Dashboard with account balances, income/expense summary, expense structure pie chart, cash flow bar chart
- Transaction management with filters, pagination, add/edit/soft-delete
- Accounts with colored cards, initial balance, hide/show toggle, rename, delete
- Gold accounts — balance stored in grams, converted to IDR via live Antam price from harga-emas.org
- Budget limits per category group with progress bars and threshold alerts
- Balance reconciliation wizard
- 8 themes: Rosé Pine, Nord, Catppuccin, Tokyo Night, Gruvbox, Dracula, Kanagawa, Everforest

## Quick Start

```bash
npm install

cd packages/server
cp .env.example .env
npx prisma migrate dev
npx prisma generate

# Seed data from BudgetBakers CSV export
npx tsx src/seed.ts ~/old_finance_data.csv

# Start dev servers
npx tsx src/index.ts        # server on :3000
cd ../web && npx vite       # web on :5173
```

## Production (pm2)

```bash
# Server
pm2 start "npx tsx src/index.ts" --name dompet-server --cwd ~/dompet/packages/server

# Web (Vite preview or build + serve via Express)
cd ~/dompet/packages/web && npx vite build
pm2 start "npx vite preview --port 5173" --name dompet-web --cwd ~/dompet/packages/web

pm2 save
```

## Mobile App

```bash
cd packages/mobile

# Dev — test with Expo Go (scan QR code on phone)
npx expo start

# Build APK locally (needs Android SDK)
npx eas build --platform android --profile preview --local

# Build APK via Expo cloud (free tier, needs Expo account)
npx eas build --platform android --profile preview
```

The mobile app syncs with the server over Tailscale. Update `API_URL` in `packages/mobile/lib/sync.ts` if the server IP changes.

## Backup

Hourly backup via pm2 cron, auto-deletes backups older than 7 days:

```bash
# Manual backup
./scripts/backup.sh

# Backups stored in ~/backups/
ls ~/backups/
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | /health | Health check |
| GET/POST/PUT/DELETE | /api/accounts | Account CRUD (color, hidden, assetType, initialBalance) |
| GET/POST | /api/categories | Category CRUD |
| GET/POST | /api/labels | Label CRUD |
| GET/POST/PUT/DELETE | /api/transactions | Transaction CRUD with filters |
| GET | /api/dashboard/balances | Balance per account (gold converted to IDR) |
| GET | /api/dashboard/expense-structure | Spending by category |
| GET | /api/dashboard/cashflow | Income vs expenses (weekly/monthly) |
| GET | /api/dashboard/recent | Last N transactions |
| GET | /api/dashboard/summary | Total income, expenses, net |
| GET/POST/DELETE | /api/budgets | Budget CRUD (multi-category) |
| POST | /api/reconcile | Balance reconciliation |
| GET | /api/reconciliations | Reconciliation history |
| GET/PUT | /api/settings/theme | Get/set theme |
| GET | /api/settings/themes | List available themes |
| GET | /api/settings/gold-price | Current Antam gold price |
