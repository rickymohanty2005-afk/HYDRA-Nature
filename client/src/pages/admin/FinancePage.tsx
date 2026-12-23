import React, { useCallback, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Wallet,
  TrendingUp,
  TrendingDown,
  FileText,
  Scale,
  Activity,
  BookOpen,
  LayoutGrid,
  Plus,
  Pencil,
  Trash2,
  X,
  Search,
  RefreshCw,
  AlertTriangle,
} from 'lucide-react';

import { HydraHaloLoader } from '../../components/common/HydraHaloLoader';
import {
  Transaction,
  AccountingNote,
  TxnType,
  NoteType,
  PaymentMethod,
  NoteStatus,
  INCOME_CATEGORIES,
  EXPENSE_CATEGORIES,
  PAYMENT_METHODS,
  financeApi,
  computeProfitLoss,
  computeCashFlow,
  computeBalanceSheet,
  computeLedger,
  getLedgerAccounts,
  formatINR,
} from '../../services/financeService';

// ── date helpers ───────────────────────────────────────────────────────────

const iso = (d: Date) => d.toISOString().slice(0, 10);
const startOfMonth = () => {
  const d = new Date();
  return iso(new Date(d.getFullYear(), d.getMonth(), 1));
};
const startOfYear = () => iso(new Date(new Date().getFullYear(), 0, 1));
const today = () => iso(new Date());
const daysAgo = (n: number) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return iso(d);
};

type TabKey =
  | 'overview'
  | 'expenses'
  | 'income'
  | 'notes'
  | 'pl'
  | 'balance'
  | 'cashflow'
  | 'ledger';

const TABS: { key: TabKey; label: string; icon: React.ElementType }[] = [
  { key: 'overview', label: 'Overview', icon: LayoutGrid },
  { key: 'expenses', label: 'Expense Management', icon: TrendingDown },
  { key: 'income', label: 'Income Management', icon: TrendingUp },
  { key: 'notes', label: 'Credit & Debit Notes', icon: FileText },
  { key: 'pl', label: 'Profit & Loss', icon: Activity },
  { key: 'balance', label: 'Balance Sheet', icon: Scale },
  { key: 'cashflow', label: 'Cash Flow', icon: Wallet },
  { key: 'ledger', label: 'General Ledger', icon: BookOpen },
];

// ── shared UI bits ───────────────────────────────────────────────────────────

const card =
  'bg-white dark:bg-[#17171c] border border-[#E8E4DD] dark:border-[#26262e] rounded-2xl';

