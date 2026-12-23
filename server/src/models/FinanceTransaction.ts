import mongoose, { Document, Schema } from 'mongoose';

export type TxnType = 'income' | 'expense';
export type PaymentMethod = 'cash' | 'bank' | 'card' | 'upi' | 'cheque';

export interface IFinanceTransaction extends Document {
  date: string; // yyyy-mm-dd
  type: TxnType;
  category: string;
  description: string;
  amount: number;
  method: PaymentMethod;
  reference?: string;
  createdAt: Date;
  updatedAt: Date;
}

const FinanceTransactionSchema = new Schema<IFinanceTransaction>(
  {
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in yyyy-mm-dd format'],
    },
    type: {
      type: String,
      enum: ['income', 'expense'],
      required: true,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      trim: true,
    },
    description: {
      type: String,
      required: [true, 'Description is required'],
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    method: {
      type: String,
      enum: ['cash', 'bank', 'card', 'upi', 'cheque'],
      default: 'bank',
    },
    reference: {
      type: String,
      trim: true,
    },
  },
  { timestamps: true }
);

FinanceTransactionSchema.index({ date: -1 });
FinanceTransactionSchema.index({ type: 1, date: -1 });

export const FinanceTransaction = mongoose.model<IFinanceTransaction>(
  'FinanceTransaction',
  FinanceTransactionSchema
);
