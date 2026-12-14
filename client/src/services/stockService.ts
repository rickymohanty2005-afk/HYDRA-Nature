import { api } from './api';
import type {
  OfflineStockOrder,
  PaymentStatus,
  StockLedgerEntry,
  StockMeta,
  WarehouseProduct,
} from '../utils/stockSync';

export interface StockOverviewResponse {
  warehouseProducts: WarehouseProduct[];
  offlineOrders: OfflineStockOrder[];
  metaMap: Record<string, StockMeta>;
  ledger: StockLedgerEntry[];
}

export const stockService = {
  getOverview: async (): Promise<StockOverviewResponse> => {
    const res = await api.get('/admin/stock/overview');
    return res.data.data;
  },

  upsertWarehouseProduct: async (
    payload: Partial<WarehouseProduct> & { name: string }
  ): Promise<WarehouseProduct> => {
    const res = await api.post('/admin/stock/warehouse-products', payload);
    return res.data.data;
  },

  createOfflineOrder: async (
    order: Omit<OfflineStockOrder, 'id' | 'createdAt'> & { id?: string; createdAt?: string }
  ): Promise<OfflineStockOrder> => {
    const res = await api.post('/admin/stock/offline-orders', order);
    return res.data.data;
  },

  createOfflineOrdersBatch: async (
    orders: Array<Omit<OfflineStockOrder, 'id' | 'createdAt'> & { id?: string; createdAt?: string }>
  ): Promise<OfflineStockOrder[]> => {
    const res = await api.post('/admin/stock/offline-orders', { orders });
    return res.data.data;
  },

  updateOfflineOrderPayment: async (
    id: string,
    paymentStatus: PaymentStatus
  ): Promise<OfflineStockOrder> => {
    const res = await api.patch(`/admin/stock/offline-orders/${id}/payment`, { paymentStatus });
    return res.data.data;
  },

  deleteOfflineOrder: async (id: string): Promise<void> => {
    await api.delete(`/admin/stock/offline-orders/${id}`);
  },

  deleteOfflineOrdersByInvoice: async (invoiceNumber: string): Promise<void> => {
    await api.delete(`/admin/stock/offline-orders/by-invoice/${encodeURIComponent(invoiceNumber)}`);
  },

  upsertStockMeta: async (productId: string, meta: StockMeta): Promise<StockMeta> => {
    const res = await api.put(`/admin/stock/meta/${encodeURIComponent(productId)}`, meta);
    return res.data.data;
  },

  createStockLedger: async (
    entry: Omit<StockLedgerEntry, 'id'> & { id?: string }
  ): Promise<StockLedgerEntry> => {
    const res = await api.post('/admin/stock/ledger', entry);
    return res.data.data;
  },

  createStockLedgerBatch: async (
    entries: Array<Omit<StockLedgerEntry, 'id'> & { id?: string }>
  ): Promise<StockLedgerEntry[]> => {
    const res = await api.post('/admin/stock/ledger', { entries });
    return res.data.data;
  },

  transferStock: async (payload: {
    warehouseId: string;
    onlineProductId: string;
    direction: 'WH_TO_ONLINE' | 'ONLINE_TO_WH';
    quantity: number;
    note?: string;
    warehouseName?: string;
    hsn?: string;
    batchNo?: string;
    unitPrice?: number;
  }): Promise<{
    onlineStock: number;
    offlineOrder: OfflineStockOrder;
    ledgerEntry: StockLedgerEntry;
  }> => {
    const res = await api.post('/admin/stock/transfer', payload);
    return res.data.data;
  },

  linkWarehouseOnline: async (payload: {
    warehouseId: string;
    onlineProductId: string;
    allocateQty: number;
  }): Promise<{
    warehouseProduct: WarehouseProduct;
    offlineOrder: OfflineStockOrder | null;
    ledgerEntry: StockLedgerEntry | null;
  }> => {
    const res = await api.post('/admin/stock/link-online', payload);
    return res.data.data;
  },
};
