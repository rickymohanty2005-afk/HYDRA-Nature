import mongoose, { Document, Schema } from 'mongoose';

export type NoteType = 'credit' | 'debit';
export type NoteStatus = 'open' | 'settled';

export interface IFinanceNote extends Document {
  date: string; // yyyy-mm-dd
  noteType: NoteType; // debit = receivable (owed to us), credit = payable (we owe)
  party: string;
  description: string;
  amount: number;
  reference?: string;
  status: NoteStatus;
  createdAt: Date;
  updatedAt: Date;
}

const FinanceNoteSchema = new Schema<IFinanceNote>(
  {
    date: {
      type: String,
      required: [true, 'Date is required'],
      match: [/^\d{4}-\d{2}-\d{2}$/, 'Date must be in yyyy-mm-dd format'],
    },
    noteType: {
      type: String,
      enum: ['credit', 'debit'],
      required: true,
    },
    party: {
      type: String,
      required: [true, 'Party is required'],
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0, 'Amount cannot be negative'],
    },
    reference: {
      type: String,
      trim: true,
    },
    status: {
      type: String,
      enum: ['open', 'settled'],
      default: 'open',
    },
  },
  { timestamps: true }
);

FinanceNoteSchema.index({ date: -1 });
FinanceNoteSchema.index({ noteType: 1, status: 1 });

export const FinanceNote = mongoose.model<IFinanceNote>('FinanceNote', FinanceNoteSchema);
