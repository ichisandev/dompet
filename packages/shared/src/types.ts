export type TransactionType = 'Income' | 'Expenses';

export interface Account {
  id: string;
  name: string;
  currency: string;
  color: number;
  hidden: boolean;
  assetType: 'cash' | 'gold';
  initialBalance: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  name: string;
  envelopeId: number;
  isCustom: boolean;
  createdAt: Date;
}

export interface Label {
  id: string;
  name: string;
  color: number;
  createdAt: Date;
}

export interface Transaction {
  id: string;
  accountId: string;
  categoryId: string;
  amount: number;
  type: TransactionType;
  paymentType: string;
  note: string;
  date: Date;
  transfer: boolean;
  payee: string;
  warrantyInMonths: number;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date | null;
  labels?: Label[];
  account?: Account;
  category?: Category;
}

export interface Reconciliation {
  id: string;
  accountId: string;
  expectedBalance: number;
  actualBalance: number;
  adjustmentAmount: number;
  createdAt: Date;
}
