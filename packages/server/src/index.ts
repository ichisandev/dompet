import dns from 'dns';
import express from 'express';
// @ts-expect-error Express 4 does not catch rejected promises from async handlers
import Layer from 'express/lib/router/layer';
import cors from 'cors';

dns.setDefaultResultOrder('ipv4first');

Layer.prototype.handle_request = function (req: any, res: any, next: any) {
  if (this.handle.length > 3) return next();
  try { Promise.resolve(this.handle(req, res, next)).catch(next); } catch (err) { next(err); }
};
import dotenv from 'dotenv';
import { resolve } from 'path';
import { existsSync } from 'fs';
import { accountsRouter } from './routes/accounts';
import { categoriesRouter } from './routes/categories';
import { labelsRouter } from './routes/labels';
import { transactionsRouter } from './routes/transactions';
import { dashboardRouter } from './routes/dashboard';
import { reconcileRouter } from './routes/reconcile';
import { settingsRouter } from './routes/settings';
import { budgetRouter } from './routes/budgets';
import { recurringRouter } from './routes/recurring';
import { transferRouter } from './routes/transfers';
import { goalsRouter } from './routes/goals';
import { payeesRouter } from './routes/payees';
import { importRouter } from './routes/import';
import { uploadsRouter } from './routes/uploads';
import { ocrRouter } from './routes/ocr';
import { suggestRouter } from './routes/suggest';
import { insightsRouter } from './routes/insights';
import { syncRouter } from './routes/sync';
import { webhookRouter } from './routes/webhook';
import { authMiddleware } from './middleware/auth';
import { errorHandler } from './middleware/error';
import { prisma } from './db';
import rateLimit from 'express-rate-limit';

dotenv.config();

const app = express();
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());
app.use(rateLimit({ windowMs: 60_000, max: 200, standardHeaders: true, legacyHeaders: false }));
app.use(authMiddleware);

app.get('/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ok', db: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', db: 'disconnected' });
  }
});

app.use('/api/accounts', accountsRouter);
app.use('/api/categories', categoriesRouter);
app.use('/api/labels', labelsRouter);
app.use('/api/transactions', transactionsRouter);
app.use('/api/dashboard', dashboardRouter);
app.use('/api/reconcile', reconcileRouter);
app.use('/api/settings', settingsRouter);
app.use('/api/budgets', budgetRouter);
app.use('/api/recurring', recurringRouter);
app.use('/api/transfers', transferRouter);
app.use('/api/goals', goalsRouter);
app.use('/api/payees', payeesRouter);
app.use('/api/import', importRouter);
app.use('/api/transactions', uploadsRouter);
app.use('/api/ocr', ocrRouter);
app.use('/api/suggest', suggestRouter);
app.use('/api/insights', insightsRouter);
app.use('/api/sync', syncRouter);
app.use('/api/webhook', webhookRouter);

// Serve uploaded receipts
app.use('/uploads', express.static(resolve(__dirname, '../uploads')));

app.use(errorHandler);

// Serve web app in production
const webDist = resolve(__dirname, '../../web/dist');
if (existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get('*', (_req, res) => res.sendFile(resolve(webDist, 'index.html')));
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

// Process recurring transactions every hour
setInterval(async () => {
  try { await fetch(`http://localhost:${PORT}/api/recurring/process`, { method: 'POST' }); } catch {}
}, 3600_000);
