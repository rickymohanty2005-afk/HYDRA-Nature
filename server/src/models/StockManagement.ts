import mongoose, { Document, Schema } from 'mongoose';

export type OfflineChannelType =
  | 'FACTORY_TO_WAREHOUSE'
  | 'WAREHOUSE_TO_ONLINE'
  | 'ONLINE_TO_WAREHOUSE'
  | 'STORE_DISPATCH'
  | 'CONSUMER'
  | 'SUPPLIER'
  | 'PARLOUR';

export interface IWarehouseProduct extends Document {
  warehouseId: string;
  onlineProductId?: mongoose.Types.ObjectId;
  name: string;
  category: string;
  size: string;
  hsn: string;
  batchNo: string;
  unitPrice: number;
  warehouseName: string;
  expiryDate?: string;
  createdAt: Date;
  updatedAt: Date;
}

const WarehouseProductSchema = new Schema<IWarehouseProduct>(
  {
    warehouseId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    onlineProductId: {
      type: Schema.Types.ObjectId,
      ref: 'Product',
      required: false,
    },
    name: {
      type: String,
      required: [true, 'Warehouse product name is required'],
      trim: true,
    },
    category: {
      type: String,
      default: 'Face Care',
      trim: true,
    },
    size: {
      type: String,
      default: '50ml',
      trim: true,
    },
    hsn: {
      type: String,
      default: '33049990',
      trim: true,
    },
    batchNo: {
      type: String,
      default: 'HYD-WH01',
      trim: true,
    },
    unitPrice: {
      type: Number,
      default: 0,
      min: 0,
    },
    warehouseName: {
      type: String,
      default: 'Main Central Warehouse',
      trim: true,
    },
    expiryDate: {
      type: String,
      default: '',
      trim: true,
    },
  },
  { timestamps: true }
);

WarehouseProductSchema.index({ onlineProductId: 1 });
WarehouseProductSchema.index({ name: 1 });

export interface IOfflineStockOrder extends Document {
  orderRef: string;
  direction: 'IN' | 'OUT';
  channel: OfflineChannelType;
  orderMode: 'UNIT' | 'BULK';
  packCount?: number;
  unitsPerPack?: number;
  quantity: number;
  partyName: string;
  warehouseName?: string;
  partyPhone?: string;
  partyGstin?: string;
  partyAddress?: string;
  productId: string;
  productName: string;
  category: string;
  hsn: string;
  date: string;
  expiryDate?: string;
  batchNo: string;
  unitPrice: number;
  totalAmount: number;
  discountAmount?: number;
  taxRate?: number;
  taxAmount?: number;
  paymentMode: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Internal Transfer';
  paymentStatus: 'PAID' | 'PENDING' | 'PARTIAL';
  notes?: string;
  invoiceNumber?: string;
  invoiceId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const OfflineStockOrderSchema = new Schema<IOfflineStockOrder>(
  {
    orderRef: { type: String, required: true, trim: true },
    direction: { type: String, enum: ['IN', 'OUT'], required: true },
    channel: {
      type: String,
      enum: [
        'FACTORY_TO_WAREHOUSE',
        'WAREHOUSE_TO_ONLINE',
        'ONLINE_TO_WAREHOUSE',
        'STORE_DISPATCH',
        'CONSUMER',
        'SUPPLIER',
        'PARLOUR',
      ],
      required: true,
    },
    orderMode: { type: String, enum: ['UNIT', 'BULK'], default: 'UNIT' },
    packCount: { type: Number },
    unitsPerPack: { type: Number },
    quantity: { type: Number, required: true, min: 1 },
    partyName: { type: String, required: true, trim: true },
    warehouseName: { type: String, default: 'Main Central Warehouse', trim: true },
    partyPhone: { type: String, default: '', trim: true },
    partyGstin: { type: String, default: '', trim: true },
    partyAddress: { type: String, default: '', trim: true },
    productId: { type: String, required: true, trim: true },
    productName: { type: String, required: true, trim: true },
    category: { type: String, default: 'Face Care', trim: true },
    hsn: { type: String, default: '33049990', trim: true },
    date: { type: String, required: true, trim: true },
    expiryDate: { type: String, default: '', trim: true },
    batchNo: { type: String, default: '', trim: true },
    unitPrice: { type: Number, default: 0, min: 0 },
    totalAmount: { type: Number, default: 0, min: 0 },
    discountAmount: { type: Number, default: 0, min: 0 },
    taxRate: { type: Number, default: 0, min: 0 },
    taxAmount: { type: Number, default: 0, min: 0 },
    paymentMode: {
      type: String,
      enum: ['Cash', 'UPI', 'Card', 'Bank Transfer', 'Internal Transfer'],
      default: 'Internal Transfer',
    },
    paymentStatus: {
      type: String,
      enum: ['PAID', 'PENDING', 'PARTIAL'],
      default: 'PAID',
    },
    notes: { type: String, default: '', trim: true },
    invoiceNumber: { type: String, default: '', trim: true },
    invoiceId: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

OfflineStockOrderSchema.index({ productId: 1, createdAt: -1 });
OfflineStockOrderSchema.index({ orderRef: 1 });
OfflineStockOrderSchema.index({ invoiceNumber: 1 });

export interface IStockMetaRecord extends Document {
  productId: string;
  hsn: string;
  stockDate: string;
  expiryDate?: string;
  batchNo: string;
  reorderLevel: number;
  supplier: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const StockMetaRecordSchema = new Schema<IStockMetaRecord>(
  {
    productId: { type: String, required: true, unique: true, trim: true },
    hsn: { type: String, default: '33049990', trim: true },
    stockDate: { type: String, required: true, trim: true },
    expiryDate: { type: String, default: '', trim: true },
    batchNo: { type: String, default: '', trim: true },
    reorderLevel: { type: Number, default: 10, min: 1 },
    supplier: { type: String, default: 'Hydra Manufacturing Unit', trim: true },
    notes: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

export interface IStockLedgerRecord extends Document {
  productId: string;
  productName: string;
  hsn: string;
  date: string;
  timestamp: string;
  type: 'IN' | 'OUT' | 'SET';
  quantity: number;
  previousStock: number;
  newStock: number;
  batchNo: string;
  note: string;
  createdAt: Date;
  updatedAt: Date;
}

const StockLedgerRecordSchema = new Schema<IStockLedgerRecord>(
  {
    productId: { type: String, required: true, trim: true },
    productName: { type: String, required: true, trim: true },
    hsn: { type: String, default: '33049990', trim: true },
    date: { type: String, required: true, trim: true },
    timestamp: { type: String, default: '', trim: true },
    type: { type: String, enum: ['IN', 'OUT', 'SET'], required: true },
    quantity: { type: Number, required: true, min: 0 },
    previousStock: { type: Number, required: true, min: 0 },
    newStock: { type: Number, required: true, min: 0 },
    batchNo: { type: String, default: '', trim: true },
    note: { type: String, default: '', trim: true },
  },
  { timestamps: true }
);

StockLedgerRecordSchema.index({ productId: 1, createdAt: -1 });

export const WarehouseProductModel = mongoose.model<IWarehouseProduct>(
  'WarehouseProduct',
  WarehouseProductSchema
);
export const OfflineStockOrderModel = mongoose.model<IOfflineStockOrder>(
  'OfflineStockOrder',
  OfflineStockOrderSchema
);
export const StockMetaModel = mongoose.model<IStockMetaRecord>(
  'StockMeta',
  StockMetaRecordSchema
);
export const StockLedgerModel = mongoose.model<IStockLedgerRecord>(
  'StockLedger',
  StockLedgerRecordSchema
);
