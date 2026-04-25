# Dompet 💰

Personal finance manager — self-hosted web app with dashboard, transaction management, and balance reconciliation. Built to replace BudgetBakers Wallet.

## Stack
- **Server**: Express + Prisma + PostgreSQL
- **Web**: React + Vite + TailwindCSS + Recharts
- **Shared**: TypeScript types + Zod validation

## Quick Start

```bash
# Start PostgreSQL
docker compose up -d db

# Install deps
npm install

# Run migrations & generate Prisma client
cd packages/server
cp .env.example .env  # edit DATABASE_URL if needed
npx prisma migrate dev
npx prisma generate

# Seed data from BudgetBakers CSV export
npx tsx src/seed.ts ~/Downloads/old_finance_data.csv

# Start dev servers
npm run dev          # server on :3000
cd ../web && npx vite  # web on :5173
```

## Production (Docker)
```bash
docker compose up -d
docker compose exec app npx tsx packages/server/src/seed.ts  # first time
```

## Backup
```bash
PGPASSWORD=dompet_dev ./scripts/backup.sh
```
