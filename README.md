# Dompet 💰

Personal finance manager — self-hosted web app with dashboard, transaction management, and balance reconciliation. Built to replace BudgetBakers Wallet.

## Stack
- **Server**: Express + Prisma + SQLite
- **Web**: React + Vite + TailwindCSS + Recharts
- **Shared**: TypeScript types + Zod validation

## Quick Start

```bash
npm install

cd packages/server
cp .env.example .env
npx prisma migrate dev
npx prisma generate

# Seed data from BudgetBakers CSV export
npx tsx src/seed.ts ~/Downloads/old_finance_data.csv

# Start dev servers
npx tsx src/index.ts        # server on :3000
cd ../web && npx vite       # web on :5173
```

## Backup
```bash
./scripts/backup.sh  # copies dompet.db to ~/backups/
```