const StatCard: React.FC<{
  label: string;
  value: string;
  sub?: string;
  tone?: 'default' | 'positive' | 'negative' | 'accent';
  icon?: React.ElementType;
}> = ({ label, value, sub, tone = 'default', icon: Icon }) => {
  const toneText =
    tone === 'positive'
      ? 'text-emerald-600 dark:text-emerald-400'
      : tone === 'negative'
      ? 'text-red-600 dark:text-red-400'
      : tone === 'accent'
      ? 'text-hydra-dark dark:text-hydra-accent'
      : 'text-hydra-dark dark:text-white';
  return (
    <div className={`${card} p-5`}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium uppercase tracking-wide text-hydra-muted">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-hydra-muted" strokeWidth={1.5} />}
      </div>
      <p className={`mt-2 text-2xl font-semibold ${toneText}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-hydra-muted">{sub}</p>}
    </div>
  );
};

const DateRange: React.FC<{
  from: string;
  to: string;
  onChange: (from: string, to: string) => void;
}> = ({ from, to, onChange }) => {
  const presets: { label: string; from: string; to: string }[] = [
    { label: 'This month', from: startOfMonth(), to: today() },
    { label: 'Last 30 days', from: daysAgo(30), to: today() },
    { label: 'This year', from: startOfYear(), to: today() },
    { label: 'All time', from: '', to: today() },
  ];
  return (
    <div className="flex flex-wrap items-center gap-2">
      <input
        type="date"
        value={from}
        onChange={(e) => onChange(e.target.value, to)}
        className="rounded-xl border border-[#E8E4DD] bg-white px-3 py-2 text-sm text-hydra-dark dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
      />
      <span className="text-sm text-hydra-muted">to</span>
      <input
        type="date"
        value={to}
        onChange={(e) => onChange(from, e.target.value)}
        className="rounded-xl border border-[#E8E4DD] bg-white px-3 py-2 text-sm text-hydra-dark dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
      />
      <div className="flex flex-wrap gap-1.5">
        {presets.map((p) => (
          <button
            key={p.label}
            type="button"
            onClick={() => onChange(p.from, p.to)}
            className="rounded-full border border-[#E8E4DD] px-3 py-1.5 text-xs text-hydra-muted transition-colors hover:border-hydra-dark hover:text-hydra-dark dark:border-[#26262e] dark:hover:border-white dark:hover:text-white"
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
};

const SectionTitle: React.FC<{ title: string; subtitle?: string; right?: React.ReactNode }> = ({
  title,
  subtitle,
  right,
}) => (
  <div className="flex flex-wrap items-end justify-between gap-3">
    <div>
      <h2 className="font-serif text-xl text-hydra-dark dark:text-white">{title}</h2>
      {subtitle && <p className="mt-0.5 text-sm text-hydra-muted">{subtitle}</p>}
    </div>
    {right}
  </div>
);

const barRow = (label: string, amount: number, max: number, color: string) => (
  <div key={label} className="space-y-1">
    <div className="flex items-center justify-between text-sm">
      <span className="text-hydra-dark dark:text-gray-200">{label}</span>
      <span className="font-medium text-hydra-dark dark:text-white">{formatINR(amount)}</span>
    </div>
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#F4F0EB] dark:bg-[#26262e]">
      <div
        className={`h-full rounded-full ${color}`}
        style={{ width: `${max > 0 ? Math.max(4, (amount / max) * 100) : 0}%` }}
      />
    </div>
  </div>
);

// ── transaction modal (shared by Expense + Income) ────────────────────────────

interface TxnModalProps {
  type: TxnType;
  editing: Transaction | null;
  onClose: () => void;
  onSaved: () => void;
}

const TxnModal: React.FC<TxnModalProps> = ({ type, editing, onClose, onSaved }) => {
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date: editing?.date || today(),
    category: editing?.category || categories[0],
    description: editing?.description || '',
    amount: editing ? String(editing.amount) : '',
    method: (editing?.method || 'bank') as PaymentMethod,
    reference: editing?.reference || '',
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!form.description.trim()) return toast.error('Please add a description');
    if (!Number.isFinite(amount) || amount <= 0) return toast.error('Enter a valid amount');
    const payload = {
      date: form.date,
      type,
      category: form.category,
      description: form.description.trim(),
      amount,
      method: form.method,
      reference: form.reference.trim() || undefined,
    };
    try {
      setSaving(true);
      if (editing) {
        await financeApi.updateTransaction(editing._id, payload);
        toast.success('Entry updated');
      } else {
        await financeApi.createTransaction(payload);
        toast.success(type === 'income' ? 'Income recorded' : 'Expense recorded');
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save entry');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className={`${card} w-full max-w-lg p-6`}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-lg text-hydra-dark dark:text-white">
            {editing ? 'Edit' : 'Add'} {type === 'income' ? 'Income' : 'Expense'}
          </h3>
          <button onClick={onClose} className="rounded-lg p-1 text-hydra-muted hover:bg-black/5 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Date</span>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Amount (₹)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Category</span>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              >
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Payment Method</span>
              <select
                value={form.method}
                onChange={(e) => setForm({ ...form, method: e.target.value as PaymentMethod })}
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-hydra-muted">Description</span>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="What was this for?"
              className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-hydra-muted">Reference (optional)</span>
            <input
              type="text"
              value={form.reference}
              onChange={(e) => setForm({ ...form, reference: e.target.value })}
              placeholder="Invoice / PO / order no."
              className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E8E4DD] px-4 py-2.5 text-sm text-hydra-dark dark:border-[#26262e] dark:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-hydra-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-hydra-deep disabled:opacity-60"
            >
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Entry'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── note modal ─────────────────────────────────────────────────────────────

interface NoteModalProps {
  editing: AccountingNote | null;
  onClose: () => void;
  onSaved: () => void;
}

const NoteModal: React.FC<NoteModalProps> = ({ editing, onClose, onSaved }) => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    date: editing?.date || today(),
    noteType: (editing?.noteType || 'debit') as NoteType,
    party: editing?.party || '',
    description: editing?.description || '',
    amount: editing ? String(editing.amount) : '',
    reference: editing?.reference || '',
    status: (editing?.status || 'open') as NoteStatus,
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(form.amount);
    if (!form.party.trim()) return toast.error('Please add a party name');
    if (!Number.isFinite(amount) || amount <= 0) return toast.error('Enter a valid amount');
    const payload = {
      date: form.date,
      noteType: form.noteType,
      party: form.party.trim(),
      description: form.description.trim(),
      amount,
      reference: form.reference.trim() || undefined,
      status: form.status,
    };
    try {
      setSaving(true);
      if (editing) {
        await financeApi.updateNote(editing._id, payload);
        toast.success('Note updated');
      } else {
        await financeApi.createNote(payload);
        toast.success('Note created');
      }
      onSaved();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save note');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm">
      <div className={`${card} w-full max-w-lg p-6`}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-lg text-hydra-dark dark:text-white">
            {editing ? 'Edit Note' : 'New Credit / Debit Note'}
          </h3>
          <button onClick={onClose} className="rounded-lg p-1 text-hydra-muted hover:bg-black/5 dark:hover:bg-white/10">
            <X className="h-5 w-5" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Note Type</span>
              <select
                value={form.noteType}
                onChange={(e) => setForm({ ...form, noteType: e.target.value as NoteType })}
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              >
                <option value="debit">Debit Note (receivable)</option>
                <option value="credit">Credit Note (payable)</option>
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Date</span>
              <input
                type="date"
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Party</span>
              <input
                type="text"
                value={form.party}
                onChange={(e) => setForm({ ...form, party: e.target.value })}
                placeholder="Customer / vendor"
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Amount (₹)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.amount}
                onChange={(e) => setForm({ ...form, amount: e.target.value })}
                placeholder="0.00"
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Reference (optional)</span>
              <input
                type="text"
                value={form.reference}
                onChange={(e) => setForm({ ...form, reference: e.target.value })}
                placeholder="CN / DN no."
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              />
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-hydra-muted">Status</span>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value as NoteStatus })}
                className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
              >
                <option value="open">Open</option>
                <option value="settled">Settled</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-hydra-muted">Description</span>
            <input
              type="text"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Reason / details"
              className="w-full rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#E8E4DD] px-4 py-2.5 text-sm text-hydra-dark dark:border-[#26262e] dark:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-hydra-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-hydra-deep disabled:opacity-60"
            >
              {saving ? 'Saving…' : editing ? 'Save Changes' : 'Create Note'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ── transactions table (Expense / Income tabs) ────────────────────────────────

const TransactionsTab: React.FC<{
  type: TxnType;
  transactions: Transaction[];
  onChanged: () => void;
}> = ({ type, transactions, onChanged }) => {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('all');
  const [modal, setModal] = useState<{ open: boolean; editing: Transaction | null }>({
    open: false,
    editing: null,
  });

  const all = useMemo(() => transactions.filter((t) => t.type === type), [transactions, type]);
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  const rows = all
    .filter((t) => category === 'all' || t.category === category)
    .filter(
      (t) =>
        t.description.toLowerCase().includes(search.toLowerCase()) ||
        t.category.toLowerCase().includes(search.toLowerCase()) ||
        (t.reference || '').toLowerCase().includes(search.toLowerCase())
    );
  const total = rows.reduce((s, t) => s + t.amount, 0);

  const remove = async (t: Transaction) => {
    if (!window.confirm('Delete this entry? This cannot be undone.')) return;
    try {
      await financeApi.deleteTransaction(t._id);
      toast.success('Entry deleted');
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete entry');
    }
  };

  return (
    <div className="space-y-5">
      <SectionTitle
        title={type === 'income' ? 'Income Management' : 'Expense Management'}
        subtitle={
          type === 'income'
            ? 'Record and track every rupee coming into the business.'
            : 'Record and track operating costs and outflows.'
        }
        right={
          <button
            onClick={() => setModal({ open: true, editing: null })}
            className="inline-flex items-center gap-2 rounded-xl bg-hydra-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-hydra-deep"
          >
            <Plus className="h-4 w-4" /> Add {type === 'income' ? 'Income' : 'Expense'}
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label={`Total ${type === 'income' ? 'Income' : 'Expense'} (filtered)`}
          value={formatINR(total)}
          tone={type === 'income' ? 'positive' : 'negative'}
          icon={type === 'income' ? TrendingUp : TrendingDown}
        />
        <StatCard label="Entries" value={String(rows.length)} icon={FileText} />
        <StatCard
          label="Avg. per entry"
          value={rows.length ? formatINR(total / rows.length) : '₹0'}
          icon={Activity}
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <div className="relative max-w-xs flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-hydra-muted" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search entries…"
            className="w-full rounded-xl border border-[#E8E4DD] bg-white py-2.5 pl-9 pr-3 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-xl border border-[#E8E4DD] bg-white px-3 py-2.5 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
        >
          <option value="all">All categories</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
      </div>

      <div className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-hydra-cream dark:bg-[#1a1a20]">
              <tr>
                {['Date', 'Category', 'Description', 'Method', 'Reference', 'Amount', ''].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-hydra-muted"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE5] dark:divide-[#26262e]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-hydra-muted">
                    No entries yet. Click “Add {type === 'income' ? 'Income' : 'Expense'}” to begin.
                  </td>
                </tr>
              ) : (
                rows.map((t) => (
                  <tr key={t._id} className="hover:bg-black/[0.02] dark:hover:bg-white/5">
                    <td className="whitespace-nowrap px-4 py-3 text-hydra-muted">{t.date}</td>
                    <td className="px-4 py-3 text-hydra-dark dark:text-gray-200">{t.category}</td>
                    <td className="px-4 py-3 text-hydra-dark dark:text-gray-200">{t.description}</td>
                    <td className="px-4 py-3 capitalize text-hydra-muted">{t.method}</td>
                    <td className="px-4 py-3 text-hydra-muted">{t.reference || '—'}</td>
                    <td
                      className={`whitespace-nowrap px-4 py-3 font-semibold ${
                        type === 'income'
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {type === 'income' ? '+' : '−'}
                      {formatINR(t.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setModal({ open: true, editing: t })}
                          className="rounded-lg p-1.5 text-hydra-muted hover:bg-black/5 hover:text-hydra-dark dark:hover:bg-white/10 dark:hover:text-white"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => remove(t)}
                          className="rounded-lg p-1.5 text-hydra-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modal.open && (
        <TxnModal
          type={type}
          editing={modal.editing}
          onClose={() => setModal({ open: false, editing: null })}
          onSaved={() => {
            setModal({ open: false, editing: null });
            onChanged();
          }}
        />
      )}
    </div>
  );
};

