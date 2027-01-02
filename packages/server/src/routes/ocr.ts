import { Router } from 'express';
import multer from 'multer';
import { resolve } from 'path';
import { existsSync, mkdirSync, readFileSync } from 'fs';
import Tesseract from 'tesseract.js';
import { prisma } from '../db';

const uploadDir = resolve(__dirname, '../../uploads/ocr');
if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });

export const ocrRouter = Router();

// Settings for LLM endpoint
const SETTINGS_PATH = resolve(__dirname, '../../settings.json');

function getLlmConfig(): { url: string; apiKey: string; model: string } | null {
  try {
    const s = JSON.parse(readFileSync(SETTINGS_PATH, 'utf-8'));
    if (s.llmUrl && s.llmApiKey) return { url: s.llmUrl, apiKey: s.llmApiKey, model: s.llmModel || 'gemini-2.5-flash' };
  } catch {}
  return null;
}

// Parse e-wallet history screenshot → multiple transactions
ocrRouter.post('/scan-history', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

  const imagePath = req.file.path;
  const llm = getLlmConfig();

  let transactions;
  if (llm) {
    transactions = await parseLlm(imagePath, llm, 'history');
  } else {
    const { data: { text } } = await Tesseract.recognize(imagePath, 'ind+eng');
    transactions = parseHistoryText(text);
  }

  const marked = await markDuplicates(transactions);
  res.json({ transactions: marked, method: llm ? 'llm' : 'tesseract' });
});

// Parse single receipt → one transaction
ocrRouter.post('/scan-receipt', upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image uploaded' });

  const imagePath = req.file.path;
  const llm = getLlmConfig();

  let transaction;
  if (llm) {
    const transactions = await parseLlm(imagePath, llm, 'receipt');
    transaction = transactions[0] || null;
  } else {
    const { data: { text } } = await Tesseract.recognize(imagePath, 'ind+eng');
    transaction = parseReceiptText(text);
  }

  if (transaction) {
    const [marked] = await markDuplicates([transaction]);
    return res.json({ transaction: marked, method: llm ? 'llm' : 'tesseract' });
  }
  res.json({ transaction: null, method: llm ? 'llm' : 'tesseract' });
});

// Check each parsed transaction against DB for duplicates
async function markDuplicates(transactions: any[]): Promise<any[]> {
  return Promise.all(transactions.map(async (tx) => {
    if (!tx.date || !tx.amount) return { ...tx, duplicate: false };
    const txDate = new Date(tx.date);
    const existing = await prisma.transaction.findFirst({
      where: {
        amount: tx.amount,
        date: { gte: new Date(txDate.getTime() - 86400000), lte: new Date(txDate.getTime() + 86400000) },
        deletedAt: null,
        ...(tx.note ? { note: { contains: tx.note.slice(0, 20) } } : {}),
      },
    });
    return { ...tx, duplicate: !!existing };
  }));
}

