// ─────────────────────────────────────────────────────────────────────────────
// Finance & Accounting – API service + report calculations
//
// Data lives in the database and is reached through the `/api/finance` endpoints.
// This module exposes async CRUD for transactions and notes, plus pure functions
// that derive the financial statements (P&L, Balance Sheet, Cash Flow, General
// Ledger) from the records already loaded into memory.
// ─────────────────────────────────────────────────────────────────────────────

import { api } from './api';

export type TxnType = 'income' | 'expense';
export type PaymentMethod = 'cash' | 'bank' | 'card' | 'upi' | 'cheque';
export type NoteType = 'credit' | 'debit';
export type NoteStatus = 'open' | 'settled';

export interface Transaction {
  _id: string;
  date: string; // yyyy-mm-dd
  type: TxnType;
  category: string;
  description: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AccountingNote {
  _id: string;
  date: string; // yyyy-mm-dd
  noteType: NoteType; // debit = receivable (owed to us), credit = payable (we owe)
  party: string;
  description: string;
  amount: number;
  reference?: string;
  status: NoteStatus;
  createdAt?: string;
  updatedAt?: string;
}

export type TransactionInput = Omit<Transaction, '_id' | 'createdAt' | 'updatedAt'>;
export type NoteInput = Omit<AccountingNote, '_id' | 'createdAt' | 'updatedAt'>;

export const INCOME_CATEGORIES = [
  'Product Sales',
  'Shipping Income',
  'Service Income',
  'Interest / Refunds',
  'Other Income',
] as const;

export const EXPENSE_CATEGORIES = [
  'Inventory / COGS',
  'Salaries & Wages',
  'Rent',
  'Marketing & Ads',
  'Packaging',
  'Shipping & Logistics',
  'Utilities',
  'Software & Tools',
  'Taxes & Fees',
  'Miscellaneous',
] as const;

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'bank', label: 'Bank Transfer' },
  { value: 'card', label: 'Card' },
  { value: 'upi', label: 'UPI' },
  { value: 'cheque', label: 'Cheque' },
];

// ── API ──────────────────────────────────────────────────────────────────────

export const financeApi = {
  getTransactions: async (): Promise<Transaction[]> => {
    const res = await api.get('/finance/transactions');
    return res.data.data as Transaction[];
  },
  createTransaction: async (data: TransactionInput): Promise<Transaction> => {
    const res = await api.post('/finance/transactions', data);
    return res.data.data as Transaction;
  },
  updateTransaction: async (id: string, data: Partial<TransactionInput>): Promise<Transaction> => {
    const res = await api.put(`/finance/transactions/${id}`, data);
    return res.data.data as Transaction;
  },
  deleteTransaction: async (id: string): Promise<void> => {
    await api.delete(`/finance/transactions/${id}`);
  },

  getNotes: async (): Promise<AccountingNote[]> => {
    const res = await api.get('/finance/notes');
    return res.data.data as AccountingNote[];
  },
  createNote: async (data: NoteInput): Promise<AccountingNote> => {
    const res = await api.post('/finance/notes', data);
    return res.data.data as AccountingNote;
  },
  updateNote: async (id: string, data: Partial<NoteInput>): Promise<AccountingNote> => {
    const res = await api.put(`/finance/notes/${id}`, data);
    return res.data.data as AccountingNote;
  },
  deleteNote: async (id: string): Promise<void> => {
    await api.delete(`/finance/notes/${id}`);
  },
};

// ── derived reports (pure functions over loaded records) ─────────────────────

const inRange = (date: string, from: string, to: string): boolean =>
  (!from || date >= from) && (!to || date <= to);

export interface CategoryTotal {
  category: string;
  amount: number;
}

export interface ProfitLoss {
  income: CategoryTotal[];
  expense: CategoryTotal[];
  totalIncome: number;
  totalExpense: number;
  netProfit: number;
  margin: number; // %
}

export const computeProfitLoss = (
  transactions: Transaction[],
  from: string,
  to: string
): ProfitLoss => {
  const txns = transactions.filter((t) => inRange(t.date, from, to));
  const group = (type: TxnType): CategoryTotal[] => {
    const map = new Map<string, number>();
    txns
      .filter((t) => t.type === type)
      .forEach((t) => map.set(t.category, (map.get(t.category) || 0) + t.amount));
    return [...map.entries()]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  };
  const income = group('income');
  const expense = group('expense');
  const totalIncome = income.reduce((s, r) => s + r.amount, 0);
  const totalExpense = expense.reduce((s, r) => s + r.amount, 0);
  const netProfit = totalIncome - totalExpense;
  const margin = totalIncome > 0 ? (netProfit / totalIncome) * 100 : 0;
  return { income, expense, totalIncome, totalExpense, netProfit, margin };
};

