import { Product, StoreVisitInvoice } from '../types';
import { stockService, StockOverviewResponse } from '../services/stockService';

export interface StockMeta {
  hsn: string;
  stockDate: string; // YYYY-MM-DD
  expiryDate?: string;
  batchNo: string;
  reorderLevel: number;
  supplier: string;
  notes: string;
}

export interface StockLedgerEntry {
  id: string;
  productId: string;
  productName: string;
  hsn: string;
  date: string; // YYYY-MM-DD
  timestamp: string;
  type: 'IN' | 'OUT' | 'SET';
  quantity: number;
  previousStock: number;
  newStock: number;
  batchNo: string;
  note: string;
}

export type OfflineChannelType =
  | 'FACTORY_TO_WAREHOUSE'
  | 'WAREHOUSE_TO_ONLINE'
  | 'ONLINE_TO_WAREHOUSE'
  | 'STORE_DISPATCH'
  | 'CONSUMER'
  | 'SUPPLIER'
  | 'PARLOUR';

export type StockOrderMode = 'UNIT' | 'BULK';
export type PaymentStatus = 'PAID' | 'PENDING' | 'PARTIAL';
export type InvoiceStockSource = 'OFFLINE' | 'ONLINE' | 'BOTH';

export interface WarehouseProduct {
  id: string;
  onlineProductId?: string;
  name: string;
  category: string;
  size?: string;
  hsn: string;
  batchNo: string;
  unitPrice: number;
  warehouseName: string;
  expiryDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface MergedWarehouseItem {
  warehouseId: string;
  onlineProductId?: string;
  onlineProduct?: Product;
  name: string;
  category: string;
  size: string;
  hsn: string;
  batchNo: string;
  unitPrice: number;
  warehouseName: string;
  expiryDate?: string;
  offlineStock: number;
  onlineStock: number;
  isListedOnline: boolean;
}

export interface OfflineStockOrder {
  id: string;
  orderRef: string;
  direction: 'IN' | 'OUT';
  channel: OfflineChannelType;
  orderMode: StockOrderMode;
  packCount?: number;
  unitsPerPack?: number;
  quantity: number;
  partyName: string;
  warehouseName?: string;
  partyPhone: string;
  partyGstin?: string;
  partyAddress?: string;
  productId: string; // matches WarehouseProduct.id or Product._id
  productName: string;
  category: string;
  hsn: string;
  date: string; // YYYY-MM-DD
  expiryDate?: string;
  batchNo: string;
  unitPrice: number;
  totalAmount: number;
  discountAmount?: number;
  taxRate?: number;
  taxAmount?: number;
  paymentMode: 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Internal Transfer';
  paymentStatus: PaymentStatus;
  notes: string;
  invoiceNumber?: string;
  invoiceId?: string;
  createdAt: string;
}

export const META_STORAGE_KEY = 'hydra_stock_meta_v1';
export const LEDGER_STORAGE_KEY = 'hydra_stock_ledger_v1';
export const OFFLINE_ORDERS_KEY = 'hydra_offline_orders_v2';
export const WAREHOUSE_PRODUCTS_KEY = 'hydra_warehouse_products_v1';
export const STOCK_SYNC_EVENT = 'hydra-stock-updated';

export const getTodayISO = (): string => new Date().toISOString().slice(0, 10);

export const getDefaultHsnForCategory = (category = ''): string => {
  const c = category.toLowerCase();
  if (c.includes('cream') || c.includes('moistur')) return '33049910';
  if (c.includes('lip')) return '33041000';
  if (c.includes('cleans') || c.includes('wash') || c.includes('soap')) return '34011190';
  if (c.includes('sun') || c.includes('spf') || c.includes('lotion')) return '33049940';
  if (c.includes('hair') || c.includes('oil')) return '33059090';
  return '33049990';
};

export const loadStockJson = <T,>(key: string, fallback: T): T => {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
};

export const saveStockJson = (key: string, value: unknown): void => {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private-mode errors
  }
};

