import { Router } from 'express';
import { prisma } from '../db';
import multer from 'multer';
import { resolve } from 'path';
import { existsSync, mkdirSync } from 'fs';

const uploadDir = resolve(__dirname, '../../uploads');
if (!existsSync(uploadDir)) mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (_req, file, cb) => cb(null, `${Date.now()}-${file.originalname}`),
});
const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } }); // 10MB

export const uploadsRouter = Router();

// Upload receipt and attach to transaction
uploadsRouter.post('/:transactionId/receipt', upload.single('receipt'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  const receiptPath = `/uploads/${req.file.filename}`;
  const id = req.params.transactionId as string;
  const tx = await prisma.transaction.update({
    where: { id },
    data: { receiptPath },
  });
  res.json({ receiptPath, transaction: tx });
});

// Delete receipt
uploadsRouter.delete('/:transactionId/receipt', async (req, res) => {
  const id = req.params.transactionId as string;
  await prisma.transaction.update({
    where: { id },
    data: { receiptPath: null },
  });
  res.json({ ok: true });
});