export interface CashFlow {
  inflow: CategoryTotal[]; // by payment method
  outflow: CategoryTotal[];
  totalInflow: number;
  totalOutflow: number;
  netCash: number;
}

export const computeCashFlow = (
  transactions: Transaction[],
  from: string,
  to: string
): CashFlow => {
  const txns = transactions.filter((t) => inRange(t.date, from, to));
  const label = (m: PaymentMethod) => PAYMENT_METHODS.find((p) => p.value === m)?.label || m;
  const group = (type: TxnType): CategoryTotal[] => {
    const map = new Map<string, number>();
    txns
      .filter((t) => t.type === type)
      .forEach((t) => map.set(label(t.method), (map.get(label(t.method)) || 0) + t.amount));
    return [...map.entries()]
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);
  };
  const inflow = group('income');
  const outflow = group('expense');
  const totalInflow = inflow.reduce((s, r) => s + r.amount, 0);
  const totalOutflow = outflow.reduce((s, r) => s + r.amount, 0);
  return { inflow, outflow, totalInflow, totalOutflow, netCash: totalInflow - totalOutflow };
};

export interface BalanceSheet {
  cashInHand: number;
  bankBalance: number;
  accountsReceivable: number; // open debit notes
  accountsPayable: number; // open credit notes
  totalAssets: number;
  totalLiabilities: number;
  equity: number;
}

export const computeBalanceSheet = (
  transactions: Transaction[],
  notes: AccountingNote[],
  asOf: string
): BalanceSheet => {
  const txns = transactions.filter((t) => inRange(t.date, '', asOf));
  const ns = notes.filter((n) => inRange(n.date, '', asOf));

  let cashInHand = 0;
  let bankBalance = 0;
  txns.forEach((t) => {
    const signed = t.type === 'income' ? t.amount : -t.amount;
    if (t.method === 'cash') cashInHand += signed;
    else bankBalance += signed; // bank / card / upi / cheque settle to bank
  });

  const accountsReceivable = ns
    .filter((n) => n.noteType === 'debit' && n.status === 'open')
    .reduce((s, n) => s + n.amount, 0);
  const accountsPayable = ns
    .filter((n) => n.noteType === 'credit' && n.status === 'open')
    .reduce((s, n) => s + n.amount, 0);

  const totalAssets = cashInHand + bankBalance + accountsReceivable;
  const totalLiabilities = accountsPayable;
  const equity = totalAssets - totalLiabilities; // balancing figure (owner's equity)
  return {
    cashInHand,
    bankBalance,
    accountsReceivable,
    accountsPayable,
    totalAssets,
    totalLiabilities,
    equity,
  };
};

export interface LedgerLine {
  id: string;
  date: string;
  account: string;
  description: string;
  reference?: string;
  debit: number; // outflow / money owed by us
  credit: number; // inflow / money owed to us
  balance: number; // running (credit − debit)
}

export const computeLedger = (
  transactions: Transaction[],
  notes: AccountingNote[],
  from: string,
  to: string,
  account: string
): LedgerLine[] => {
  type Raw = Omit<LedgerLine, 'balance'>;
  const rows: Raw[] = [];

  transactions.forEach((t) => {
    rows.push({
      id: t._id,
      date: t.date,
      account: t.category,
      description: t.description,
      reference: t.reference,
      debit: t.type === 'expense' ? t.amount : 0,
      credit: t.type === 'income' ? t.amount : 0,
    });
  });
  notes.forEach((n) => {
    rows.push({
      id: n._id,
      date: n.date,
      account: n.noteType === 'debit' ? 'Accounts Receivable' : 'Accounts Payable',
      description: `${n.party} — ${n.description}`,
      reference: n.reference,
      debit: n.noteType === 'credit' ? n.amount : 0,
      credit: n.noteType === 'debit' ? n.amount : 0,
    });
  });

  const filtered = rows
    .filter((r) => inRange(r.date, from, to))
    .filter((r) => account === 'all' || r.account === account)
    .sort((a, b) => (a.date === b.date ? (a.id < b.id ? -1 : 1) : a.date < b.date ? -1 : 1));

  let running = 0;
  return filtered.map((r) => {
    running += r.credit - r.debit;
    return { ...r, balance: running };
  });
};

export const getLedgerAccounts = (
  transactions: Transaction[],
  notes: AccountingNote[]
): string[] => {
  const set = new Set<string>();
  transactions.forEach((t) => set.add(t.category));
  if (notes.some((n) => n.noteType === 'debit')) set.add('Accounts Receivable');
  if (notes.some((n) => n.noteType === 'credit')) set.add('Accounts Payable');
  return [...set].sort();
};

// ── formatting ───────────────────────────────────────────────────────────────

export const formatINR = (n: number): string => `₹${Math.round(n).toLocaleString('en-IN')}`;
