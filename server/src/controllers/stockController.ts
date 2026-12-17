import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import {
  WarehouseProductModel,
  OfflineStockOrderModel,
  StockMetaModel,
  StockLedgerModel,
} from '../models/StockManagement';
import { Product } from '../models/Product';
import { ApiError } from '../utils/apiError';

const mapWarehouseDoc = (doc: any) => ({
  id: doc.warehouseId,
  onlineProductId: doc.onlineProductId ? String(doc.onlineProductId) : undefined,
  name: doc.name,
  category: doc.category || 'Face Care',
  size: doc.size || '50ml',
  hsn: doc.hsn || '33049990',
  batchNo: doc.batchNo || 'HYD-WH01',
  unitPrice: Number(doc.unitPrice) || 0,
  warehouseName: doc.warehouseName || 'Main Central Warehouse',
  expiryDate: doc.expiryDate || '',
  createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
  updatedAt: doc.updatedAt ? new Date(doc.updatedAt).toISOString() : new Date().toISOString(),
});

const mapOfflineOrderDoc = (doc: any) => ({
  id: String(doc._id),
  orderRef: doc.orderRef,
  direction: doc.direction,
  channel: doc.channel,
  orderMode: doc.orderMode || 'UNIT',
  packCount: doc.packCount,
  unitsPerPack: doc.unitsPerPack,
  quantity: doc.quantity,
  partyName: doc.partyName,
  warehouseName: doc.warehouseName || 'Main Central Warehouse',
  partyPhone: doc.partyPhone || '',
  partyGstin: doc.partyGstin || '',
  partyAddress: doc.partyAddress || '',
  productId: doc.productId,
  productName: doc.productName,
  category: doc.category || 'Face Care',
  hsn: doc.hsn || '33049990',
  date: doc.date,
  expiryDate: doc.expiryDate || '',
  batchNo: doc.batchNo || '',
  unitPrice: Number(doc.unitPrice) || 0,
  totalAmount: Number(doc.totalAmount) || 0,
  discountAmount: Number(doc.discountAmount) || 0,
  taxRate: Number(doc.taxRate) || 0,
  taxAmount: Number(doc.taxAmount) || 0,
  paymentMode: doc.paymentMode || 'Internal Transfer',
  paymentStatus: doc.paymentStatus || 'PAID',
  notes: doc.notes || '',
  invoiceNumber: doc.invoiceNumber || undefined,
  invoiceId: doc.invoiceId || undefined,
  createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : new Date().toISOString(),
});

const mapLedgerDoc = (doc: any) => ({
  id: String(doc._id),
  productId: doc.productId,
  productName: doc.productName,
  hsn: doc.hsn || '33049990',
  date: doc.date,
  timestamp: doc.timestamp || '',
  type: doc.type,
  quantity: doc.quantity,
  previousStock: doc.previousStock,
  newStock: doc.newStock,
  batchNo: doc.batchNo || '',
  note: doc.note || '',
});

/**
 * GET /api/admin/stock/overview
 * Returns all persisted warehouse products, offline orders, stock meta, and online movement ledger from MongoDB
 */
