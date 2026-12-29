import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import { AuthRequest } from '../middleware/auth';
import { User } from '../models/User';
import { SalesStoreModel, SalesStoreInvoiceModel } from '../models/SalesStore';
import { OfflineStockOrderModel } from '../models/StockManagement';
import { ApiError } from '../utils/apiError';

const generateStoreInvoiceNumber = async (storeNo: string): Promise<string> => {
  const year = new Date().getFullYear();
  const cleanStoreNo = storeNo.replace(/[^A-Z0-9]/gi, '').toUpperCase().slice(0, 8) || 'STR';
  const count = await SalesStoreInvoiceModel.countDocuments();
  let candidate = `HYD-${cleanStoreNo}-${year}-${1001 + count}`;
  const exists = await SalesStoreInvoiceModel.findOne({ invoiceNumber: candidate });
  if (exists) {
    candidate = `HYD-${cleanStoreNo}-${year}-${Math.floor(10000 + Math.random() * 90000)}`;
  }
  return candidate;
};

/**
 * GET /api/admin/sales-stores
 * Admin: List all Sales / Stores with inventory summary and invoice stats
 */
export const getAllSalesStores = async (
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const [stores, invoiceAgg] = await Promise.all([
      SalesStoreModel.find().sort({ createdAt: -1 }).lean(),
      SalesStoreInvoiceModel.aggregate([
        {
          $group: {
            _id: '$storeId',
            invoiceCount: { $sum: 1 },
            totalRevenue: { $sum: '$totalAmount' },
          },
        },
      ]),
    ]);

    const aggMap = new Map<string, { invoiceCount: number; totalRevenue: number }>();
    for (const row of invoiceAgg) {
      aggMap.set(String(row._id), {
        invoiceCount: row.invoiceCount || 0,
        totalRevenue: Math.round((row.totalRevenue || 0) * 100) / 100,
      });
    }

    const enriched = stores.map((st) => {
      const stats = aggMap.get(String(st._id)) || { invoiceCount: 0, totalRevenue: 0 };
      const totalDispatched = (st.inventory || []).reduce((s, it) => s + (it.dispatchedQty || 0), 0);
      const totalSold = (st.inventory || []).reduce((s, it) => s + (it.soldQty || 0), 0);
      const totalAvailable = (st.inventory || []).reduce((s, it) => s + (it.availableQty || 0), 0);
      return {
        ...st,
        stats: {
          ...stats,
          totalDispatched,
          totalSold,
          totalAvailable,
          skuCount: (st.inventory || []).length,
        },
      };
    });

    res.status(200).json({ success: true, data: enriched });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/sales-stores
 * Admin: Create a Sales / Store unit AND create its Sales Manager login account (Gmail + Password)
 */
export const createSalesStore = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const {
      unitType = 'Store',
      storeNo,
      storeName,
      location = '',
      managerName,
      managerEmail,
      password,
      managerPhone = '',
    } = req.body;

    const cleanUnitType = unitType === 'Sales Person' ? 'Sales Person' : 'Store';

    if (!storeNo || !String(storeNo).trim()) {
      return next(new ApiError('Sale No / Store No is required', 400));
    }
    if (!storeName || !String(storeName).trim()) {
      return next(new ApiError('Store / Sales name is required', 400));
    }
    if (!managerName || !String(managerName).trim()) {
      return next(new ApiError('Sales manager name is required', 400));
    }
    if (!managerEmail || !String(managerEmail).trim()) {
      return next(new ApiError('Manager Gmail address is required', 400));
    }
    if (!password || String(password).length < 6) {
      return next(new ApiError('Password must be at least 6 characters', 400));
    }

    const cleanStoreNo = String(storeNo).trim().toUpperCase();
    const cleanEmail = String(managerEmail).trim().toLowerCase();

    const existingStoreNo = await SalesStoreModel.findOne({ storeNo: cleanStoreNo });
    if (existingStoreNo) {
      return next(new ApiError(`Store / Sale No "${cleanStoreNo}" already exists`, 400));
    }

    const existingUser = await User.findOne({ email: cleanEmail });
    if (existingUser) {
      return next(new ApiError(`An account with email "${cleanEmail}" already exists`, 400));
    }

    // Create Sales Manager user account (password auto-hashed by User pre-save hook)
    const managerUser = await User.create({
      name: String(managerName).trim(),
      email: cleanEmail,
      password: String(password),
      phone: String(managerPhone).trim(),
      role: 'sales_manager',
    });

    const store = await SalesStoreModel.create({
      unitType: cleanUnitType,
      storeNo: cleanStoreNo,
      storeName: String(storeName).trim(),
      location: String(location).trim(),
      managerName: String(managerName).trim(),
      managerEmail: cleanEmail,
      managerPhone: String(managerPhone).trim(),
      managerUserId: managerUser._id,
      isActive: true,
      inventory: [],
    });

    managerUser.assignedStoreId = store._id as mongoose.Types.ObjectId;
    managerUser.assignedStoreNo = store.storeNo;
    managerUser.assignedStoreName = store.storeName;
    await managerUser.save();

    res.status(201).json({
      success: true,
      message: `Sales / Store ${store.storeNo} created with Sales Manager login (${cleanEmail})`,
      data: store,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/admin/sales-stores/:id/dispatch
 * Admin: Dispatch Warehouse Stock (Unit, Batch, Price) to a specific Sales / Store
 * Also records STORE_DISPATCH OUT in OfflineStockOrderModel so Warehouse stock auto-reduces
 */
export const dispatchWarehouseToStore = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      warehouseId,
      onlineProductId,
      productName,
      category = 'Face Care',
      size = '50ml',
      hsn = '33049990',
      batchNo = 'HYD-WH01',
      quantity,
      unitPrice,
      date,
      notes = '',
      warehouseName = 'Main Central Warehouse',
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid store ID', 400));
    }

    const store = await SalesStoreModel.findById(id);
    if (!store) {
      return next(new ApiError('Sales / Store not found', 404));
    }

    const qty = Math.max(1, Math.floor(Number(quantity) || 0));
    const rate = Math.max(0, Number(unitPrice) || 0);
    if (!warehouseId || !productName) {
      return next(new ApiError('Warehouse product is required', 400));
    }

    const dispatchDate = String(date || new Date().toISOString().slice(0, 10)).trim();
    const cleanBatch = String(batchNo || 'HYD-WH01').trim();

    // Update or push product+batch in store.inventory
    const existingIdx = store.inventory.findIndex(
      (it) => it.warehouseId === String(warehouseId) && it.batchNo === cleanBatch
    );

    if (existingIdx !== -1) {
      store.inventory[existingIdx].dispatchedQty += qty;
      store.inventory[existingIdx].availableQty += qty;
      store.inventory[existingIdx].unitPrice = rate;
      store.inventory[existingIdx].hsn = String(hsn).trim() || store.inventory[existingIdx].hsn;
      store.inventory[existingIdx].lastDispatchDate = dispatchDate;
    } else {
      const validOnlineId =
        onlineProductId && mongoose.Types.ObjectId.isValid(String(onlineProductId))
          ? new mongoose.Types.ObjectId(String(onlineProductId))
          : undefined;
      store.inventory.push({
        warehouseId: String(warehouseId),
        onlineProductId: validOnlineId,
        productName: String(productName).trim(),
        category: String(category).trim() || 'Face Care',
        size: String(size).trim() || '50ml',
        hsn: String(hsn).trim() || '33049990',
        batchNo: cleanBatch,
        unitPrice: rate,
        dispatchedQty: qty,
        soldQty: 0,
        availableQty: qty,
        lastDispatchDate: dispatchDate,
      });
    }

    await store.save();

    // Record OUT dispatch in Warehouse OfflineStockOrderModel so Warehouse balance updates automatically
    const offlineOrder = await OfflineStockOrderModel.create({
      orderRef: `STR-${store.storeNo}-${Date.now().toString().slice(-5)}`,
      direction: 'OUT',
      channel: 'STORE_DISPATCH',
      orderMode: 'UNIT',
      quantity: qty,
      partyName: `${store.storeNo} — ${store.storeName}`,
      warehouseName: String(warehouseName).trim() || 'Main Central Warehouse',
      partyPhone: store.managerPhone || '',
      productId: String(warehouseId),
      productName: String(productName).trim(),
      category: String(category).trim() || 'Face Care',
      hsn: String(hsn).trim() || '33049990',
      date: dispatchDate,
      batchNo: cleanBatch,
      unitPrice: rate,
      totalAmount: qty * rate,
      paymentMode: 'Internal Transfer',
      paymentStatus: 'PAID',
      notes: notes
        ? `Dispatched to ${store.storeNo} (${store.managerName}) • ${notes}`
        : `Dispatched ${qty} pcs to ${store.storeNo} (${store.storeName})`,
    });

    res.status(200).json({
      success: true,
      message: `Dispatched ${qty} pcs of ${productName} to ${store.storeNo}`,
      data: { store, offlineOrder },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/admin/sales-stores/:id
 * Admin: Delete a Sales / Store and its manager login account
 */
export const deleteSalesStore = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid store ID', 400));
    }
    const store = await SalesStoreModel.findByIdAndDelete(id);
    if (!store) {
      return next(new ApiError('Sales / Store not found', 404));
    }
    if (store.managerUserId) {
      await User.findByIdAndDelete(store.managerUserId);
    }
    res.status(200).json({ success: true, message: 'Sales / Store deleted successfully' });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/sales-portal/my-store
 * Sales Manager (or Admin with ?storeId=...): Fetch assigned store inventory + invoices + KPIs
 */
export const getMySalesStoreDashboard = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) {
      return next(new ApiError('Unauthorized', 401));
    }

    let store = null;
    if (user.role === 'admin' && req.query.storeId && mongoose.Types.ObjectId.isValid(String(req.query.storeId))) {
      store = await SalesStoreModel.findById(req.query.storeId).lean();
    } else if (user.assignedStoreId) {
      store = await SalesStoreModel.findById(user.assignedStoreId).lean();
    } else {
      store = await SalesStoreModel.findOne({ managerUserId: user._id }).lean();
    }

    if (!store) {
      return next(new ApiError('No Sales / Store assigned to this account', 404));
    }

    const invoices = await SalesStoreInvoiceModel.find({ storeId: store._id })
      .sort({ createdAt: -1 })
      .lean();

    const totalRevenue = invoices.reduce((s, inv) => s + (inv.totalAmount || 0), 0);
    const totalUnitsSold = (store.inventory || []).reduce((s, it) => s + (it.soldQty || 0), 0);
    const totalAvailableUnits = (store.inventory || []).reduce((s, it) => s + (it.availableQty || 0), 0);
    const totalDispatchedUnits = (store.inventory || []).reduce((s, it) => s + (it.dispatchedQty || 0), 0);

    res.status(200).json({
      success: true,
      data: {
        store,
        invoices,
        stats: {
          totalInvoices: invoices.length,
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          totalUnitsSold,
          totalAvailableUnits,
          totalDispatchedUnits,
          skuCount: (store.inventory || []).length,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/sales-portal/invoices
 * Sales Manager: Generate invoice for their store & automatically reduce particular store stock
 */
export const createSalesStoreInvoice = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = req.user;
    if (!user) {
      return next(new ApiError('Unauthorized', 401));
    }

    const {
      storeId: requestedStoreId,
      invoiceDate,
      customerName,
      customerPhone,
      customerEmail = '',
      customerAddress = '',
      items,
      discountAmount = 0,
      taxRate = 0,
      paymentMethod = 'cash',
      paymentStatus = 'paid',
      notes = '',
    } = req.body;

    if (!customerName || !String(customerName).trim()) {
      return next(new ApiError('Customer name is required', 400));
    }
    if (!customerPhone || !String(customerPhone).trim()) {
      return next(new ApiError('Customer phone is required', 400));
    }
    if (!Array.isArray(items) || items.length === 0) {
      return next(new ApiError('Please select at least one product item', 400));
    }

    let store = null;
    if (user.role === 'admin' && requestedStoreId && mongoose.Types.ObjectId.isValid(String(requestedStoreId))) {
      store = await SalesStoreModel.findById(requestedStoreId);
    } else if (user.assignedStoreId) {
      store = await SalesStoreModel.findById(user.assignedStoreId);
    } else {
      store = await SalesStoreModel.findOne({ managerUserId: user._id });
    }

    if (!store) {
      return next(new ApiError('Assigned Sales / Store not found', 404));
    }

    // Validate stock availability in this particular store before mutating
    const sanitizedItems: any[] = [];
    const requestedTotals = new Map<string, number>();

    for (const raw of items) {
      const qty = Math.max(1, Math.floor(Number(raw.quantity) || 1));
      const key = `${raw.warehouseId}::${raw.batchNo || ''}`;
      const invItem =
        store.inventory.find(
          (it) => it.warehouseId === String(raw.warehouseId) && it.batchNo === String(raw.batchNo || '')
        ) || store.inventory.find((it) => it.warehouseId === String(raw.warehouseId));

      if (!invItem) {
        return next(
          new ApiError(`Product "${raw.productName || raw.warehouseId}" is not in ${store.storeNo} stock`, 400)
        );
      }

      const alreadyRequested = requestedTotals.get(key) || 0;
      if (alreadyRequested + qty > invItem.availableQty) {
        return next(
          new ApiError(
            `Insufficient stock in ${store.storeNo} for "${invItem.productName}" (Batch ${invItem.batchNo}). Available: ${invItem.availableQty} pcs.`,
            400
          )
        );
      }
      requestedTotals.set(key, alreadyRequested + qty);

      const unitPrice = Math.max(0, Number(raw.unitPrice !== undefined ? raw.unitPrice : invItem.unitPrice) || 0);
      const total = Math.round(qty * unitPrice * 100) / 100;

      sanitizedItems.push({
        warehouseId: invItem.warehouseId,
        productName: invItem.productName,
        hsn: invItem.hsn,
        batchNo: invItem.batchNo,
        size: invItem.size || '50ml',
        quantity: qty,
        unitPrice,
        total,
      });
    }

    // Auto-reduce stock in this particular Sales / Store
    for (const line of sanitizedItems) {
      const invItem =
        store.inventory.find(
          (it) => it.warehouseId === line.warehouseId && it.batchNo === line.batchNo
        ) || store.inventory.find((it) => it.warehouseId === line.warehouseId);
      if (invItem) {
        invItem.availableQty = Math.max(0, invItem.availableQty - line.quantity);
        invItem.soldQty += line.quantity;
      }
    }
    await store.save();

    const subtotal = Math.round(sanitizedItems.reduce((s, it) => s + it.total, 0) * 100) / 100;
    const discount = Math.min(subtotal, Math.max(0, Number(discountAmount) || 0));
    const taxable = Math.max(0, subtotal - discount);
    const tax = taxRate > 0 ? Math.round(taxable * (Number(taxRate) / 100) * 100) / 100 : 0;
    const totalAmount = Math.max(0, Math.round((taxable + tax) * 100) / 100);

    const invoiceNumber = await generateStoreInvoiceNumber(store.storeNo);

    const invoice = await SalesStoreInvoiceModel.create({
      invoiceNumber,
      storeId: store._id,
      storeNo: store.storeNo,
      storeName: store.storeName,
      invoiceDate: String(invoiceDate || new Date().toISOString().slice(0, 10)).trim(),
      customerName: String(customerName).trim(),
      customerPhone: String(customerPhone).trim(),
      customerEmail: String(customerEmail).trim(),
      customerAddress: String(customerAddress).trim(),
      items: sanitizedItems,
      subtotal,
      discountAmount: discount,
      taxRate: Number(taxRate) || 0,
      taxAmount: tax,
      totalAmount,
      paymentMethod,
      paymentStatus,
      notes: String(notes).trim(),
      createdBy: user._id,
      createdByName: user.name || store.managerName,
    });

    res.status(201).json({
      success: true,
      message: `Invoice ${invoice.invoiceNumber} generated and ${store.storeNo} stock reduced`,
      data: { invoice, store },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/sales-portal/invoices/:id
 * Sales Manager / Admin: Delete store invoice & restore stock back to that store
 */
export const deleteSalesStoreInvoice = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError('Invalid invoice ID', 400));
    }

    const invoice = await SalesStoreInvoiceModel.findById(id);
    if (!invoice) {
      return next(new ApiError('Invoice not found', 404));
    }

    // Ensure sales_manager can only delete invoices belonging to their own store
    if (req.user?.role === 'sales_manager') {
      let managerStoreId = req.user.assignedStoreId ? String(req.user.assignedStoreId) : '';
      if (!managerStoreId) {
        const ownStore = await SalesStoreModel.findOne({ managerUserId: req.user._id }).select('_id').lean();
        managerStoreId = ownStore ? String(ownStore._id) : '';
      }
      if (!managerStoreId || String(invoice.storeId) !== managerStoreId) {
        return next(new ApiError('Not authorized to delete another store invoice', 403));
      }
    }

    const store = await SalesStoreModel.findById(invoice.storeId);
    if (store) {
      for (const line of invoice.items || []) {
        const invItem =
          store.inventory.find(
            (it) => it.warehouseId === line.warehouseId && it.batchNo === line.batchNo
          ) || store.inventory.find((it) => it.warehouseId === line.warehouseId);
        if (invItem) {
          invItem.availableQty += line.quantity;
          invItem.soldQty = Math.max(0, invItem.soldQty - line.quantity);
        }
      }
      await store.save();
    }

    await invoice.deleteOne();

    res.status(200).json({
      success: true,
      message: 'Invoice deleted and store stock restored',
    });
  } catch (error) {
    next(error);
  }
};