// ── notes tab ─────────────────────────────────────────────────────────────

const NotesTab: React.FC<{ notes: AccountingNote[]; onChanged: () => void }> = ({
  notes,
  onChanged,
}) => {
  const [filter, setFilter] = useState<'all' | NoteType>('all');
  const [modal, setModal] = useState<{ open: boolean; editing: AccountingNote | null }>({
    open: false,
    editing: null,
  });

  const rows = notes.filter((n) => filter === 'all' || n.noteType === filter);
  const receivable = notes
    .filter((n) => n.noteType === 'debit' && n.status === 'open')
    .reduce((s, n) => s + n.amount, 0);
  const payable = notes
    .filter((n) => n.noteType === 'credit' && n.status === 'open')
    .reduce((s, n) => s + n.amount, 0);

  const remove = async (n: AccountingNote) => {
    if (!window.confirm('Delete this note?')) return;
    try {
      await financeApi.deleteNote(n._id);
      toast.success('Note deleted');
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete note');
    }
  };
  const toggleStatus = async (n: AccountingNote) => {
    try {
      await financeApi.updateNote(n._id, { status: n.status === 'open' ? 'settled' : 'open' });
      onChanged();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update note');
    }
  };

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Credit & Debit Notes"
        subtitle="Track receivables (debit notes) and payables (credit notes)."
        right={
          <button
            onClick={() => setModal({ open: true, editing: null })}
            className="inline-flex items-center gap-2 rounded-xl bg-hydra-dark px-4 py-2.5 text-sm font-medium text-white hover:bg-hydra-deep"
          >
            <Plus className="h-4 w-4" /> New Note
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Open Receivable (Debit)" value={formatINR(receivable)} tone="positive" icon={TrendingUp} />
        <StatCard label="Open Payable (Credit)" value={formatINR(payable)} tone="negative" icon={TrendingDown} />
        <StatCard label="Net Position" value={formatINR(receivable - payable)} tone="accent" icon={Scale} />
      </div>

      <div className="flex gap-1.5">
        {(['all', 'debit', 'credit'] as const).map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`rounded-full px-4 py-1.5 text-xs font-medium capitalize transition-colors ${
              filter === f
                ? 'bg-hydra-dark text-white'
                : 'border border-[#E8E4DD] text-hydra-muted hover:text-hydra-dark dark:border-[#26262e] dark:hover:text-white'
            }`}
          >
            {f === 'all' ? 'All notes' : `${f} notes`}
          </button>
        ))}
      </div>

      <div className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-hydra-cream dark:bg-[#1a1a20]">
              <tr>
                {['Date', 'Type', 'Party', 'Description', 'Ref', 'Amount', 'Status', ''].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-hydra-muted"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE5] dark:divide-[#26262e]">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-12 text-center text-hydra-muted">
                    No notes recorded.
                  </td>
                </tr>
              ) : (
                rows.map((n) => (
                  <tr key={n._id} className="hover:bg-black/[0.02] dark:hover:bg-white/5">
                    <td className="whitespace-nowrap px-4 py-3 text-hydra-muted">{n.date}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          n.noteType === 'debit'
                            ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-500/10 dark:text-emerald-400'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-500/10 dark:text-amber-400'
                        }`}
                      >
                        {n.noteType === 'debit' ? 'Debit' : 'Credit'}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-hydra-dark dark:text-gray-200">{n.party}</td>
                    <td className="px-4 py-3 text-hydra-muted">{n.description || '—'}</td>
                    <td className="px-4 py-3 text-hydra-muted">{n.reference || '—'}</td>
                    <td className="whitespace-nowrap px-4 py-3 font-semibold text-hydra-dark dark:text-white">
                      {formatINR(n.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => toggleStatus(n)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          n.status === 'open'
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-500/10 dark:text-blue-400'
                            : 'bg-gray-100 text-gray-600 dark:bg-white/10 dark:text-gray-300'
                        }`}
                        title="Toggle status"
                      >
                        {n.status === 'open' ? 'Open' : 'Settled'}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setModal({ open: true, editing: n })}
                          className="rounded-lg p-1.5 text-hydra-muted hover:bg-black/5 hover:text-hydra-dark dark:hover:bg-white/10 dark:hover:text-white"
                          title="Edit"
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          onClick={() => remove(n)}
                          className="rounded-lg p-1.5 text-hydra-muted hover:bg-red-50 hover:text-red-600 dark:hover:bg-red-500/10"
                          title="Delete"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modal.open && (
        <NoteModal
          editing={modal.editing}
          onClose={() => setModal({ open: false, editing: null })}
          onSaved={() => {
            setModal({ open: false, editing: null });
            onChanged();
          }}
        />
      )}
    </div>
  );
};

