import { Router } from 'express';
import {
  getTransactions,
  createTransaction,
  updateTransaction,
  deleteTransaction,
  getNotes,
  createNote,
  updateNote,
  deleteNote,
} from '../controllers/financeController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

// All finance routes are admin-only
router.use(protect, authorize('admin'));

// Transactions (Expense / Income Management)
router.get('/transactions', getTransactions);
router.post('/transactions', createTransaction);
router.put('/transactions/:id', updateTransaction);
router.delete('/transactions/:id', deleteTransaction);

// Credit / Debit Notes
router.get('/notes', getNotes);
router.post('/notes', createNote);
router.put('/notes/:id', updateNote);
router.delete('/notes/:id', deleteNote);

export default router;
