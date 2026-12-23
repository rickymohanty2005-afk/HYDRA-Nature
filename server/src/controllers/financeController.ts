import { Request, Response, NextFunction } from 'express';
import { FinanceTransaction, TxnType, PaymentMethod } from '../models/FinanceTransaction';
import { FinanceNote, NoteType, NoteStatus } from '../models/FinanceNote';
import { ApiError } from '../utils/apiError';

const TXN_TYPES: TxnType[] = ['income', 'expense'];
const METHODS: PaymentMethod[] = ['cash', 'bank', 'card', 'upi', 'cheque'];
const NOTE_TYPES: NoteType[] = ['credit', 'debit'];
const NOTE_STATUSES: NoteStatus[] = ['open', 'settled'];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const isValidDate = (d: unknown): d is string =>
  typeof d === 'string' && DATE_RE.test(d) && !isNaN(new Date(d).getTime());

const toAmount = (v: unknown): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : NaN;
};

// ── Transactions (Expense / Income Management) ───────────────────────────────

export const getTransactions = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const transactions = await FinanceTransaction.find().sort({ date: -1, createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: transactions });
  } catch (error) {
    next(error);
  }
};

export const createTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { date, type, category, description, amount, method, reference } = req.body;

    if (!isValidDate(date)) return next(new ApiError('A valid date (yyyy-mm-dd) is required', 400));
    if (!TXN_TYPES.includes(type)) return next(new ApiError('Type must be income or expense', 400));
    if (!category || !String(category).trim()) return next(new ApiError('Category is required', 400));
    if (!description || !String(description).trim())
      return next(new ApiError('Description is required', 400));
    const amt = toAmount(amount);
    if (!Number.isFinite(amt) || amt <= 0)
      return next(new ApiError('Amount must be greater than 0', 400));

    const transaction = await FinanceTransaction.create({
      date,
      type,
      category: String(category).trim(),
      description: String(description).trim(),
      amount: amt,
      method: METHODS.includes(method) ? method : 'bank',
      reference: reference ? String(reference).trim() : undefined,
    });

    res.status(201).json({ success: true, message: 'Entry recorded', data: transaction });
  } catch (error) {
    next(error);
  }
};

export const updateTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const transaction = await FinanceTransaction.findById(id);
    if (!transaction) return next(new ApiError('Transaction not found', 404));

    const { date, type, category, description, amount, method, reference } = req.body;

    if (date !== undefined) {
      if (!isValidDate(date)) return next(new ApiError('Invalid date', 400));
      transaction.date = date;
    }
    if (type !== undefined) {
      if (!TXN_TYPES.includes(type)) return next(new ApiError('Invalid type', 400));
      transaction.type = type;
    }
    if (category !== undefined) {
      if (!String(category).trim()) return next(new ApiError('Category is required', 400));
      transaction.category = String(category).trim();
    }
    if (description !== undefined) {
      if (!String(description).trim()) return next(new ApiError('Description is required', 400));
      transaction.description = String(description).trim();
    }
    if (amount !== undefined) {
      const amt = toAmount(amount);
      if (!Number.isFinite(amt) || amt <= 0)
        return next(new ApiError('Amount must be greater than 0', 400));
      transaction.amount = amt;
    }
    if (method !== undefined && METHODS.includes(method)) transaction.method = method;
    if (reference !== undefined) transaction.reference = String(reference).trim() || undefined;

    await transaction.save();
    res.status(200).json({ success: true, message: 'Entry updated', data: transaction });
  } catch (error) {
    next(error);
  }
};

export const deleteTransaction = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const transaction = await FinanceTransaction.findById(req.params.id);
    if (!transaction) return next(new ApiError('Transaction not found', 404));
    await transaction.deleteOne();
    res.status(200).json({ success: true, message: 'Entry deleted' });
  } catch (error) {
    next(error);
  }
};

// ── Credit / Debit Notes ─────────────────────────────────────────────────────

export const getNotes = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const notes = await FinanceNote.find().sort({ date: -1, createdAt: -1 }).lean();
    res.status(200).json({ success: true, data: notes });
  } catch (error) {
    next(error);
  }
};

export const createNote = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { date, noteType, party, description, amount, reference, status } = req.body;

    if (!isValidDate(date)) return next(new ApiError('A valid date (yyyy-mm-dd) is required', 400));
    if (!NOTE_TYPES.includes(noteType))
      return next(new ApiError('Note type must be credit or debit', 400));
    if (!party || !String(party).trim()) return next(new ApiError('Party is required', 400));
    const amt = toAmount(amount);
    if (!Number.isFinite(amt) || amt <= 0)
      return next(new ApiError('Amount must be greater than 0', 400));

    const note = await FinanceNote.create({
      date,
      noteType,
      party: String(party).trim(),
      description: description ? String(description).trim() : '',
      amount: amt,
      reference: reference ? String(reference).trim() : undefined,
      status: NOTE_STATUSES.includes(status) ? status : 'open',
    });

    res.status(201).json({ success: true, message: 'Note created', data: note });
  } catch (error) {
    next(error);
  }
};

export const updateNote = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const note = await FinanceNote.findById(id);
    if (!note) return next(new ApiError('Note not found', 404));

    const { date, noteType, party, description, amount, reference, status } = req.body;

    if (date !== undefined) {
      if (!isValidDate(date)) return next(new ApiError('Invalid date', 400));
      note.date = date;
    }
    if (noteType !== undefined) {
      if (!NOTE_TYPES.includes(noteType)) return next(new ApiError('Invalid note type', 400));
      note.noteType = noteType;
    }
    if (party !== undefined) {
      if (!String(party).trim()) return next(new ApiError('Party is required', 400));
      note.party = String(party).trim();
    }
    if (description !== undefined) note.description = String(description).trim();
    if (amount !== undefined) {
      const amt = toAmount(amount);
      if (!Number.isFinite(amt) || amt <= 0)
        return next(new ApiError('Amount must be greater than 0', 400));
      note.amount = amt;
    }
    if (reference !== undefined) note.reference = String(reference).trim() || undefined;
    if (status !== undefined && NOTE_STATUSES.includes(status)) note.status = status;

    await note.save();
    res.status(200).json({ success: true, message: 'Note updated', data: note });
  } catch (error) {
    next(error);
  }
};

export const deleteNote = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const note = await FinanceNote.findById(req.params.id);
    if (!note) return next(new ApiError('Note not found', 404));
    await note.deleteOne();
    res.status(200).json({ success: true, message: 'Note deleted' });
  } catch (error) {
    next(error);
  }
};