// ── Profit & Loss ─────────────────────────────────────────────────────────

const ProfitLossTab: React.FC<{ transactions: Transaction[] }> = ({ transactions }) => {
  const [from, setFrom] = useState(startOfMonth());
  const [to, setTo] = useState(today());
  const pl = useMemo(() => computeProfitLoss(transactions, from, to), [transactions, from, to]);
  const max = Math.max(1, ...pl.income.map((r) => r.amount), ...pl.expense.map((r) => r.amount));

  return (
    <div className="space-y-5">
      <SectionTitle title="Profit & Loss Statement" subtitle="Income less expenses for the selected period." />
      <DateRange from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); }} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Income" value={formatINR(pl.totalIncome)} tone="positive" />
        <StatCard label="Total Expense" value={formatINR(pl.totalExpense)} tone="negative" />
        <StatCard
          label="Net Profit"
          value={formatINR(pl.netProfit)}
          sub={`Margin ${pl.margin.toFixed(1)}%`}
          tone={pl.netProfit >= 0 ? 'positive' : 'negative'}
        />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className={`${card} p-5`}>
          <h3 className="mb-4 font-serif text-lg text-emerald-600 dark:text-emerald-400">Income</h3>
          <div className="space-y-3">
            {pl.income.length ? (
              pl.income.map((r) => barRow(r.category, r.amount, max, 'bg-emerald-500'))
            ) : (
              <p className="text-sm text-hydra-muted">No income in this period.</p>
            )}
          </div>
          <div className="mt-4 flex justify-between border-t border-[#E8E4DD] pt-3 text-sm font-semibold dark:border-[#26262e]">
            <span className="text-hydra-dark dark:text-white">Total Income</span>
            <span className="text-emerald-600 dark:text-emerald-400">{formatINR(pl.totalIncome)}</span>
          </div>
        </div>

        <div className={`${card} p-5`}>
          <h3 className="mb-4 font-serif text-lg text-red-600 dark:text-red-400">Expenses</h3>
          <div className="space-y-3">
            {pl.expense.length ? (
              pl.expense.map((r) => barRow(r.category, r.amount, max, 'bg-red-500'))
            ) : (
              <p className="text-sm text-hydra-muted">No expenses in this period.</p>
            )}
          </div>
          <div className="mt-4 flex justify-between border-t border-[#E8E4DD] pt-3 text-sm font-semibold dark:border-[#26262e]">
            <span className="text-hydra-dark dark:text-white">Total Expense</span>
            <span className="text-red-600 dark:text-red-400">{formatINR(pl.totalExpense)}</span>
          </div>
        </div>
      </div>

      <div className={`${card} flex items-center justify-between p-5`}>
        <span className="font-serif text-lg text-hydra-dark dark:text-white">Net Profit / (Loss)</span>
        <span
          className={`text-2xl font-bold ${
            pl.netProfit >= 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400'
          }`}
        >
          {formatINR(pl.netProfit)}
        </span>
      </div>
    </div>
  );
};

