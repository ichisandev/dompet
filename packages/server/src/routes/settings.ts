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
}

function load(): Settings {
  try {
    return JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
  } catch {
    return { theme: DEFAULT_THEME, cycleStartDay: 1 };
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

import { getGoldPrice } from '../services/goldPrice';

settingsRouter.get('/gold-price', async (_req, res) => {
  const price = await getGoldPrice();
  res.json(price);
});
