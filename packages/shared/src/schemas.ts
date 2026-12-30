import { z } from 'zod';

export const createTransactionSchema = z.object({
  id: z.string().uuid().optional(),
  accountId: z.string().uuid(),
  categoryId: z.string().uuid(),
  amount: z.number(),
  type: z.enum(['Income', 'Expenses']),
  paymentType: z.string().default('CASH'),
  note: z.string().default(''),
  date: z.string(),
  transfer: z.boolean().default(false),
  pairedTransactionId: z.string().uuid().nullable().optional(),
  payee: z.string().default(''),
  warrantyInMonths: z.number().int().default(0),
  labelIds: z.array(z.string().uuid()).default([]),
});

export const updateTransactionSchema = createTransactionSchema.partial().extend({
  expectedUpdatedAt: z.string().optional(),
});

export const createAccountSchema = z.object({
  name: z.string().min(1),
  currency: z.string().default('IDR'),
  color: z.number().int().default(0),
  hidden: z.boolean().default(false),
  assetType: z.enum(['cash', 'gold']).default('cash'),
  initialBalance: z.number().default(0),
});

export const createCategorySchema = z.object({
  name: z.string().min(1),
  color: z.number().int().default(0),
  envelopeId: z.number().int().default(0),
  isCustom: z.boolean().default(false),
});

export const createLabelSchema = z.object({ name: z.string().min(1), color: z.number().int().default(0) });

export const reconcileSchema = z.object({
  accountId: z.string().uuid(),
  actualBalance: z.number(),
});

export const dashboardQuerySchema = z.object({
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  granularity: z.enum(['weekly', 'monthly']).default('monthly'),
});