// ── Balance Sheet ─────────────────────────────────────────────────────────

const BalanceSheetTab: React.FC<{ transactions: Transaction[]; notes: AccountingNote[] }> = ({
  transactions,
  notes,
}) => {
  const [asOf, setAsOf] = useState(today());
  const bs = useMemo(
    () => computeBalanceSheet(transactions, notes, asOf),
    [transactions, notes, asOf]
  );

  const Row = ({ label, value, strong }: { label: string; value: number; strong?: boolean }) => (
    <div
      className={`flex items-center justify-between py-2 ${
        strong ? 'border-t border-[#E8E4DD] font-semibold dark:border-[#26262e]' : ''
      }`}
    >
      <span className={strong ? 'text-hydra-dark dark:text-white' : 'text-hydra-muted'}>{label}</span>
      <span className="text-hydra-dark dark:text-white">{formatINR(value)}</span>
    </div>
  );

  return (
    <div className="space-y-5">
      <SectionTitle
        title="Balance Sheet"
        subtitle="A snapshot of assets, liabilities and equity as of a date."
        right={
          <input
            type="date"
            value={asOf}
            onChange={(e) => setAsOf(e.target.value)}
            className="rounded-xl border border-[#E8E4DD] bg-white px-3 py-2 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
          />
        }
      />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className={`${card} p-5`}>
          <h3 className="mb-3 font-serif text-lg text-hydra-dark dark:text-white">Assets</h3>
          <Row label="Cash in Hand" value={bs.cashInHand} />
          <Row label="Bank & Digital Balance" value={bs.bankBalance} />
          <Row label="Accounts Receivable" value={bs.accountsReceivable} />
          <Row label="Total Assets" value={bs.totalAssets} strong />
        </div>

        <div className={`${card} p-5`}>
          <h3 className="mb-3 font-serif text-lg text-hydra-dark dark:text-white">Liabilities & Equity</h3>
          <Row label="Accounts Payable" value={bs.accountsPayable} />
          <Row label="Total Liabilities" value={bs.totalLiabilities} strong />
          <div className="h-3" />
          <Row label="Owner's Equity / Retained Earnings" value={bs.equity} />
          <Row label="Total Liabilities & Equity" value={bs.totalLiabilities + bs.equity} strong />
        </div>
      </div>

      <p className="text-xs text-hydra-muted">
        Derived on a cash basis from recorded transactions and open notes. Equity is shown as the
        balancing figure so Assets = Liabilities + Equity.
      </p>
    </div>
  );
};

