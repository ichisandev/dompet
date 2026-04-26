import { Router } from 'express';
import { prisma } from '../db';
import { themes, DEFAULT_THEME } from '@dompet/shared';
import type { ThemeName } from '@dompet/shared';

export const settingsRouter = Router();

// Simple key-value settings stored in a JSON file next to the DB
// For now, use in-memory with a default — can persist later
let currentTheme: ThemeName = DEFAULT_THEME;

settingsRouter.get('/theme', (_req, res) => {
  res.json({ theme: currentTheme, ...themes[currentTheme] });
});

settingsRouter.put('/theme', (req, res) => {
  const name = req.body.theme as ThemeName;
  if (!themes[name]) return res.status(400).json({ error: 'Invalid theme. Use: rosepine, nord' });
  currentTheme = name;
  res.json({ theme: currentTheme, ...themes[currentTheme] });
});

settingsRouter.get('/themes', (_req, res) => {
  res.json(Object.keys(themes));
});
