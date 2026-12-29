import { api } from './api';

export interface SalesStoreInventoryItem {
  warehouseId: string;
  onlineProductId?: string;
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

export interface SalesStore {
  _id: string;
  unitType?: 'Store' | 'Sales Person';
  storeNo: string;
  storeName: string;
  location: string;
  managerName: string;
  managerEmail: string;
  managerPhone: string;
  managerUserId: string;
  isActive: boolean;
  inventory: SalesStoreInventoryItem[];
  stats?: {
    invoiceCount: number;
    totalRevenue: number;
    totalDispatched: number;
    totalSold: number;
    totalAvailable: number;
    skuCount: number;
  };
  createdAt: string;
  updatedAt: string;
}

export interface SalesStoreInvoiceItem {
  warehouseId: string;
  productName: string;
  hsn: string;
  batchNo: string;
  size: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface SalesStoreInvoice {
  _id: string;
  invoiceNumber: string;
  storeId: string;
  storeNo: string;
  storeName: string;
  invoiceDate: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerAddress: string;
  items: SalesStoreInvoiceItem[];
  subtotal: number;
  discountAmount: number;
  taxRate: number;
  taxAmount: number;
  totalAmount: number;
  paymentMethod: 'cash' | 'upi' | 'card' | 'netbanking';
  paymentStatus: 'paid' | 'pending';
  notes: string;
  createdBy: string;
  createdByName: string;
  createdAt: string;
}

export const salesStoreService = {
  // Admin endpoints
  getAllStores: async (): Promise<SalesStore[]> => {
    const res = await api.get('/admin/sales-stores');
    return res.data.data || [];
  },

  createStore: async (payload: {
    unitType?: 'Store' | 'Sales Person';
    storeNo: string;
    storeName: string;
    location?: string;
    managerName: string;
    managerEmail: string;
    password: string;
    managerPhone?: string;
  }): Promise<SalesStore> => {
    const res = await api.post('/admin/sales-stores', payload);
    return res.data.data;
  },

  dispatchToStore: async (
    storeId: string,
    payload: {
      warehouseId: string;
      onlineProductId?: string;
      productName: string;
      category: string;
      size?: string;
      hsn: string;
      batchNo: string;
      quantity: number;
      unitPrice: number;
      date?: string;
      notes?: string;
      warehouseName?: string;
    }
  ): Promise<{ store: SalesStore; offlineOrder: any }> => {
    const res = await api.post(`/admin/sales-stores/${storeId}/dispatch`, payload);
    return res.data.data;
  },

  deleteStore: async (storeId: string): Promise<void> => {
    await api.delete(`/admin/sales-stores/${storeId}`);
  },

  // Sales Manager Portal endpoints
  getMyStoreDashboard: async (
    storeId?: string
  ): Promise<{
    store: SalesStore;
    invoices: SalesStoreInvoice[];
    stats: {
      totalInvoices: number;
      totalRevenue: number;
      totalUnitsSold: number;
      totalAvailableUnits: number;
      totalDispatchedUnits: number;
      skuCount: number;
    };
  }> => {
    const res = await api.get('/sales-portal/my-store', {
      params: storeId ? { storeId } : undefined,
    });
    return res.data.data;
  },

  createStoreInvoice: async (payload: {
    storeId?: string;
    invoiceDate: string;
    customerName: string;
    customerPhone: string;
    customerEmail?: string;
    customerAddress?: string;
    items: Array<{
      warehouseId: string;
      productName: string;
      batchNo: string;
      quantity: number;
      unitPrice: number;
    }>;
    discountAmount?: number;
    taxRate?: number;
    paymentMethod: 'cash' | 'upi' | 'card' | 'netbanking';
    paymentStatus: 'paid' | 'pending';
    notes?: string;
  }): Promise<{ invoice: SalesStoreInvoice; store: SalesStore }> => {
    const res = await api.post('/sales-portal/invoices', payload);
    return res.data.data;
  },

  deleteStoreInvoice: async (invoiceId: string): Promise<void> => {
    await api.delete(`/sales-portal/invoices/${invoiceId}`);
  },
};
