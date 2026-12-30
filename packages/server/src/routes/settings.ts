import { Router } from 'express';
import { themes, DEFAULT_THEME } from '@dompet/shared';
import type { ThemeName } from '@dompet/shared';
import { readFileSync, writeFileSync } from 'fs';
import { resolve } from 'path';

export const settingsRouter = Router();

const SETTINGS_PATH = resolve(__dirname, '../../settings.json');

interface Settings {
  theme: ThemeName;
  cycleStartDay: number;
  currency: string;
  locale: string;
  dashboardWidgets: string[];
  llmUrl?: string;
  llmApiKey?: string;
  llmModel?: string;
}

function load(): Settings {
  try {
    const s = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    return { theme: DEFAULT_THEME, cycleStartDay: 1, currency: 'IDR', locale: 'id-ID', dashboardWidgets: ['summary', 'accounts', 'expenses', 'cashflow', 'networth', 'recent'], ...s };
  } catch {
    return { theme: DEFAULT_THEME, cycleStartDay: 1, currency: 'IDR', locale: 'id-ID', dashboardWidgets: ['summary', 'accounts', 'expenses', 'cashflow', 'networth', 'recent'] };
  }
}

function save(s: Settings) {
  writeFileSync(SETTINGS_PATH, JSON.stringify(s, null, 2));
}

let settings = load();

settingsRouter.get('/theme', (_req, res) => {
  res.json({ theme: settings.theme, ...themes[settings.theme] });
});

settingsRouter.put('/theme', (req, res) => {
  const name = req.body.theme as ThemeName;
  if (!themes[name]) return res.status(400).json({ error: `Invalid theme. Use: ${Object.keys(themes).join(', ')}` });
  settings.theme = name;
  save(settings);
  res.json({ theme: settings.theme, ...themes[settings.theme] });
});

settingsRouter.get('/themes', (_req, res) => {
  res.json(Object.keys(themes));
});

settingsRouter.get('/cycle-start-day', (_req, res) => {
  res.json({ cycleStartDay: settings.cycleStartDay });
});

settingsRouter.put('/cycle-start-day', (req, res) => {
  const day = parseInt(req.body.cycleStartDay);
  if (!day || day < 1 || day > 28) return res.status(400).json({ error: 'cycleStartDay must be 1-28' });
  settings.cycleStartDay = day;
  save(settings);
  res.json({ cycleStartDay: settings.cycleStartDay });
});

export function getCycleStartDay() { return settings.cycleStartDay; }

settingsRouter.get('/currency', (_req, res) => {
  res.json({ currency: settings.currency, locale: settings.locale });
});

settingsRouter.put('/currency', (req, res) => {
  const { currency, locale } = req.body;
  if (currency) settings.currency = currency;
  if (locale) settings.locale = locale;
  save(settings);
  res.json({ currency: settings.currency, locale: settings.locale });
});

settingsRouter.get('/dashboard-widgets', (_req, res) => {
  res.json({ widgets: settings.dashboardWidgets });
});

settingsRouter.put('/dashboard-widgets', (req, res) => {
  const { widgets } = req.body;
  if (Array.isArray(widgets)) { settings.dashboardWidgets = widgets; save(settings); }
  res.json({ widgets: settings.dashboardWidgets });
});

import { getGoldPrice } from '../services/goldPrice';
import { getExchangeRates } from '../services/exchangeRate';

settingsRouter.get('/gold-price', async (_req, res) => {
  const price = await getGoldPrice();
  res.json(price);
});

// Push notification token storage (for mobile)
let pushTokens: string[] = [];

settingsRouter.post('/push-token', (req, res) => {
  const { token } = req.body;
  if (token && !pushTokens.includes(token)) pushTokens.push(token);
  res.json({ ok: true });
});

settingsRouter.get('/push-tokens', (_req, res) => {
  res.json(pushTokens);
});

export function getPushTokens() { return pushTokens; }

settingsRouter.get('/exchange-rates', async (_req, res) => {
  const rates = await getExchangeRates();
  res.json({ base: 'USD', rates });
});

// LLM config for OCR
settingsRouter.get('/llm', (_req, res) => {
  res.json({ url: settings.llmUrl || 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions', model: settings.llmModel || 'gemini-2.5-flash', hasKey: !!settings.llmApiKey });
});

settingsRouter.put('/llm', (req, res) => {
  const { url, apiKey, model } = req.body;
  if (url !== undefined) settings.llmUrl = url;
  if (apiKey !== undefined) settings.llmApiKey = apiKey;
  if (model !== undefined) settings.llmModel = model;
  save(settings);
  res.json({ url: settings.llmUrl, model: settings.llmModel, hasKey: !!settings.llmApiKey });
});