// ── Cash Flow ─────────────────────────────────────────────────────────────

const CashFlowTab: React.FC<{ transactions: Transaction[] }> = ({ transactions }) => {
  const [from, setFrom] = useState(startOfMonth());
  const [to, setTo] = useState(today());
  const cf = useMemo(() => computeCashFlow(transactions, from, to), [transactions, from, to]);
  const max = Math.max(1, ...cf.inflow.map((r) => r.amount), ...cf.outflow.map((r) => r.amount));

  return (
    <div className="space-y-5">
      <SectionTitle title="Cash Flow Statement" subtitle="Cash moving in and out, grouped by payment channel." />
      <DateRange from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); }} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Cash Inflow" value={formatINR(cf.totalInflow)} tone="positive" />
        <StatCard label="Cash Outflow" value={formatINR(cf.totalOutflow)} tone="negative" />
        <StatCard label="Net Cash Flow" value={formatINR(cf.netCash)} tone={cf.netCash >= 0 ? 'positive' : 'negative'} />
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <div className={`${card} p-5`}>
          <h3 className="mb-4 font-serif text-lg text-emerald-600 dark:text-emerald-400">Inflow by Channel</h3>
          <div className="space-y-3">
            {cf.inflow.length ? (
              cf.inflow.map((r) => barRow(r.category, r.amount, max, 'bg-emerald-500'))
            ) : (
              <p className="text-sm text-hydra-muted">No inflow in this period.</p>
            )}
          </div>
        </div>
        <div className={`${card} p-5`}>
          <h3 className="mb-4 font-serif text-lg text-red-600 dark:text-red-400">Outflow by Channel</h3>
          <div className="space-y-3">
            {cf.outflow.length ? (
              cf.outflow.map((r) => barRow(r.category, r.amount, max, 'bg-red-500'))
            ) : (
              <p className="text-sm text-hydra-muted">No outflow in this period.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

// ── General Ledger ─────────────────────────────────────────────────────────

const LedgerTab: React.FC<{ transactions: Transaction[]; notes: AccountingNote[] }> = ({
  transactions,
  notes,
}) => {
  const [from, setFrom] = useState(startOfMonth());
  const [to, setTo] = useState(today());
  const [account, setAccount] = useState('all');
  const accounts = useMemo(() => getLedgerAccounts(transactions, notes), [transactions, notes]);
  const lines = useMemo(
    () => computeLedger(transactions, notes, from, to, account),
    [transactions, notes, from, to, account]
  );
  const totals = lines.reduce(
    (s, l) => ({ debit: s.debit + l.debit, credit: s.credit + l.credit }),
    { debit: 0, credit: 0 }
  );

  return (
    <div className="space-y-5">
      <SectionTitle title="General Ledger" subtitle="Chronological cash-basis ledger across all accounts." />
      <div className="flex flex-wrap items-center gap-3">
        <DateRange from={from} to={to} onChange={(f, t) => { setFrom(f); setTo(t); }} />
        <select
          value={account}
          onChange={(e) => setAccount(e.target.value)}
          className="rounded-xl border border-[#E8E4DD] bg-white px-3 py-2 text-sm dark:border-[#26262e] dark:bg-[#121215] dark:text-white"
        >
          <option value="all">All accounts</option>
          {accounts.map((a) => (
            <option key={a} value={a}>
              {a}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Total Debit" value={formatINR(totals.debit)} tone="negative" />
        <StatCard label="Total Credit" value={formatINR(totals.credit)} tone="positive" />
        <StatCard label="Closing Balance" value={formatINR(totals.credit - totals.debit)} tone="accent" />
      </div>

      <div className={`${card} overflow-hidden`}>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-hydra-cream dark:bg-[#1a1a20]">
              <tr>
                {['Date', 'Account', 'Description', 'Ref', 'Debit', 'Credit', 'Balance'].map((h) => (
                  <th
                    key={h}
                    className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-hydra-muted"
                  >
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE5] dark:divide-[#26262e]">
              {lines.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-12 text-center text-hydra-muted">
                    No ledger entries for this filter.
                  </td>
                </tr>
              ) : (
                lines.map((l) => (
                  <tr key={l.id + l.date} className="hover:bg-black/[0.02] dark:hover:bg-white/5">
                    <td className="whitespace-nowrap px-4 py-3 text-hydra-muted">{l.date}</td>
                    <td className="px-4 py-3 text-hydra-dark dark:text-gray-200">{l.account}</td>
                    <td className="px-4 py-3 text-hydra-muted">{l.description}</td>
                    <td className="px-4 py-3 text-hydra-muted">{l.reference || '—'}</td>
                    <td className="px-4 py-3 text-red-600 dark:text-red-400">
                      {l.debit ? formatINR(l.debit) : '—'}
                    </td>
                    <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">
                      {l.credit ? formatINR(l.credit) : '—'}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 font-medium text-hydra-dark dark:text-white">
                      {formatINR(l.balance)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {lines.length > 0 && (
              <tfoot>
                <tr className="bg-hydra-cream font-semibold dark:bg-[#1a1a20]">
                  <td className="px-4 py-3 text-hydra-dark dark:text-white" colSpan={4}>
                    Totals
                  </td>
                  <td className="px-4 py-3 text-red-600 dark:text-red-400">{formatINR(totals.debit)}</td>
                  <td className="px-4 py-3 text-emerald-600 dark:text-emerald-400">{formatINR(totals.credit)}</td>
                  <td className="px-4 py-3 text-hydra-dark dark:text-white">
                    {formatINR(totals.credit - totals.debit)}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </div>
    </div>
  );
};

// ── Overview ─────────────────────────────────────────────────────────────

const OverviewTab: React.FC<{
  transactions: Transaction[];
  notes: AccountingNote[];
  goTo: (t: TabKey) => void;
}> = ({ transactions, notes, goTo }) => {
  const month = useMemo(
    () => computeProfitLoss(transactions, startOfMonth(), today()),
    [transactions]
  );
  const year = useMemo(
    () => computeProfitLoss(transactions, startOfYear(), today()),
    [transactions]
  );
  const bs = useMemo(
    () => computeBalanceSheet(transactions, notes, today()),
    [transactions, notes]
  );

  return (
    <div className="space-y-5">
      <SectionTitle title="Finance Overview" subtitle="A quick pulse on the money this month and year-to-date." />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Income (This Month)" value={formatINR(month.totalIncome)} tone="positive" icon={TrendingUp} />
        <StatCard label="Expense (This Month)" value={formatINR(month.totalExpense)} tone="negative" icon={TrendingDown} />
        <StatCard
          label="Net Profit (This Month)"
          value={formatINR(month.netProfit)}
          sub={`Margin ${month.margin.toFixed(1)}%`}
          tone={month.netProfit >= 0 ? 'positive' : 'negative'}
          icon={Activity}
        />
        <StatCard label="Cash + Bank" value={formatINR(bs.cashInHand + bs.bankBalance)} tone="accent" icon={Wallet} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="YTD Income" value={formatINR(year.totalIncome)} />
        <StatCard label="YTD Expense" value={formatINR(year.totalExpense)} />
        <StatCard label="Receivable (Open)" value={formatINR(bs.accountsReceivable)} tone="positive" />
        <StatCard label="Payable (Open)" value={formatINR(bs.accountsPayable)} tone="negative" />
      </div>

      <div className={`${card} p-5`}>
        <h3 className="mb-4 font-serif text-lg text-hydra-dark dark:text-white">Jump to a report</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {TABS.filter((t) => t.key !== 'overview').map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.key}
                onClick={() => goTo(t.key)}
                className="flex flex-col items-start gap-2 rounded-xl border border-[#E8E4DD] p-4 text-left transition-colors hover:border-hydra-dark hover:bg-black/[0.02] dark:border-[#26262e] dark:hover:border-white dark:hover:bg-white/5"
              >
                <Icon className="h-5 w-5 text-hydra-accentDark" strokeWidth={1.5} />
                <span className="text-sm font-medium text-hydra-dark dark:text-white">{t.label}</span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

// ── page shell ─────────────────────────────────────────────────────────────

const FinancePage: React.FC = () => {
  const [tab, setTab] = useState<TabKey>('overview');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [notes, setNotes] = useState<AccountingNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const [txns, ns] = await Promise.all([financeApi.getTransactions(), financeApi.getNotes()]);
      setTransactions(txns);
      setNotes(ns);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load finance data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl text-hydra-dark dark:text-white">Finance &amp; Accounting</h1>
          <p className="mt-1 text-sm text-hydra-muted">
            Manage expenses, income, notes and view your financial statements.
          </p>
        </div>
        <button
          onClick={load}
          className="inline-flex items-center gap-2 rounded-xl border border-[#E8E4DD] px-3 py-2 text-xs text-hydra-muted transition-colors hover:border-hydra-dark hover:text-hydra-dark dark:border-[#26262e] dark:hover:text-white"
          title="Refresh"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Refresh
        </button>
      </div>

      {/* sub navigation */}
      <div className="flex gap-1.5 overflow-x-auto border-b border-[#E8E4DD] pb-px dark:border-[#26262e]">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.key;
          return (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`-mb-px inline-flex items-center gap-2 whitespace-nowrap border-b-2 px-3.5 py-2.5 text-sm transition-colors ${
                active
                  ? 'border-hydra-dark font-medium text-hydra-dark dark:border-hydra-accent dark:text-white'
                  : 'border-transparent text-hydra-muted hover:text-hydra-dark dark:hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" strokeWidth={1.5} />
              {t.label}
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className={`${card} py-16`}>
          <HydraHaloLoader label="Loading finance data" />
        </div>
      ) : error ? (
        <div className={`${card} flex flex-col items-center justify-center gap-3 py-16 text-center`}>
          <AlertTriangle className="h-8 w-8 text-red-500" />
          <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
          <button
            onClick={load}
            className="rounded-xl bg-hydra-dark px-4 py-2 text-sm font-medium text-white hover:bg-hydra-deep"
          >
            Retry
          </button>
        </div>
      ) : (
        <>
          {tab === 'overview' && (
            <OverviewTab transactions={transactions} notes={notes} goTo={setTab} />
          )}
          {tab === 'expenses' && (
            <TransactionsTab type="expense" transactions={transactions} onChanged={load} />
          )}
          {tab === 'income' && (
            <TransactionsTab type="income" transactions={transactions} onChanged={load} />
          )}
          {tab === 'notes' && <NotesTab notes={notes} onChanged={load} />}
          {tab === 'pl' && <ProfitLossTab transactions={transactions} />}
          {tab === 'balance' && <BalanceSheetTab transactions={transactions} notes={notes} />}
          {tab === 'cashflow' && <CashFlowTab transactions={transactions} />}
          {tab === 'ledger' && <LedgerTab transactions={transactions} notes={notes} />}
        </>
      )}
    </div>
  );
};

export default FinancePage;
