import mongoose, { Document, Schema } from 'mongoose';

export interface ISalesStoreInventoryItem {
  warehouseId: string;
  onlineProductId?: mongoose.Types.ObjectId;
  productName: string;
  category: string;
  size: string;
  hsn: string;
  batchNo: string;
  unitPrice: number;
  dispatchedQty: number;
  soldQty: number;
  availableQty: number;
  lastDispatchDate: string;
}

export interface ISalesStore extends Document {
  unitType: 'Store' | 'Sales Person';
  storeNo: string;
  storeName: string;
  location: string;
  managerName: string;
  managerEmail: string;
  managerPhone: string;
  managerUserId: mongoose.Types.ObjectId;
  isActive: boolean;
  inventory: ISalesStoreInventoryItem[];
  createdAt: Date;
  updatedAt: Date;
}

const SalesStoreInventoryItemSchema = new Schema<ISalesStoreInventoryItem>(
  {
    warehouseId: { type: String, required: true, trim: true },
    onlineProductId: { type: Schema.Types.ObjectId, ref: 'Product', required: false },
    productName: { type: String, required: true, trim: true },
    category: { type: String, default: 'Face Care', trim: true },
    size: { type: String, default: '50ml', trim: true },
    hsn: { type: String, default: '33049990', trim: true },
    batchNo: { type: String, default: 'HYD-WH01', trim: true },
    unitPrice: { type: Number, required: true, min: 0 },
    dispatchedQty: { type: Number, default: 0, min: 0 },
    soldQty: { type: Number, default: 0, min: 0 },
    availableQty: { type: Number, default: 0, min: 0 },
    lastDispatchDate: { type: String, default: '' },
  },
  { _id: false }
);

const SalesStoreSchema = new Schema<ISalesStore>(
  {
    unitType: {
      type: String,
      enum: ['Store', 'Sales Person'],
      default: 'Store',
      index: true,
    },
    storeNo: {
      type: String,
      required: [true, 'Sale No / Store No is required'],
      unique: true,
      trim: true,
      uppercase: true,
    },
    storeName: {
      type: String,
      required: [true, 'Store / Sales name is required'],
      trim: true,
    },
    location: {
      type: String,
      default: '',
      trim: true,
    },
    managerName: {
      type: String,
      required: [true, 'Sales manager name is required'],
      trim: true,
    },
    managerEmail: {
      type: String,
      required: [true, 'Manager email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    managerPhone: {
      type: String,
      default: '',
      trim: true,
    },
    managerUserId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    inventory: {
      type: [SalesStoreInventoryItemSchema],
      default: [],
    },
  },
  { timestamps: true }
);

SalesStoreSchema.index({ managerUserId: 1 });

export interface ISalesStoreInvoiceItem {
  warehouseId: string;
  productName: string;
  hsn: string;
  batchNo: string;
  size: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface ISalesStoreInvoice extends Document {
  invoiceNumber: string;
  storeId: mongoose.Types.ObjectId;
  storeNo: string;
  storeName: string;
  invoiceDate: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  items: ISalesStoreInvoiceItem[];
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: 'cash' | 'upi' | 'card' | 'netbanking';
  paymentStatus: 'paid' | 'pending';
  notes: string;
  createdBy: mongoose.Types.ObjectId;
  createdByName: string;
  createdAt: Date;
  updatedAt: Date;
}

const SalesStoreInvoiceItemSchema = new Schema<ISalesStoreInvoiceItem>(
  {
    warehouseId: { type: String, required: true, trim: true },
    productName: { type: String, required: true, trim: true },
    hsn: { type: String, default: '33049990', trim: true },
    batchNo: { type: String, default: '', trim: true },
    size: { type: String, default: '50ml', trim: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    total: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const SalesStoreInvoiceSchema = new Schema<ISalesStoreInvoice>(
  {
    invoiceNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      uppercase: true,
    },
    storeId: {
      type: Schema.Types.ObjectId,
      ref: 'SalesStore',
      required: true,
    },
    storeNo: { type: String, required: true, trim: true },
    storeName: { type: String, required: true, trim: true },
    invoiceDate: { type: String, required: true, trim: true },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    customerEmail: { type: String, default: '', trim: true },
    customerAddress: { type: String, default: '', trim: true },
    items: {
      type: [SalesStoreInvoiceItemSchema],
      required: true,
      validate: [(v: ISalesStoreInvoiceItem[]) => v.length > 0, 'At least one item is required'],
    },
    subtotal: { type: Number, required: true, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxRate: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, required: true, min: 0 },
    paymentMethod: {
      type: String,
      enum: ['cash', 'upi', 'card', 'netbanking'],
      default: 'cash',
    },
    paymentStatus: {
      type: String,
      enum: ['paid', 'pending'],
      default: 'paid',
    },
    notes: { type: String, default: '', trim: true },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    createdByName: { type: String, default: 'Sales Manager', trim: true },
  },
  { timestamps: true }
);

SalesStoreInvoiceSchema.index({ storeId: 1, createdAt: -1 });

export const SalesStoreModel = mongoose.model<ISalesStore>('SalesStore', SalesStoreSchema);
export const SalesStoreInvoiceModel = mongoose.model<ISalesStoreInvoice>(
  'SalesStoreInvoice',
  SalesStoreInvoiceSchema
);