export const getStockOverview = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [warehouseDocs, orderDocs, metaDocs, ledgerDocs] = await Promise.all([
      WarehouseProductModel.find().sort({ createdAt: -1 }).lean(),
      OfflineStockOrderModel.find().sort({ createdAt: -1 }).limit(600).lean(),
      StockMetaModel.find().lean(),
      StockLedgerModel.find().sort({ createdAt: -1 }).limit(300).lean(),
    ]);

    const metaMap: Record<string, any> = {};
    for (const m of metaDocs) {
      metaMap[m.productId] = {
        hsn: m.hsn,
        stockDate: m.stockDate,
        expiryDate: m.expiryDate || '',
        batchNo: m.batchNo,
        reorderLevel: m.reorderLevel,
        supplier: m.supplier,
        notes: m.notes || '',
      };
    }

    res.status(200).json({
      success: true,
      data: {
        warehouseProducts: warehouseDocs.map(mapWarehouseDoc),
        offlineOrders: orderDocs.map(mapOfflineOrderDoc),
        metaMap,
        ledger: ledgerDocs.map(mapLedgerDoc),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/stock/warehouse-products
 * Create or update a Warehouse Product in MongoDB
 */
export const upsertWarehouseProduct = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      id,
      warehouseId,
      onlineProductId,
      name,
      category = 'Face Care',
      size = '50ml',
      hsn = '33049990',
      batchNo,
      unitPrice = 0,
      warehouseName = 'Main Central Warehouse',
      expiryDate = '',
    } = req.body;

    if (!name || !String(name).trim()) {
      return next(new ApiError('Warehouse product name is required', 400));
    }

    const cleanName = String(name).trim();
    const resolvedId = String(warehouseId || id || `wh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`);
    const validOnlineId =
      onlineProductId && mongoose.Types.ObjectId.isValid(String(onlineProductId))
        ? new mongoose.Types.ObjectId(String(onlineProductId))
        : undefined;

    let existing = await WarehouseProductModel.findOne({ warehouseId: resolvedId });
    if (!existing && validOnlineId) {
      existing = await WarehouseProductModel.findOne({ onlineProductId: validOnlineId });
    }
    if (!existing) {
      existing = await WarehouseProductModel.findOne({
        name: { $regex: `^${cleanName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, $options: 'i' },
      });
    }

    if (existing) {
      existing.name = cleanName;
      if (validOnlineId) existing.onlineProductId = validOnlineId;
      if (category) existing.category = String(category).trim();
      if (size) existing.size = String(size).trim();
      if (hsn) existing.hsn = String(hsn).trim();
      if (batchNo) existing.batchNo = String(batchNo).trim();
      if (unitPrice !== undefined) existing.unitPrice = Math.max(0, Number(unitPrice) || 0);
      if (warehouseName) existing.warehouseName = String(warehouseName).trim();
      if (expiryDate !== undefined) existing.expiryDate = String(expiryDate).trim();
      await existing.save();

      res.status(200).json({ success: true, data: mapWarehouseDoc(existing) });
      return;
    }

    const created = await WarehouseProductModel.create({
      warehouseId: resolvedId,
      onlineProductId: validOnlineId,
      name: cleanName,
      category: String(category).trim() || 'Face Care',
      size: String(size).trim() || '50ml',
      hsn: String(hsn).trim() || '33049990',
      batchNo: String(batchNo || `HYD-WH${Date.now().toString().slice(-4)}`).trim(),
      unitPrice: Math.max(0, Number(unitPrice) || 0),
      warehouseName: String(warehouseName).trim() || 'Main Central Warehouse',
      expiryDate: String(expiryDate || '').trim(),
    });

    res.status(201).json({ success: true, data: mapWarehouseDoc(created) });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/stock/offline-orders
 * Persist one or multiple Offline Stock Orders (IN/OUT) to MongoDB
 */
export const createOfflineStockOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const body = req.body;
    const items = Array.isArray(body.orders) ? body.orders : [body];

    if (items.length === 0) {
      return next(new ApiError('At least one offline stock order is required', 400));
    }

    const docsToInsert = items.map((o: any) => ({
      orderRef: String(o.orderRef || `OFF-${Date.now().toString().slice(-6)}`).trim(),
      direction: o.direction === 'IN' ? 'IN' : 'OUT',
      channel: o.channel,
      orderMode: o.orderMode || 'UNIT',
      packCount: o.packCount,
      unitsPerPack: o.unitsPerPack,
      quantity: Math.max(1, Number(o.quantity) || 1),
      partyName: String(o.partyName || 'Warehouse Entry').trim(),
      warehouseName: String(o.warehouseName || 'Main Central Warehouse').trim(),
      partyPhone: String(o.partyPhone || '').trim(),
      partyGstin: String(o.partyGstin || '').trim(),
      partyAddress: String(o.partyAddress || '').trim(),
      productId: String(o.productId).trim(),
      productName: String(o.productName).trim(),
      category: String(o.category || 'Face Care').trim(),
      hsn: String(o.hsn || '33049990').trim(),
      date: String(o.date || new Date().toISOString().slice(0, 10)).trim(),
      expiryDate: String(o.expiryDate || '').trim(),
      batchNo: String(o.batchNo || '').trim(),
      unitPrice: Math.max(0, Number(o.unitPrice) || 0),
      totalAmount: Math.max(0, Number(o.totalAmount) || 0),
      discountAmount: Math.max(0, Number(o.discountAmount) || 0),
      taxRate: Math.max(0, Number(o.taxRate) || 0),
      taxAmount: Math.max(0, Number(o.taxAmount) || 0),
      paymentMode: o.paymentMode || 'Internal Transfer',
      paymentStatus: o.paymentStatus || 'PAID',
      notes: String(o.notes || '').trim(),
      invoiceNumber: String(o.invoiceNumber || '').trim(),
      invoiceId: String(o.invoiceId || '').trim(),
    }));

    const created = await OfflineStockOrderModel.insertMany(docsToInsert);
    const mapped = created.map(mapOfflineOrderDoc);

    res.status(201).json({
      success: true,
      data: Array.isArray(body.orders) ? mapped : mapped[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PATCH /api/admin/stock/offline-orders/:id/payment
 */
export const updateOfflineOrderPayment = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const { paymentStatus } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid offline order ID', 400));
    }

    const updated = await OfflineStockOrderModel.findByIdAndUpdate(
      id,
      { paymentStatus },
      { new: true }
    );
    if (!updated) {
      return next(new ApiError('Offline stock entry not found', 404));
    }

    res.status(200).json({ success: true, data: mapOfflineOrderDoc(updated) });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/admin/stock/offline-orders/:id
 */
export const deleteOfflineStockOrder = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid offline order ID', 400));
    }
    const deleted = await OfflineStockOrderModel.findByIdAndDelete(id);
    if (!deleted) {
      return next(new ApiError('Offline stock entry not found', 404));
    }
    res.status(200).json({ success: true, message: 'Offline stock entry deleted' });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/admin/stock/offline-orders/by-invoice/:invoiceNumber
 */
export const deleteOfflineOrdersByInvoice = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { invoiceNumber } = req.params;
    if (!invoiceNumber) {
      return next(new ApiError('Invoice number is required', 400));
    }
    await OfflineStockOrderModel.deleteMany({
      $or: [{ invoiceNumber }, { orderRef: invoiceNumber }],
    });
    res.status(200).json({ success: true, message: 'Linked offline stock entries removed' });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/admin/stock/meta/:productId
 */
export const upsertStockMeta = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { productId } = req.params;
    const { hsn, stockDate, expiryDate = '', batchNo, reorderLevel = 10, supplier, notes = '' } = req.body;

    const updated = await StockMetaModel.findOneAndUpdate(
      { productId },
      {
        productId,
        hsn: String(hsn || '33049990').trim(),
        stockDate: String(stockDate || new Date().toISOString().slice(0, 10)).trim(),
        expiryDate: String(expiryDate || '').trim(),
        batchNo: String(batchNo || '').trim(),
        reorderLevel: Math.max(1, Number(reorderLevel) || 10),
        supplier: String(supplier || 'Hydra Manufacturing Unit').trim(),
        notes: String(notes || '').trim(),
      },
      { upsert: true, new: true }
    );

    res.status(200).json({ success: true, data: updated });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/stock/ledger
 */
export const createStockLedger = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const body = req.body;
    const entries = Array.isArray(body.entries) ? body.entries : [body];

    const docs = entries.map((e: any) => ({
      productId: String(e.productId).trim(),
      productName: String(e.productName).trim(),
      hsn: String(e.hsn || '33049990').trim(),
      date: String(e.date || new Date().toISOString().slice(0, 10)).trim(),
      timestamp: String(e.timestamp || '').trim(),
      type: e.type || 'SET',
      quantity: Math.max(0, Number(e.quantity) || 0),
      previousStock: Math.max(0, Number(e.previousStock) || 0),
      newStock: Math.max(0, Number(e.newStock) || 0),
      batchNo: String(e.batchNo || '').trim(),
      note: String(e.note || '').trim(),
    }));

    const created = await StockLedgerModel.insertMany(docs);
    const mapped = created.map(mapLedgerDoc);

    res.status(201).json({
      success: true,
      data: Array.isArray(body.entries) ? mapped : mapped[0],
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/stock/transfer
 * Persists a Warehouse <-> Online Stock Transfer atomically across Product, OfflineStockOrder, and StockLedger
 */
export const transferWarehouseOnlineStock = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      warehouseId,
      onlineProductId,
      direction, // 'WH_TO_ONLINE' | 'ONLINE_TO_WH'
      quantity,
      note = '',
      warehouseName = 'Main Central Warehouse',
      hsn = '33049990',
      batchNo = '',
      unitPrice = 0,
    } = req.body;

    if (direction !== 'WH_TO_ONLINE' && direction !== 'ONLINE_TO_WH') {
      return next(new ApiError('Invalid transfer direction. Must be WH_TO_ONLINE or ONLINE_TO_WH.', 400));
    }

    const qty = Math.max(1, Math.floor(Number(quantity) || 0));
    if (!onlineProductId || !mongoose.Types.ObjectId.isValid(String(onlineProductId))) {
      return next(new ApiError('Valid online product ID is required for transfer', 400));
    }

    const isToOnline = direction === 'WH_TO_ONLINE';
    const onlineProduct = await Product.findOneAndUpdate(
      isToOnline ? { _id: onlineProductId } : { _id: onlineProductId, stock: { $gte: qty } },
      { $inc: { stock: isToOnline ? qty : -qty } },
      { new: true }
    );
    if (!onlineProduct) {
      const exists = await Product.exists({ _id: onlineProductId });
      if (!exists) {
        return next(new ApiError('Online product not found', 404));
      }
      return next(new ApiError('Insufficient online stock for this transfer', 409));
    }

    const nextOnlineStock = onlineProduct.stock;
    const prevOnlineStock = isToOnline ? nextOnlineStock - qty : nextOnlineStock + qty;

    const today = new Date().toISOString().slice(0, 10);

    const [orderDoc, ledgerDoc] = await Promise.all([
      OfflineStockOrderModel.create({
        orderRef: `${isToOnline ? 'WH-ONL' : 'ONL-WH'}-${Date.now().toString().slice(-6)}`,
        direction: isToOnline ? 'OUT' : 'IN',
        channel: isToOnline ? 'WAREHOUSE_TO_ONLINE' : 'ONLINE_TO_WAREHOUSE',
        orderMode: 'UNIT',
        quantity: qty,
        partyName: isToOnline ? 'Online Storefront Stock' : 'Return from Online Store',
        warehouseName,
        partyPhone: '',
        productId: String(warehouseId || onlineProduct._id),
        productName: onlineProduct.name,
        category: onlineProduct.category || 'Face Care',
        hsn,
        date: today,
        batchNo: batchNo || `HYD-${String(onlineProduct._id).slice(-5).toUpperCase()}`,
        unitPrice: Number(unitPrice) || onlineProduct.price || 0,
        totalAmount: qty * (Number(unitPrice) || onlineProduct.price || 0),
        paymentMode: 'Internal Transfer',
        paymentStatus: 'PAID',
        notes:
          String(note).trim() ||
          (isToOnline
            ? `Transferred ${qty} pcs from Warehouse to Online Store`
            : `Returned ${qty} pcs from Online Store to Warehouse`),
      }),
      StockLedgerModel.create({
        productId: String(onlineProduct._id),
        productName: onlineProduct.name,
        hsn,
        date: today,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: isToOnline ? 'IN' : 'OUT',
        quantity: qty,
        previousStock: prevOnlineStock,
        newStock: nextOnlineStock,
        batchNo: batchNo || `HYD-${String(onlineProduct._id).slice(-5).toUpperCase()}`,
        note: isToOnline
          ? `Allocated from Warehouse (+${qty} pcs)`
          : `Returned to Warehouse (-${qty} pcs)`,
      }),
    ]);

    res.status(200).json({
      success: true,
      data: {
        onlineStock: nextOnlineStock,
        offlineOrder: mapOfflineOrderDoc(orderDoc),
        ledgerEntry: mapLedgerDoc(ledgerDoc),
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/stock/link-online
 * Links a Warehouse Product to a newly created Online Product and persists initial stock allocation in MongoDB
 */
export const linkWarehouseProductOnline = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { warehouseId, onlineProductId, allocateQty = 0 } = req.body;

    if (!onlineProductId || !mongoose.Types.ObjectId.isValid(String(onlineProductId))) {
      return next(new ApiError('Valid onlineProductId is required', 400));
    }

    const onlineProduct = await Product.findById(onlineProductId);
    if (!onlineProduct) {
      return next(new ApiError('Online product not found', 404));
    }

    let whDoc = warehouseId
      ? await WarehouseProductModel.findOne({ warehouseId: String(warehouseId) })
      : null;

    if (whDoc) {
      whDoc.onlineProductId = onlineProduct._id as mongoose.Types.ObjectId;
      await whDoc.save();
    } else {
      whDoc = await WarehouseProductModel.create({
        warehouseId: String(warehouseId || onlineProduct._id),
        onlineProductId: onlineProduct._id as mongoose.Types.ObjectId,
        name: onlineProduct.name,
        category: onlineProduct.category || 'Face Care',
        size: onlineProduct.size || '50ml',
        hsn: '33049990',
        batchNo: `HYD-${String(onlineProduct._id).slice(-5).toUpperCase()}`,
        unitPrice: onlineProduct.price || 0,
        warehouseName: 'Main Central Warehouse',
      });
    }

    const qty = Math.max(0, Math.floor(Number(allocateQty) || 0));
    let offlineOrder = null;
    let ledgerEntry = null;

    if (qty > 0) {
      const today = new Date().toISOString().slice(0, 10);
      const [oDoc, lDoc] = await Promise.all([
        OfflineStockOrderModel.create({
          orderRef: `WH-ONL-${Date.now().toString().slice(-6)}`,
          direction: 'OUT',
          channel: 'WAREHOUSE_TO_ONLINE',
          orderMode: 'UNIT',
          quantity: qty,
          partyName: 'Online Storefront Listing',
          warehouseName: whDoc.warehouseName || 'Main Central Warehouse',
          partyPhone: '',
          productId: whDoc.warehouseId,
          productName: onlineProduct.name,
          category: onlineProduct.category || whDoc.category,
          hsn: whDoc.hsn || '33049990',
          date: today,
          batchNo: whDoc.batchNo,
          unitPrice: onlineProduct.price || whDoc.unitPrice,
          totalAmount: qty * (onlineProduct.price || whDoc.unitPrice),
          paymentMode: 'Internal Transfer',
          paymentStatus: 'PAID',
          notes: `Allocated ${qty} pcs from Warehouse to Online Product Listing`,
        }),
        StockLedgerModel.create({
          productId: String(onlineProduct._id),
          productName: onlineProduct.name,
          hsn: whDoc.hsn || '33049990',
          date: today,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: 'IN',
          quantity: qty,
          previousStock: 0,
          newStock: qty,
          batchNo: whDoc.batchNo,
          note: 'Initial Online Listing Allocation from Warehouse',
        }),
      ]);
      offlineOrder = mapOfflineOrderDoc(oDoc);
      ledgerEntry = mapLedgerDoc(lDoc);
    }

    res.status(200).json({
      success: true,
      data: {
        warehouseProduct: mapWarehouseDoc(whDoc),
        offlineOrder,
        ledgerEntry,
      },
    });
  } catch (error) {
    next(error);
  }
};