// LLM vision parsing
async function parseLlm(imagePath: string, config: { url: string; apiKey: string; model: string }, mode: 'history' | 'receipt') {
  const imageBase64 = readFileSync(imagePath).toString('base64');
  const ext = imagePath.split('.').pop()?.toLowerCase() || 'png';
  const mime = ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg' : 'image/png';

  const prompt = mode === 'history'
    ? `Extract ALL transactions from this e-wallet/bank history screenshot. Return JSON array with objects: { "date": "YYYY-MM-DD", "amount": number (positive), "type": "Income" or "Expenses", "note": "description", "payee": "merchant/person name" }. Only return the JSON array, no other text.`
    : `Extract the transaction from this receipt/payment screenshot. Return JSON array with one object: { "date": "YYYY-MM-DD", "amount": number (positive), "type": "Expenses", "note": "description/items", "payee": "merchant name" }. Only return the JSON array, no other text.`;

  try {
    const resp = await fetch(config.url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${config.apiKey}` },
      body: JSON.stringify({
        model: config.model,
        messages: [{
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: `data:${mime};base64,${imageBase64}` } },
          ],
        }],
        max_tokens: 2000,
      }),
    });
    const data = await resp.json();
    const content = data.choices?.[0]?.message?.content || '[]';
    // Extract JSON from response (handle markdown code blocks)
    const jsonMatch = content.match(/\[[\s\S]*\]/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : [];
  } catch (e) {
    return [];
  }
}

// Heuristic parser for e-wallet history text (Tesseract fallback)
export function parseHistoryText(text: string): any[] {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const transactions: any[] = [];
  const amountRe = /[+-]?\s*(?:Rp\.?\s*)?[\d.,]+(?:\.\d{2,3})?/i;
  const dateRe = /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/;

  let currentDate = '';
  for (const line of lines) {
    const dateMatch = line.match(dateRe);
    if (dateMatch) currentDate = normalizeDate(dateMatch[1]);

    const lineWithoutDate = line.replace(dateRe, '');
    const amountMatch = lineWithoutDate.match(amountRe);
    if (amountMatch) {
      const raw = amountMatch[0];
      const amount = parseAmount(raw);
      if (amount > 0) {
        const isIncome = raw.includes('+') || /masuk|terima|receive|top.?up|refund/i.test(line);
        transactions.push({
          date: currentDate || new Date().toISOString().slice(0, 10),
          amount,
          type: isIncome ? 'Income' : 'Expenses',
          note: lineWithoutDate.replace(amountRe, '').trim().slice(0, 100),
          payee: '',
        });
      }
    }
  }
  return transactions;
}

// Heuristic parser for single receipt
export function parseReceiptText(text: string): any {
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const dateRe = /(\d{1,2}[\/\-\.]\d{1,2}[\/\-\.]\d{2,4})/;
  const totalRe = /(?:total|grand total|jumlah|bayar|amount)[:\s]*(?:Rp\.?\s*)?([\d.,]+)/i;

  let date = new Date().toISOString().slice(0, 10);
  let amount = 0;
  let payee = lines[0] || '';

  for (const line of lines) {
    const dateMatch = line.match(dateRe);
    if (dateMatch) date = normalizeDate(dateMatch[1]);
    const totalMatch = line.match(totalRe);
    if (totalMatch) amount = parseAmount(totalMatch[1]);
  }

  // If no total found, find largest number
  if (!amount) {
    for (const line of lines) {
      const m = line.match(/(?:Rp\.?\s*)?([\d.,]{4,})/);
      if (m) { const a = parseAmount(m[1]); if (a > amount) amount = a; }
    }
  }

  return { date, amount, type: 'Expenses', note: lines.slice(0, 3).join(' ').slice(0, 100), payee: payee.slice(0, 50) };
}

export function parseAmount(s: string): number {
  const cleaned = s.replace(/[^\d.,]/g, '');
  // Handle Indonesian format: 1.000.000 or 1,000,000
  if (cleaned.includes('.') && cleaned.split('.').pop()!.length === 3) return parseFloat(cleaned.replace(/\./g, ''));
  if (cleaned.includes(',') && cleaned.split(',').pop()!.length === 3) return parseFloat(cleaned.replace(/,/g, ''));
  return parseFloat(cleaned.replace(/,/g, '')) || 0;
}

export function normalizeDate(s: string): string {
  const parts = s.split(/[\/\-\.]/);
  if (parts.length !== 3) return new Date().toISOString().slice(0, 10);
  let [a, b, c] = parts.map(Number);
  // Assume DD/MM/YYYY or DD/MM/YY
  if (c < 100) c += 2000;
  if (a > 12) return `${c}-${String(b).padStart(2, '0')}-${String(a).padStart(2, '0')}`;
  return `${c}-${String(a).padStart(2, '0')}-${String(b).padStart(2, '0')}`;
}