export const emitStockSyncEvent = (): void => {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new Event(STOCK_SYNC_EVENT));
  }
};

/**
 * Fetches authoritative Stock Management data from MongoDB and hydrates local cache.
 */
export const hydrateStockFromDatabase = async (): Promise<StockOverviewResponse | null> => {
  try {
    const overview = await stockService.getOverview();
    saveStockJson(WAREHOUSE_PRODUCTS_KEY, overview.warehouseProducts || []);
    saveStockJson(OFFLINE_ORDERS_KEY, overview.offlineOrders || []);
    saveStockJson(META_STORAGE_KEY, overview.metaMap || {});
    saveStockJson(LEDGER_STORAGE_KEY, overview.ledger || []);
    return overview;
  } catch (err) {
    console.warn('Could not hydrate stock overview from database, using local cache:', err);
    return null;
  }
};

export const getWarehouseProducts = (): WarehouseProduct[] => {
  return loadStockJson<WarehouseProduct[]>(WAREHOUSE_PRODUCTS_KEY, []);
};

export const saveWarehouseProducts = (items: WarehouseProduct[]): void => {
  saveStockJson(WAREHOUSE_PRODUCTS_KEY, items);
};

export const upsertWarehouseProduct = (
  input: Partial<WarehouseProduct> & { name: string }
): WarehouseProduct => {
  const list = getWarehouseProducts();
  const normalizedName = input.name.trim().toLowerCase();
  const now = new Date().toISOString();

  const existingIdx = list.findIndex(
    (w) =>
      (input.id && w.id === input.id) ||
      (input.onlineProductId && w.onlineProductId === input.onlineProductId) ||
      w.name.trim().toLowerCase() === normalizedName
  );

  if (existingIdx !== -1) {
    const prev = list[existingIdx];
    const updated: WarehouseProduct = {
      ...prev,
      ...input,
      id: prev.id,
      name: input.name.trim() || prev.name,
      category: input.category?.trim() || prev.category || 'Face Care',
      size: input.size?.trim() || prev.size || '50ml',
      hsn: input.hsn?.trim() || prev.hsn || getDefaultHsnForCategory(input.category || prev.category),
      batchNo: input.batchNo?.trim() || prev.batchNo || `HYD-WH${Date.now().toString().slice(-4)}`,
      unitPrice: input.unitPrice !== undefined ? Number(input.unitPrice) : prev.unitPrice,
      warehouseName: input.warehouseName?.trim() || prev.warehouseName || 'Main Central Warehouse',
      updatedAt: now,
    };
    const nextList = list.map((item, i) => (i === existingIdx ? updated : item));
    saveWarehouseProducts(nextList);
    emitStockSyncEvent();
    return updated;
  }

  const created: WarehouseProduct = {
    id: input.id || `wh-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    onlineProductId: input.onlineProductId,
    name: input.name.trim(),
    category: input.category?.trim() || 'Face Care',
    size: input.size?.trim() || '50ml',
    hsn: input.hsn?.trim() || getDefaultHsnForCategory(input.category || ''),
    batchNo: input.batchNo?.trim() || `HYD-WH${Date.now().toString().slice(-4)}`,
    unitPrice: Math.max(0, Number(input.unitPrice) || 0),
    warehouseName: input.warehouseName?.trim() || 'Main Central Warehouse',
    expiryDate: input.expiryDate || '',
    createdAt: now,
    updatedAt: now,
  };

  saveWarehouseProducts([created, ...list]);
  emitStockSyncEvent();
  return created;
};

/**
 * Computes net offline warehouse stock keyed by productId AND linked onlineProductId.
 */
export const getOfflineStockByProductMap = (): Record<string, number> => {
  const orders = loadStockJson<OfflineStockOrder[]>(OFFLINE_ORDERS_KEY, []);
  const warehouseList = getWarehouseProducts();

  // Map both warehouseId and onlineProductId to canonical warehouseId
  const aliasToCanonical = new Map<string, string>();
  const canonicalToOnline = new Map<string, string>();

  for (const w of warehouseList) {
    aliasToCanonical.set(w.id, w.id);
    if (w.onlineProductId) {
      aliasToCanonical.set(w.onlineProductId, w.id);
      canonicalToOnline.set(w.id, w.onlineProductId);
    }
  }

  const canonicalTotals: Record<string, number> = {};
  for (const o of orders) {
    if (!o.productId) continue;
    const canon = aliasToCanonical.get(o.productId) || o.productId;
    const prev = canonicalTotals[canon] || 0;
    canonicalTotals[canon] =
      o.direction === 'IN' ? prev + (o.quantity || 0) : prev - (o.quantity || 0);
  }

  // Expose totals under both warehouseId and onlineProductId for easy lookup
  const result: Record<string, number> = { ...canonicalTotals };
  for (const [canon, onlineId] of canonicalToOnline.entries()) {
    result[onlineId] = canonicalTotals[canon] || 0;
  }
  return result;
};

/**
 * Merges Warehouse Master Products with Online Store Catalog Products into a single unified view.
 */
export const getMergedWarehouseCatalog = (onlineProducts: Product[]): MergedWarehouseItem[] => {
  const warehouseList = getWarehouseProducts();
  const offlineMap = getOfflineStockByProductMap();
  const metaMap = loadStockJson<Record<string, StockMeta>>(META_STORAGE_KEY, {});
  const orders = loadStockJson<OfflineStockOrder[]>(OFFLINE_ORDERS_KEY, []);

  const usedOnlineIds = new Set<string>();
  const merged: MergedWarehouseItem[] = [];

  // 1. Add all registered Warehouse Products (linked to online product if listed)
  for (const w of warehouseList) {
    const matchedOnline =
      (w.onlineProductId && onlineProducts.find((p) => p._id === w.onlineProductId)) ||
      onlineProducts.find((p) => p._id === w.id) ||
      onlineProducts.find((p) => p.name.trim().toLowerCase() === w.name.trim().toLowerCase());

    if (matchedOnline) {
      usedOnlineIds.add(matchedOnline._id);
    }

    const offlineStock =
      offlineMap[w.id] ?? (matchedOnline ? offlineMap[matchedOnline._id] ?? 0 : 0);

    merged.push({
      warehouseId: w.id,
      onlineProductId: matchedOnline?._id || w.onlineProductId,
      onlineProduct: matchedOnline,
      name: w.name,
      category: w.category || matchedOnline?.category || 'Face Care',
      size: w.size || matchedOnline?.size || '50ml',
      hsn: w.hsn || (matchedOnline ? metaMap[matchedOnline._id]?.hsn : '') || getDefaultHsnForCategory(w.category),
      batchNo: w.batchNo || (matchedOnline ? metaMap[matchedOnline._id]?.batchNo : '') || `HYD-${w.id.slice(-5).toUpperCase()}`,
      unitPrice: w.unitPrice || matchedOnline?.price || 0,
      warehouseName: w.warehouseName || 'Main Central Warehouse',
      expiryDate: w.expiryDate || '',
      offlineStock,
      onlineStock: matchedOnline ? matchedOnline.stock || 0 : 0,
      isListedOnline: Boolean(matchedOnline),
    });
  }

  // 2. Include any existing Online Products not yet explicitly in warehouseList
  for (const p of onlineProducts) {
    if (usedOnlineIds.has(p._id)) continue;
    const meta = metaMap[p._id];
    const offlineStock = offlineMap[p._id] || 0;
    merged.push({
      warehouseId: p._id,
      onlineProductId: p._id,
      onlineProduct: p,
      name: p.name,
      category: p.category || 'Face Care',
      size: p.size || '50ml',
      hsn: meta?.hsn || getDefaultHsnForCategory(p.category),
      batchNo: meta?.batchNo || `HYD-${p._id.slice(-5).toUpperCase()}`,
      unitPrice: p.price || 0,
      warehouseName: 'Main Central Warehouse',
      expiryDate: meta?.expiryDate || '',
      offlineStock,
      onlineStock: p.stock || 0,
      isListedOnline: true,
    });
  }

  // 3. Include any legacy offline-order-only productIds not yet in merged
  const seenIds = new Set(merged.flatMap((m) => [m.warehouseId, m.onlineProductId].filter(Boolean) as string[]));
  for (const o of orders) {
    if (!o.productId || seenIds.has(o.productId)) continue;
    seenIds.add(o.productId);
    merged.push({
      warehouseId: o.productId,
      name: o.productName,
      category: o.category || 'Face Care',
      size: '50ml',
      hsn: o.hsn || '33049990',
      batchNo: o.batchNo || 'HYD-WH',
      unitPrice: o.unitPrice || 0,
      warehouseName: o.warehouseName || 'Main Central Warehouse',
      expiryDate: o.expiryDate || '',
      offlineStock: offlineMap[o.productId] || 0,
      onlineStock: 0,
      isListedOnline: false,
    });
  }

  return merged;
};

/**
 * Links a Warehouse Product to a newly created Online Product and allocates initial online stock from Warehouse.
 */
export const linkWarehouseProductToOnline = (
  warehouseId: string,
  onlineProduct: Product,
  allocateQty: number
): void => {
  const list = getWarehouseProducts();
  const idx = list.findIndex(
    (w) => w.id === warehouseId || w.name.trim().toLowerCase() === onlineProduct.name.trim().toLowerCase()
  );

  let targetWarehouse: WarehouseProduct;
  if (idx !== -1) {
    targetWarehouse = {
      ...list[idx],
      onlineProductId: onlineProduct._id,
      updatedAt: new Date().toISOString(),
    };
    const next = list.map((w, i) => (i === idx ? targetWarehouse : w));
    saveWarehouseProducts(next);
  } else {
    targetWarehouse = upsertWarehouseProduct({
      id: warehouseId || onlineProduct._id,
      onlineProductId: onlineProduct._id,
      name: onlineProduct.name,
      category: onlineProduct.category,
      size: onlineProduct.size,
      unitPrice: onlineProduct.price,
    });
  }

  // Migrate any existing offline orders referencing old warehouseId so they stay linked cleanly
  const qty = Math.max(0, Math.floor(Number(allocateQty) || 0));
  if (qty > 0) {
    const existingOffline = loadStockJson<OfflineStockOrder[]>(OFFLINE_ORDERS_KEY, []);
    const existingLedger = loadStockJson<StockLedgerEntry[]>(LEDGER_STORAGE_KEY, []);
    const today = getTodayISO();
    const now = new Date().toISOString();

    const transferOrder: OfflineStockOrder = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      orderRef: `WH-ONL-${Date.now().toString().slice(-6)}`,
      direction: 'OUT',
      channel: 'WAREHOUSE_TO_ONLINE',
      orderMode: 'UNIT',
      quantity: qty,
      partyName: 'Online Storefront Listing',
      warehouseName: targetWarehouse.warehouseName || 'Main Central Warehouse',
      partyPhone: '',
      productId: targetWarehouse.id,
      productName: onlineProduct.name,
      category: onlineProduct.category || targetWarehouse.category,
      hsn: targetWarehouse.hsn || getDefaultHsnForCategory(onlineProduct.category),
      date: today,
      batchNo: targetWarehouse.batchNo,
      unitPrice: onlineProduct.price || targetWarehouse.unitPrice,
      totalAmount: qty * (onlineProduct.price || targetWarehouse.unitPrice),
      paymentMode: 'Internal Transfer',
      paymentStatus: 'PAID',
      notes: `Allocated ${qty} pcs from Warehouse to Online Product Listing`,
      createdAt: now,
    };

    const ledgerEntry: StockLedgerEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      productId: onlineProduct._id,
      productName: onlineProduct.name,
      hsn: targetWarehouse.hsn || getDefaultHsnForCategory(onlineProduct.category),
      date: today,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      type: 'IN',
      quantity: qty,
      previousStock: 0,
      newStock: qty,
      batchNo: targetWarehouse.batchNo,
      note: 'Initial Online Listing Allocation from Warehouse',
    };

    saveStockJson(OFFLINE_ORDERS_KEY, [transferOrder, ...existingOffline].slice(0, 600));
    saveStockJson(LEDGER_STORAGE_KEY, [ledgerEntry, ...existingLedger].slice(0, 300));
  }

  // Persist link + initial allocation to MongoDB
  stockService
    .linkWarehouseOnline({
      warehouseId: targetWarehouse.id,
      onlineProductId: onlineProduct._id,
      allocateQty: qty,
    })
    .then(() => hydrateStockFromDatabase())
    .then(() => emitStockSyncEvent())
    .catch((err) => console.warn('Failed to persist warehouse-online link to DB:', err));

  emitStockSyncEvent();
};

const mapPosPaymentMode = (
  method: string
): 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Internal Transfer' => {
  switch (method) {
    case 'upi':
      return 'UPI';
    case 'card':
      return 'Card';
    case 'netbanking':
      return 'Bank Transfer';
    default:
      return 'Cash';
  }
};

/**
 * Automatically syncs a newly generated Store Visit Invoice to:
 * - Offline Warehouse Orders (`hydra_offline_orders_v2`) when stockSource is 'OFFLINE' or 'BOTH'
 * - Online Stock Ledger (`hydra_stock_ledger_v1`) when stockSource is 'ONLINE' or 'BOTH'
 */
export const syncStoreInvoiceToStock = (
  invoice: StoreVisitInvoice,
  catalogProducts: Product[],
  channel: 'CONSUMER' | 'SUPPLIER' | 'PARLOUR' = 'CONSUMER',
  stockSource: InvoiceStockSource = 'OFFLINE'
): { syncedItems: number; totalUnitsReduced: number } => {
  const metaMap = loadStockJson<Record<string, StockMeta>>(META_STORAGE_KEY, {});
  const existingLedger = loadStockJson<StockLedgerEntry[]>(LEDGER_STORAGE_KEY, []);
  const existingOffline = loadStockJson<OfflineStockOrder[]>(OFFLINE_ORDERS_KEY, []);
  const warehouseList = getWarehouseProducts();

  const today = getTodayISO();
  const timestamp = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const createdAt = invoice.createdAt || new Date().toISOString();

  const newOfflineEntries: OfflineStockOrder[] = [];
  const newLedgerEntries: StockLedgerEntry[] = [];
  let totalUnitsReduced = 0;

  const runningStock = new Map<string, number>();

  for (const item of invoice.items || []) {
    const rawProd = item.product as unknown;
    const linkedId =
      typeof rawProd === 'string'
        ? rawProd
        : rawProd && typeof rawProd === 'object' && '_id' in (rawProd as Record<string, unknown>)
          ? String((rawProd as Record<string, unknown>)._id)
          : '';

    const matchedOnline =
      catalogProducts.find((p) => p._id === linkedId) ||
      catalogProducts.find((p) => p.name.trim().toLowerCase() === item.name.trim().toLowerCase());

    const matchedWarehouse =
      warehouseList.find((w) => w.id === linkedId || (matchedOnline && w.onlineProductId === matchedOnline._id)) ||
      warehouseList.find((w) => w.name.trim().toLowerCase() === item.name.trim().toLowerCase());

    const qty = Math.max(1, Number(item.quantity) || 1);
    const productId =
      matchedWarehouse?.id ||
      matchedOnline?._id ||
      linkedId ||
      `pos-${item.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
    const meta = matchedOnline ? metaMap[matchedOnline._id] : undefined;
    const hsn =
      matchedWarehouse?.hsn ||
      meta?.hsn ||
      getDefaultHsnForCategory(matchedOnline?.category || matchedWarehouse?.category || '');
    const batchNo =
      matchedWarehouse?.batchNo ||
      meta?.batchNo ||
      (matchedOnline ? `HYD-${matchedOnline._id.slice(-5).toUpperCase()}` : 'HYD-POS');

    if (stockSource === 'OFFLINE' || stockSource === 'BOTH') {
      newOfflineEntries.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        orderRef: invoice.invoiceNumber,
        direction: 'OUT',
        channel,
        orderMode: 'UNIT',
        quantity: qty,
        partyName: invoice.customerName,
        warehouseName: invoice.storeLocation || matchedWarehouse?.warehouseName || 'Main Central Warehouse',
        partyPhone: invoice.customerPhone,
        partyAddress: invoice.customerAddress || '',
        productId,
        productName: matchedWarehouse?.name || matchedOnline?.name || item.name,
        category: matchedWarehouse?.category || matchedOnline?.category || 'Skincare',
        hsn,
        date: today,
        batchNo,
        unitPrice: Number(item.unitPrice) || 0,
        totalAmount: Number(item.total) || qty * (Number(item.unitPrice) || 0),
        discountAmount: invoice.discountAmount || 0,
        taxRate: invoice.taxRate || 0,
        taxAmount: invoice.taxAmount || 0,
        paymentMode: mapPosPaymentMode(invoice.paymentMethod),
        paymentStatus: invoice.paymentStatus === 'paid' ? 'PAID' : 'PENDING',
        notes: `Invoice ${invoice.invoiceNumber}${invoice.notes ? ` • ${invoice.notes}` : ''}`,
        invoiceNumber: invoice.invoiceNumber,
        invoiceId: invoice._id,
        createdAt,
      });
    }

    if ((stockSource === 'ONLINE' || stockSource === 'BOTH') && matchedOnline) {
      const prevStock = runningStock.has(matchedOnline._id)
        ? runningStock.get(matchedOnline._id)!
        : matchedOnline.stock || 0;
      const nextStock = Math.max(0, prevStock - qty);
      runningStock.set(matchedOnline._id, nextStock);

      newLedgerEntries.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        productId: matchedOnline._id,
        productName: matchedOnline.name,
        hsn,
        date: today,
        timestamp,
        type: 'OUT',
        quantity: qty,
        previousStock: prevStock,
        newStock: nextStock,
        batchNo,
        note: `Store Visit Invoice ${invoice.invoiceNumber} — ${invoice.customerName}`,
      });
    }

    totalUnitsReduced += qty;
  }

  if (newOfflineEntries.length > 0) {
    saveStockJson(OFFLINE_ORDERS_KEY, [...newOfflineEntries, ...existingOffline].slice(0, 600));
    stockService
      .createOfflineOrdersBatch(newOfflineEntries)
      .then(() => hydrateStockFromDatabase())
      .then(() => emitStockSyncEvent())
      .catch((err) => console.warn('Failed to persist invoice offline orders to DB:', err));
  }
  if (newLedgerEntries.length > 0) {
    saveStockJson(LEDGER_STORAGE_KEY, [...newLedgerEntries, ...existingLedger].slice(0, 300));
    stockService
      .createStockLedgerBatch(newLedgerEntries)
      .catch((err) => console.warn('Failed to persist invoice stock ledger to DB:', err));
  }

  emitStockSyncEvent();

  return { syncedItems: Math.max(newOfflineEntries.length, newLedgerEntries.length), totalUnitsReduced };
};

/**
 * Reverts offline stock orders linked to a deleted Store Visit Invoice (local + MongoDB).
 */
export const revertStoreInvoiceFromStock = (invoiceNumber: string): void => {
  if (!invoiceNumber) return;
  const existingOffline = loadStockJson<OfflineStockOrder[]>(OFFLINE_ORDERS_KEY, []);
  const filtered = existingOffline.filter(
    (o) => o.orderRef !== invoiceNumber && o.invoiceNumber !== invoiceNumber
  );
  if (filtered.length !== existingOffline.length) {
    saveStockJson(OFFLINE_ORDERS_KEY, filtered);
    emitStockSyncEvent();
  }
  stockService
    .deleteOfflineOrdersByInvoice(invoiceNumber)
    .then(() => hydrateStockFromDatabase())
    .then(() => emitStockSyncEvent())
    .catch((err) => console.warn('Failed to remove invoice offline orders from DB:', err));
};
