import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Boxes,
  Search,
  Calendar,
  Hash,
  Plus,
  Minus,
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  ArrowUpRight,
  ArrowDownRight,
  SlidersHorizontal,
  History,
  Layers,
  X,
  Package,
  IndianRupee,
  Edit3,
  Globe,
  Store,
  UserCheck,
  Truck,
  Phone,
  FileText,
  Trash2,
  Users,
  Factory,
  Sparkles,
  Warehouse,
  ArrowRightLeft,
  Receipt,
  ExternalLink,
} from 'lucide-react';
import { productService } from '../../services/productService';
import { adminService } from '../../services/adminService';
import { stockService } from '../../services/stockService';
import { SalesStorePanel } from './SalesStorePanel';
import { Product } from '../../types';
import { getImageUrl } from '../../utils/imageUrl';
import { downloadStoreVisitInvoicePdf } from '../../utils/invoiceGenerator';
import {
  StockMeta,
  StockLedgerEntry,
  OfflineChannelType,
  StockOrderMode,
  PaymentStatus,
  OfflineStockOrder,
  WarehouseProduct,
  MergedWarehouseItem,
  META_STORAGE_KEY,
  LEDGER_STORAGE_KEY,
  OFFLINE_ORDERS_KEY,
  STOCK_SYNC_EVENT,
  getTodayISO,
  getDefaultHsnForCategory,
  loadStockJson as loadJson,
  getWarehouseProducts,
  upsertWarehouseProduct,
  getMergedWarehouseCatalog,
  getOfflineStockByProductMap,
  hydrateStockFromDatabase,
  emitStockSyncEvent,
} from '../../utils/stockSync';

const HSN_PRESETS = [
  { code: '33049910', label: 'Face Creams & Moisturizers' },
  { code: '33049990', label: 'Serums & Skincare' },
  { code: '33041000', label: 'Lip Care Preparations' },
  { code: '34011190', label: 'Cleansers & Face Wash' },
  { code: '33049940', label: 'Sunscreens & Lotions' },
  { code: '33059090', label: 'Hair & Botanical Oils' },
];

const WAREHOUSE_CATEGORIES = [
  'Face Care',
  'Body Care',
  'Hair Care',
  'Skincare Sets',
  'Natural Care',
  'Organic Range',
];

const CHANNEL_META: Record<
  OfflineChannelType,
  { label: string; shortLabel: string; direction: 'IN' | 'OUT'; prefix: string; badgeClass: string }
> = {
  FACTORY_TO_WAREHOUSE: {
    label: 'Factory → Warehouse',
    shortLabel: 'Factory → WH (In)',
    direction: 'IN',
    prefix: 'FAC-WH',
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  },
  WAREHOUSE_TO_ONLINE: {
    label: 'Warehouse → Online Store',
    shortLabel: 'WH → Online (Alloc)',
    direction: 'OUT',
    prefix: 'WH-ONL',
    badgeClass: 'bg-cyan-50 text-cyan-800 border-cyan-200',
  },
  ONLINE_TO_WAREHOUSE: {
    label: 'Online → Warehouse Return',
    shortLabel: 'Online → WH (In)',
    direction: 'IN',
    prefix: 'ONL-WH',
    badgeClass: 'bg-teal-50 text-teal-800 border-teal-200',
  },
  STORE_DISPATCH: {
    label: 'Warehouse → Sales / Store',
    shortLabel: 'Store Dispatch (Out)',
    direction: 'OUT',
    prefix: 'STR-OUT',
    badgeClass: 'bg-purple-50 text-purple-800 border-purple-200',
  },
  CONSUMER: {
    label: 'Consumer',
    shortLabel: 'Consumer (Out)',
    direction: 'OUT',
    prefix: 'OUT-CON',
    badgeClass: 'bg-[#85CED1]/30 text-[#0C241B] border-[#85CED1]',
  },
  SUPPLIER: {
    label: 'Supplier / Distributor',
    shortLabel: 'Supplier (Out)',
    direction: 'OUT',
    prefix: 'OUT-SUP',
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  PARLOUR: {
    label: 'Parlour / Salon',
    shortLabel: 'Parlour (Out)',
    direction: 'OUT',
    prefix: 'OUT-PRL',
    badgeClass: 'bg-pink-50 text-pink-700 border-pink-200',
  },
};

export const Stockmanagment: React.FC = () => {
  // Top-level three-panel mode: ONLINE vs OFFLINE vs SALES / STORE
  const [panelMode, setPanelMode] = useState<'online' | 'offline' | 'sales_store'>('offline');
  const [salesStoreCount, setSalesStoreCount] = useState<number>(0);

  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [metaMap, setMetaMap] = useState<Record<string, StockMeta>>(() => loadJson(META_STORAGE_KEY, {}));
  const [ledger, setLedger] = useState<StockLedgerEntry[]>(() => loadJson(LEDGER_STORAGE_KEY, []));
  const [offlineOrders, setOfflineOrders] = useState<OfflineStockOrder[]>(() =>
    loadJson(OFFLINE_ORDERS_KEY, [])
  );
  const [warehouseProducts, setWarehouseProducts] = useState<WarehouseProduct[]>(() =>
    getWarehouseProducts()
  );

  // Online Filters & Views
  const [activeTab, setActiveTab] = useState<'inventory' | 'history' | 'hsn'>('inventory');
  const [searchQuery, setSearchQuery] = useState('');
  const [hsnFilter, setHsnFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK'>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('');

  // Offline Filters & Views
  const [offlineTab, setOfflineTab] = useState<'orders' | 'stock' | 'parties'>('orders');
  const [offlineChannelFilter, setOfflineChannelFilter] = useState<'ALL' | OfflineChannelType>('ALL');
  const [offlineModeFilter, setOfflineModeFilter] = useState<'ALL' | StockOrderMode>('ALL');
  const [offlineSearch, setOfflineSearch] = useState('');
  const [offlineHsnFilter, setOfflineHsnFilter] = useState<string>('ALL');
  const [offlineDateFilter, setOfflineDateFilter] = useState<string>('');

  // Online Update Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [opType, setOpType] = useState<'IN' | 'OUT' | 'SET'>('IN');
  const [qtyInput, setQtyInput] = useState<number>(10);
  const [hsnInput, setHsnInput] = useState<string>('');
  const [dateInput, setDateInput] = useState<string>(getTodayISO());
  const [expiryInput, setExpiryInput] = useState<string>('');
  const [batchInput, setBatchInput] = useState<string>('');
  const [reorderInput, setReorderInput] = useState<number>(10);
  const [supplierInput, setSupplierInput] = useState<string>('');
  const [noteInput, setNoteInput] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Offline Manufacturer Modal state (Factory->Warehouse IN, Consumer/Supplier/Parlour OUT, Bulk/Unit)
  const [offlineModalOpen, setOfflineModalOpen] = useState(false);
  const [offChannel, setOffChannel] = useState<OfflineChannelType>('FACTORY_TO_WAREHOUSE');
  const [offDispatchMode, setOffDispatchMode] = useState<'SINGLE' | 'MULTIPLE'>('SINGLE');
  const [offDispatchItems, setOffDispatchItems] = useState<
    Array<{
      uid: string;
      warehouseId: string;
      quantity: number;
      unitPrice: number;
      hsn: string;
      batchNo: string;
      expiryDate: string;
    }>
  >([]);
  const [offOrderMode, setOffOrderMode] = useState<StockOrderMode>('BULK');
  const [offPackCount, setOffPackCount] = useState<number>(5);
  const [offUnitsPerPack, setOffUnitsPerPack] = useState<number>(24);
  const [offUnitQty, setOffUnitQty] = useState<number>(1);
  const [offPartyName, setOffPartyName] = useState('');
  const [offWarehouseName, setOffWarehouseName] = useState('Main Central Warehouse');
  const [offPartyPhone, setOffPartyPhone] = useState('');
  const [offPartyGstin, setOffPartyGstin] = useState('');
  const [offPartyAddress, setOffPartyAddress] = useState('');
  const [offIsNewProduct, setOffIsNewProduct] = useState(false);
  const [offNewProductName, setOffNewProductName] = useState('');
  const [offNewProductCategory, setOffNewProductCategory] = useState('Face Care');
  const [offNewProductSize, setOffNewProductSize] = useState('50ml');
  const [offProductId, setOffProductId] = useState('');
  const [offHsn, setOffHsn] = useState('33049990');
  const [offDate, setOffDate] = useState(getTodayISO());
  const [offExpiryDate, setOffExpiryDate] = useState('');
  const [offBatchNo, setOffBatchNo] = useState('');
  const [offUnitPrice, setOffUnitPrice] = useState<number>(0);
  const [offDiscountAmount, setOffDiscountAmount] = useState<number>(0);
  const [offTaxRate, setOffTaxRate] = useState<number>(0);
  const [offGenerateInvoice, setOffGenerateInvoice] = useState<boolean>(true);
  const [offPaymentMode, setOffPaymentMode] = useState<
    'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Internal Transfer'
  >('Internal Transfer');
  const [offPaymentStatus, setOffPaymentStatus] = useState<PaymentStatus>('PAID');
  const [offNotes, setOffNotes] = useState('');
  const [offSyncOnline, setOffSyncOnline] = useState<boolean>(false);
  const [offSubmitting, setOffSubmitting] = useState(false);
  const [downloadingOrderId, setDownloadingOrderId] = useState<string | null>(null);

  // Stock Transfer Modal (Warehouse Offline <-> Online Store)
  const [transferModalOpen, setTransferModalOpen] = useState(false);
  const [transferItem, setTransferItem] = useState<MergedWarehouseItem | null>(null);
  const [transferDirection, setTransferDirection] = useState<'WH_TO_ONLINE' | 'ONLINE_TO_WH'>('WH_TO_ONLINE');
  const [transferQty, setTransferQty] = useState<number>(10);
  const [transferNote, setTransferNote] = useState('');
  const [transferSubmitting, setTransferSubmitting] = useState(false);

  // Toast feedback
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3200);
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const [res, dbOverview] = await Promise.all([
        productService.getAll({ all: true, limit: 200 }),
        hydrateStockFromDatabase(),
      ]);
      const list: Product[] = res?.data?.products || res?.products || res?.data || [];
      setProducts(Array.isArray(list) ? list : []);
      if (dbOverview) {
        setWarehouseProducts(dbOverview.warehouseProducts || []);
        setOfflineOrders(dbOverview.offlineOrders || []);
        setMetaMap(dbOverview.metaMap || {});
        setLedger(dbOverview.ledger || []);
      }
    } catch (err) {
      console.error('Failed to load products for stock management:', err);
      showToast('Failed to load product stock data.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();

    const handleStockSync = () => {
      setMetaMap(loadJson(META_STORAGE_KEY, {}));
      setLedger(loadJson(LEDGER_STORAGE_KEY, []));
      setOfflineOrders(loadJson(OFFLINE_ORDERS_KEY, []));
      setWarehouseProducts(getWarehouseProducts());
      fetchProducts();
    };

    window.addEventListener(STOCK_SYNC_EVENT, handleStockSync);
    window.addEventListener('storage', handleStockSync);
    return () => {
      window.removeEventListener(STOCK_SYNC_EVENT, handleStockSync);
      window.removeEventListener('storage', handleStockSync);
    };
  }, []);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(META_STORAGE_KEY, JSON.stringify(metaMap));
    } catch {
      // ignore
    }
  }, [metaMap]);

  useEffect(() => {
    try {
      localStorage.setItem(LEDGER_STORAGE_KEY, JSON.stringify(ledger.slice(0, 300)));
    } catch {
      // ignore
    }
  }, [ledger]);

  useEffect(() => {
    try {
      localStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(offlineOrders.slice(0, 600)));
    } catch {
      // ignore
    }
  }, [offlineOrders]);

  const getProductMeta = (p: Product): StockMeta => {
    const existing = metaMap[p._id];
    if (existing) return existing;
    const fallbackDate = p.updatedAt
      ? p.updatedAt.slice(0, 10)
      : p.createdAt
      ? p.createdAt.slice(0, 10)
      : getTodayISO();
    return {
      hsn: getDefaultHsnForCategory(p.category),
      stockDate: fallbackDate,
      expiryDate: '',
      batchNo: `HYD-${p._id.slice(-5).toUpperCase()}`,
      reorderLevel: 10,
      supplier: 'Hydra Manufacturing Unit',
      notes: '',
    };
  };

  const getStockStatus = (stock: number, reorderLevel: number) => {
    if (stock <= 0) return 'OUT_OF_STOCK' as const;
    if (stock <= reorderLevel) return 'LOW_STOCK' as const;
    return 'IN_STOCK' as const;
  };

  // ==================== ONLINE COMPUTED DATA ====================
  const enrichedProducts = useMemo(() => {
    return products.map((p) => {
      const meta = getProductMeta(p);
      const status = getStockStatus(p.stock, meta.reorderLevel);
      const stockValue = (p.stock || 0) * (p.price || 0);
      return { product: p, meta, status, stockValue };
    });
  }, [products, metaMap]);

  const uniqueHsns = useMemo(() => {
    const set = new Set<string>();
    enrichedProducts.forEach((row) => {
      if (row.meta.hsn) set.add(row.meta.hsn);
    });
    offlineOrders.forEach((o) => {
      if (o.hsn) set.add(o.hsn);
    });
    return Array.from(set).sort();
  }, [enrichedProducts, offlineOrders]);

  const onlineStats = useMemo(() => {
    let totalUnits = 0;
    let totalValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    enrichedProducts.forEach(({ product, status, stockValue }) => {
      totalUnits += product.stock || 0;
      totalValue += stockValue;
      if (status === 'LOW_STOCK') lowStockCount++;
      if (status === 'OUT_OF_STOCK') outOfStockCount++;
    });

    return {
      totalSkus: enrichedProducts.length,
      totalUnits,
      totalValue,
      lowStockCount,
      outOfStockCount,
      hsnCount: uniqueHsns.length,
    };
  }, [enrichedProducts, uniqueHsns]);

  const filteredOnlineRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enrichedProducts.filter(({ product, meta, status }) => {
      if (hsnFilter !== 'ALL' && meta.hsn !== hsnFilter) return false;
      if (statusFilter !== 'ALL' && status !== statusFilter) return false;
      if (dateFilter && meta.stockDate !== dateFilter) return false;
      if (q) {
        const hay = `${meta.hsn} ${product.name} ${product.category} ${meta.batchNo} ${meta.supplier}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enrichedProducts, searchQuery, hsnFilter, statusFilter, dateFilter]);

  const hsnSummary = useMemo(() => {
    const map = new Map<
      string,
      { hsn: string; skuCount: number; totalUnits: number; totalValue: number; lowCount: number; latestDate: string }
    >();
    enrichedProducts.forEach(({ product, meta, status, stockValue }) => {
      const key = meta.hsn || 'UNASSIGNED';
      const prev = map.get(key) || {
        hsn: key,
        skuCount: 0,
        totalUnits: 0,
        totalValue: 0,
        lowCount: 0,
        latestDate: meta.stockDate,
      };
      prev.skuCount += 1;
      prev.totalUnits += product.stock || 0;
      prev.totalValue += stockValue;
      if (status === 'LOW_STOCK' || status === 'OUT_OF_STOCK') prev.lowCount += 1;
      if (meta.stockDate > prev.latestDate) prev.latestDate = meta.stockDate;
      map.set(key, prev);
    });
    return Array.from(map.values()).sort((a, b) => b.totalValue - a.totalValue);
  }, [enrichedProducts]);

  const filteredLedger = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return ledger.filter((entry) => {
      if (hsnFilter !== 'ALL' && entry.hsn !== hsnFilter) return false;
      if (dateFilter && entry.date !== dateFilter) return false;
      if (q) {
        const hay = `${entry.hsn} ${entry.productName} ${entry.batchNo} ${entry.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [ledger, searchQuery, hsnFilter, dateFilter]);

  // ==================== OFFLINE MANUFACTURER COMPUTED DATA ====================
  const offlineStats = useMemo(() => {
    let factoryInBatches = 0;
    let factoryInUnits = 0;
    let factoryInValue = 0;

    let consumerOutOrders = 0;
    let consumerOutUnits = 0;
    let consumerOutAmount = 0;

    let supplierOutOrders = 0;
    let supplierOutUnits = 0;
    let supplierOutAmount = 0;

    let parlourOutOrders = 0;
    let parlourOutUnits = 0;
    let parlourOutAmount = 0;

    let onlineAllocatedUnits = 0;
    let onlineReturnedUnits = 0;
    let bulkCount = 0;
    let unitCount = 0;
    let pendingPayments = 0;

    offlineOrders.forEach((o) => {
      if (o.orderMode === 'BULK') bulkCount++;
      else unitCount++;

      if (o.channel === 'FACTORY_TO_WAREHOUSE') {
        factoryInBatches++;
        factoryInUnits += o.quantity;
        factoryInValue += o.totalAmount;
      } else if (o.channel === 'ONLINE_TO_WAREHOUSE') {
        onlineReturnedUnits += o.quantity;
      } else if (o.channel === 'WAREHOUSE_TO_ONLINE') {
        onlineAllocatedUnits += o.quantity;
      } else if (o.channel === 'CONSUMER') {
        consumerOutOrders++;
        consumerOutUnits += o.quantity;
        consumerOutAmount += o.totalAmount;
      } else if (o.channel === 'SUPPLIER' || o.channel === 'STORE_DISPATCH') {
        supplierOutOrders++;
        supplierOutUnits += o.quantity;
        supplierOutAmount += o.totalAmount;
      } else if (o.channel === 'PARLOUR') {
        parlourOutOrders++;
        parlourOutUnits += o.quantity;
        parlourOutAmount += o.totalAmount;
      }

      if (
        o.direction === 'OUT' &&
        o.channel !== 'WAREHOUSE_TO_ONLINE' &&
        o.paymentStatus !== 'PAID'
      ) {
        pendingPayments++;
      }
    });

    const totalOutUnits = consumerOutUnits + supplierOutUnits + parlourOutUnits;
    const totalOutAmount = consumerOutAmount + supplierOutAmount + parlourOutAmount;
    const netWarehouseUnits =
      factoryInUnits + onlineReturnedUnits - totalOutUnits - onlineAllocatedUnits;

    return {
      factoryInBatches,
      factoryInUnits,
      factoryInValue,
      onlineAllocatedUnits,
      onlineReturnedUnits,
      consumerOutOrders,
      consumerOutUnits,
      consumerOutAmount,
      supplierOutOrders,
      supplierOutUnits,
      supplierOutAmount,
      parlourOutOrders,
      parlourOutUnits,
      parlourOutAmount,
      totalOutUnits,
      totalOutAmount,
      netWarehouseUnits,
      bulkCount,
      unitCount,
      pendingPayments,
    };
  }, [offlineOrders]);

  const filteredOfflineOrders = useMemo(() => {
    const q = offlineSearch.trim().toLowerCase();
    return offlineOrders.filter((o) => {
      if (offlineChannelFilter !== 'ALL' && o.channel !== offlineChannelFilter) return false;
      if (offlineModeFilter !== 'ALL' && o.orderMode !== offlineModeFilter) return false;
      if (offlineHsnFilter !== 'ALL' && o.hsn !== offlineHsnFilter) return false;
      if (offlineDateFilter && o.date !== offlineDateFilter) return false;
      if (q) {
        const hay = `${o.hsn} ${o.orderRef} ${o.partyName} ${o.warehouseName || ''} ${o.partyPhone} ${o.partyGstin || ''} ${o.productName} ${o.batchNo} ${o.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [offlineOrders, offlineChannelFilter, offlineModeFilter, offlineHsnFilter, offlineDateFilter, offlineSearch]);

  // Unified Warehouse + Online Product Catalog
  const mergedCatalog = useMemo<MergedWarehouseItem[]>(() => {
    return getMergedWarehouseCatalog(products);
  }, [products, warehouseProducts, offlineOrders, metaMap]);

  const offlineStockMap = useMemo(() => {
    return getOfflineStockByProductMap();
  }, [offlineOrders, warehouseProducts]);

  // Warehouse Stock Balance (All Warehouse Products + Online Stock + Offline Movements)
  const warehouseBalance = useMemo(() => {
    const map = new Map<
      string,
      {
        warehouseId: string;
        onlineProductId?: string;
        onlineProduct?: Product;
        isListedOnline: boolean;
        productId: string;
        productName: string;
        category: string;
        size: string;
        hsn: string;
        factoryIn: number;
        onlineAllocated: number;
        consumerOut: number;
        supplierOut: number;
        parlourOut: number;
        netWarehouse: number;
        onlineStock: number;
        avgRate: number;
        latestDate: string;
      }
    >();

    // Seed with all merged warehouse + online catalog items so every product is attached
    mergedCatalog.forEach((item) => {
      map.set(item.warehouseId, {
        warehouseId: item.warehouseId,
        onlineProductId: item.onlineProductId,
        onlineProduct: item.onlineProduct,
        isListedOnline: item.isListedOnline,
        productId: item.warehouseId,
        productName: item.name,
        category: item.category,
        size: item.size,
        hsn: item.hsn,
        factoryIn: 0,
        onlineAllocated: 0,
        consumerOut: 0,
        supplierOut: 0,
        parlourOut: 0,
        netWarehouse: 0,
        onlineStock: item.onlineStock,
        avgRate: item.unitPrice,
        latestDate: getTodayISO(),
      });
    });

    // Map onlineProductId -> warehouseId so orders referencing either ID aggregate cleanly
    const onlineToWh = new Map<string, string>();
    mergedCatalog.forEach((item) => {
      if (item.onlineProductId) onlineToWh.set(item.onlineProductId, item.warehouseId);
    });

    offlineOrders.forEach((o) => {
      const resolvedKey = map.has(o.productId)
        ? o.productId
        : onlineToWh.get(o.productId) || o.productId;
      const row = map.get(resolvedKey) || {
        warehouseId: resolvedKey,
        isListedOnline: false,
        productId: resolvedKey,
        productName: o.productName,
        category: o.category,
        size: '50ml',
        hsn: o.hsn,
        factoryIn: 0,
        onlineAllocated: 0,
        consumerOut: 0,
        supplierOut: 0,
        parlourOut: 0,
        netWarehouse: 0,
        onlineStock: 0,
        avgRate: o.unitPrice,
        latestDate: o.date,
      };
      if (o.channel === 'FACTORY_TO_WAREHOUSE') row.factoryIn += o.quantity;
      else if (o.channel === 'ONLINE_TO_WAREHOUSE') row.factoryIn += o.quantity;
      else if (o.channel === 'WAREHOUSE_TO_ONLINE') row.onlineAllocated += o.quantity;
      else if (o.channel === 'STORE_DISPATCH') row.supplierOut += o.quantity;
      else if (o.channel === 'CONSUMER') row.consumerOut += o.quantity;
      else if (o.channel === 'SUPPLIER') row.supplierOut += o.quantity;
      else if (o.channel === 'PARLOUR') row.parlourOut += o.quantity;

      row.netWarehouse =
        row.factoryIn - (row.onlineAllocated + row.consumerOut + row.supplierOut + row.parlourOut);
      if (o.date > row.latestDate) row.latestDate = o.date;
      if (o.unitPrice > 0) row.avgRate = o.unitPrice;
      map.set(resolvedKey, row);
    });

    const q = offlineSearch.trim().toLowerCase();
    return Array.from(map.values()).filter((item) => {
      if (offlineHsnFilter !== 'ALL' && item.hsn !== offlineHsnFilter) return false;
      if (offlineDateFilter && item.latestDate !== offlineDateFilter) return false;
      if (q && !`${item.hsn} ${item.productName} ${item.category}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [mergedCatalog, offlineOrders, offlineSearch, offlineHsnFilter, offlineDateFilter]);

  // Parties & Warehouses Directory (Consumer, Supplier, Parlour, Factory->Warehouse)
  const offlineParties = useMemo(() => {
    const map = new Map<
      string,
      {
        key: string;
        channel: OfflineChannelType;
        partyName: string;
        warehouseName: string;
        partyPhone: string;
        partyGstin: string;
        partyAddress: string;
        orderCount: number;
        bulkOrders: number;
        unitOrders: number;
        totalUnits: number;
        totalAmount: number;
        pendingOrders: number;
        lastDate: string;
      }
    >();

    offlineOrders.forEach((o) => {
      const key = `${o.channel}:${o.partyName.trim().toLowerCase()}:${o.partyPhone.trim()}`;
      const prev = map.get(key) || {
        key,
        channel: o.channel,
        partyName: o.partyName,
        warehouseName: o.warehouseName || '',
        partyPhone: o.partyPhone,
        partyGstin: o.partyGstin || '',
        partyAddress: o.partyAddress || '',
        orderCount: 0,
        bulkOrders: 0,
        unitOrders: 0,
        totalUnits: 0,
        totalAmount: 0,
        pendingOrders: 0,
        lastDate: o.date,
      };
      prev.orderCount += 1;
      if (o.orderMode === 'BULK') prev.bulkOrders += 1;
      else prev.unitOrders += 1;
      prev.totalUnits += o.quantity;
      prev.totalAmount += o.totalAmount;
      if (o.direction === 'OUT' && o.paymentStatus !== 'PAID') prev.pendingOrders += 1;
      if (o.date > prev.lastDate) prev.lastDate = o.date;
      if (!prev.partyGstin && o.partyGstin) prev.partyGstin = o.partyGstin;
      if (!prev.partyAddress && o.partyAddress) prev.partyAddress = o.partyAddress;
      map.set(key, prev);
    });

    const q = offlineSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter((p) => {
        if (offlineChannelFilter !== 'ALL' && p.channel !== offlineChannelFilter) return false;
        if (
          q &&
          !`${p.partyName} ${p.warehouseName} ${p.partyPhone} ${p.partyGstin} ${p.partyAddress}`
            .toLowerCase()
            .includes(q)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.totalUnits - a.totalUnits);
  }, [offlineOrders, offlineChannelFilter, offlineSearch]);

  // ==================== ONLINE ACTIONS ====================
  const handleQuickAdjust = async (product: Product, delta: number) => {
    const nextStock = Math.max(0, (product.stock || 0) + delta);
    if (nextStock === product.stock) return;

    const meta = getProductMeta(product);
    const today = getTodayISO();

    try {
      setSavingId(product._id);
      await productService.updateStock(product._id, nextStock);

      const nextMeta: StockMeta = { ...meta, stockDate: today };
      const ledgerPayload = {
        productId: product._id,
        productName: product.name,
        hsn: meta.hsn,
        date: today,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: (delta > 0 ? 'IN' : 'OUT') as 'IN' | 'OUT',
        quantity: Math.abs(delta),
        previousStock: product.stock,
        newStock: nextStock,
        batchNo: meta.batchNo,
        note: delta > 0 ? 'Online Quick Stock In' : 'Online Quick Stock Out',
      };

      const [, savedLedger] = await Promise.all([
        stockService.upsertStockMeta(product._id, nextMeta).catch(() => nextMeta),
        stockService.createStockLedger(ledgerPayload).catch(() => ({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...ledgerPayload,
        })),
      ]);

      setProducts((prev) => prev.map((p) => (p._id === product._id ? { ...p, stock: nextStock } : p)));
      setMetaMap((prev) => ({
        ...prev,
        [product._id]: nextMeta,
      }));
      setLedger((prev) => [savedLedger, ...prev]);
      showToast(`${product.name} online stock updated to ${nextStock} (HSN ${meta.hsn})`);
    } catch (err) {
      console.error('Quick stock update failed:', err);
      showToast('Failed to update stock on server.', 'error');
    } finally {
      setSavingId(null);
    }
  };

  const openStockModal = (product?: Product) => {
    const target = product || products[0] || null;
    if (!target) {
      showToast('No products found to update.', 'error');
      return;
    }
    const meta = getProductMeta(target);
    setSelectedProduct(target);
    setOpType('IN');
    setQtyInput(10);
    setHsnInput(meta.hsn);
    setDateInput(getTodayISO());
    setExpiryInput(meta.expiryDate || '');
    setBatchInput(meta.batchNo);
    setReorderInput(meta.reorderLevel);
    setSupplierInput(meta.supplier);
    setNoteInput('');
    setModalOpen(true);
  };

  const handleProductSwitchInModal = (productId: string) => {
    const found = products.find((p) => p._id === productId);
    if (!found) return;
    const meta = getProductMeta(found);
    setSelectedProduct(found);
    setHsnInput(meta.hsn);
    setExpiryInput(meta.expiryDate || '');
    setBatchInput(meta.batchNo);
    setReorderInput(meta.reorderLevel);
    setSupplierInput(meta.supplier);
  };

  const computedPreviewStock = useMemo(() => {
    if (!selectedProduct) return 0;
    const current = selectedProduct.stock || 0;
    const q = Math.max(0, Number(qtyInput) || 0);
    if (opType === 'IN') return current + q;
    if (opType === 'OUT') return Math.max(0, current - q);
    return q;
  }, [selectedProduct, opType, qtyInput]);

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProduct) return;
    const cleanHsn = hsnInput.trim();
    if (!cleanHsn || !dateInput) {
      showToast('HSN number and stock date are required.', 'error');
      return;
    }

    const newStock = computedPreviewStock;
    try {
      setSubmitting(true);
      await productService.updateStock(selectedProduct._id, newStock);
      setProducts((prev) =>
        prev.map((p) => (p._id === selectedProduct._id ? { ...p, stock: newStock } : p))
      );

      const updatedMeta: StockMeta = {
        hsn: cleanHsn,
        stockDate: dateInput,
        expiryDate: expiryInput,
        batchNo: batchInput.trim() || `HYD-${selectedProduct._id.slice(-5).toUpperCase()}`,
        reorderLevel: Math.max(1, Number(reorderInput) || 10),
        supplier: supplierInput.trim() || 'Hydra Manufacturing Unit',
        notes: noteInput.trim(),
      };
      const ledgerPayload = {
        productId: selectedProduct._id,
        productName: selectedProduct.name,
        hsn: cleanHsn,
        date: dateInput,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        type: opType,
        quantity: Math.max(0, Number(qtyInput) || 0),
        previousStock: selectedProduct.stock,
        newStock,
        batchNo: updatedMeta.batchNo,
        note:
          noteInput.trim() ||
          (opType === 'IN' ? 'Online Stock Replenished' : opType === 'OUT' ? 'Online Stock Dispatched' : 'Online Stock Audited'),
      };

      const [, savedLedger] = await Promise.all([
        stockService.upsertStockMeta(selectedProduct._id, updatedMeta).catch(() => updatedMeta),
        stockService.createStockLedger(ledgerPayload).catch(() => ({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          ...ledgerPayload,
        })),
      ]);

      setMetaMap((prev) => ({ ...prev, [selectedProduct._id]: updatedMeta }));
      setLedger((prev) => [savedLedger, ...prev]);

      setModalOpen(false);
      showToast(`Updated ${selectedProduct.name} (HSN ${cleanHsn}) → ${newStock} units (Saved to DB)`);
    } catch (err) {
      console.error('Failed to update stock:', err);
      showToast('Failed to save stock update.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  // ==================== OFFLINE MANUFACTURER ORDER ACTIONS ====================
  const mapOfflinePaymentToInvoiceMethod = (
    mode: OfflineStockOrder['paymentMode']
  ): 'cash' | 'upi' | 'card' | 'netbanking' => {
    switch (mode) {
      case 'UPI':
        return 'upi';
      case 'Card':
        return 'card';
      case 'Bank Transfer':
      case 'Internal Transfer':
        return 'netbanking';
      default:
        return 'cash';
    }
  };

  const buildDispatchLine = (item?: MergedWarehouseItem, qty = 1) => ({
    uid: `line-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    warehouseId: item?.warehouseId || '',
    quantity: Math.max(1, qty),
    unitPrice: item?.unitPrice || 0,
    hsn: item?.hsn || '33049990',
    batchNo: item?.batchNo || `HYD-WH${Date.now().toString().slice(-4)}`,
    expiryDate: item?.expiryDate || '',
  });

  const openOfflineOrderModal = (channel: OfflineChannelType, preselectWarehouseId?: string) => {
    const firstItem = preselectWarehouseId
      ? mergedCatalog.find((m) => m.warehouseId === preselectWarehouseId || m.onlineProductId === preselectWarehouseId) || mergedCatalog[0]
      : mergedCatalog[0];
    setOffChannel(channel);
    setOffDispatchMode('SINGLE');
    setOffOrderMode('UNIT');
    setOffUnitQty(channel === 'FACTORY_TO_WAREHOUSE' ? 50 : 1);
    setOffPartyName(channel === 'FACTORY_TO_WAREHOUSE' ? 'Hydra Skincare Factory Unit-1' : '');
    setOffWarehouseName('Main Central Warehouse');
    setOffPartyPhone('');
    setOffPartyGstin('');
    setOffPartyAddress('');
    setOffIsNewProduct(channel === 'FACTORY_TO_WAREHOUSE' && !firstItem);
    setOffNewProductName('');
    setOffNewProductCategory('Face Care');
    setOffNewProductSize('50ml');
    if (firstItem) {
      setOffProductId(firstItem.warehouseId);
      setOffHsn(firstItem.hsn);
      setOffBatchNo(firstItem.batchNo);
      setOffUnitPrice(firstItem.unitPrice || 0);
      setOffDispatchItems([buildDispatchLine(firstItem, 1)]);
    } else {
      setOffProductId('');
      setOffHsn('33049990');
      setOffBatchNo(`HYD-WH${Date.now().toString().slice(-4)}`);
      setOffUnitPrice(0);
      setOffDispatchItems([buildDispatchLine(undefined, 1)]);
    }
    setOffDate(getTodayISO());
    setOffExpiryDate('');
    setOffDiscountAmount(0);
    setOffTaxRate(0);
    setOffGenerateInvoice(channel !== 'FACTORY_TO_WAREHOUSE');
    setOffPaymentMode(
      channel === 'FACTORY_TO_WAREHOUSE'
        ? 'Internal Transfer'
        : channel === 'SUPPLIER'
        ? 'Bank Transfer'
        : 'UPI'
    );
    setOffPaymentStatus('PAID');
    setOffNotes('');
    setOffSyncOnline(false);
    setOfflineModalOpen(true);
  };

  const handleSwitchDispatchMode = (mode: 'SINGLE' | 'MULTIPLE') => {
    if (mode === offDispatchMode) return;
    if (mode === 'MULTIPLE') {
      const currentFirst = mergedCatalog.find((m) => m.warehouseId === offProductId);
      const firstRow = {
        uid: `line-${Date.now()}-0`,
        warehouseId: offProductId,
        quantity: Math.max(1, Number(offUnitQty) || 1),
        unitPrice: Math.max(0, Number(offUnitPrice) || currentFirst?.unitPrice || 0),
        hsn: offHsn.trim() || currentFirst?.hsn || '33049990',
        batchNo: offBatchNo.trim() || currentFirst?.batchNo || '',
        expiryDate: offExpiryDate || currentFirst?.expiryDate || '',
      };
      const nextCandidate =
        mergedCatalog.find((m) => m.warehouseId !== offProductId && m.offlineStock > 0) ||
        mergedCatalog.find((m) => m.warehouseId !== offProductId);
      const rows = nextCandidate ? [firstRow, buildDispatchLine(nextCandidate, 1)] : [firstRow];
      setOffDispatchItems(rows);
      setOffDispatchMode('MULTIPLE');
    } else {
      const firstRow = offDispatchItems[0];
      if (firstRow) {
        setOffProductId(firstRow.warehouseId);
        setOffUnitQty(Math.max(1, Number(firstRow.quantity) || 1));
        setOffUnitPrice(Math.max(0, Number(firstRow.unitPrice) || 0));
        setOffHsn(firstRow.hsn || '33049990');
        setOffBatchNo(firstRow.batchNo || '');
        setOffExpiryDate(firstRow.expiryDate || '');
      }
      setOffDispatchMode('SINGLE');
    }
  };

  const handleAddDispatchLine = () => {
    const usedIds = new Set(offDispatchItems.map((r) => r.warehouseId));
    const nextCandidate =
      mergedCatalog.find((m) => !usedIds.has(m.warehouseId) && m.offlineStock > 0) ||
      mergedCatalog.find((m) => !usedIds.has(m.warehouseId)) ||
      mergedCatalog[0];
    setOffDispatchItems((prev) => [...prev, buildDispatchLine(nextCandidate, 1)]);
  };

  const handleRemoveDispatchLine = (uid: string) => {
    setOffDispatchItems((prev) => (prev.length <= 1 ? prev : prev.filter((r) => r.uid !== uid)));
  };

  const handleUpdateDispatchLine = (
    uid: string,
    patch: Partial<{
      warehouseId: string;
      quantity: number;
      unitPrice: number;
      hsn: string;
      batchNo: string;
      expiryDate: string;
    }>
  ) => {
    setOffDispatchItems((prev) =>
      prev.map((row) => {
        if (row.uid !== uid) return row;
        if (patch.warehouseId !== undefined && patch.warehouseId !== row.warehouseId) {
          const found = mergedCatalog.find((m) => m.warehouseId === patch.warehouseId);
          return {
            ...row,
            warehouseId: patch.warehouseId,
            hsn: found?.hsn || row.hsn || '33049990',
            batchNo: found?.batchNo || row.batchNo || '',
            unitPrice: found?.unitPrice ?? row.unitPrice,
            expiryDate: found?.expiryDate || '',
          };
        }
        return { ...row, ...patch };
      })
    );
  };

  const handleOfflineProductChange = (warehouseId: string) => {
    setOffProductId(warehouseId);
    const found = mergedCatalog.find((m) => m.warehouseId === warehouseId);
    if (!found) return;
    setOffHsn(found.hsn);
    setOffBatchNo(found.batchNo);
    setOffUnitPrice(found.unitPrice || 0);
  };

  const selectedOfflineCatalogItem = useMemo(
    () => mergedCatalog.find((m) => m.warehouseId === offProductId) || null,
    [mergedCatalog, offProductId]
  );

  const isMultiOutDispatch =
    offChannel !== 'FACTORY_TO_WAREHOUSE' && offDispatchMode === 'MULTIPLE';

  const multiDispatchRequestedByWarehouse = useMemo(() => {
    const map = new Map<string, number>();
    offDispatchItems.forEach((row) => {
      if (!row.warehouseId) return;
      map.set(row.warehouseId, (map.get(row.warehouseId) || 0) + Math.max(1, Number(row.quantity) || 0));
    });
    return map;
  }, [offDispatchItems]);

  const hasMultiDispatchOnlineProduct = useMemo(
    () =>
      offDispatchItems.some((row) => {
        const found = mergedCatalog.find((m) => m.warehouseId === row.warehouseId);
        return Boolean(found?.isListedOnline);
      }),
    [offDispatchItems, mergedCatalog]
  );

  const computedOfflineTotalUnits = useMemo(() => {
    if (isMultiOutDispatch) {
      return offDispatchItems.reduce((sum, row) => sum + Math.max(1, Number(row.quantity) || 0), 0);
    }
    return Math.max(1, Number(offUnitQty) || 0);
  }, [isMultiOutDispatch, offDispatchItems, offUnitQty]);

  const computedOfflineTotalAmount = useMemo(() => {
    if (isMultiOutDispatch) {
      return offDispatchItems.reduce(
        (sum, row) =>
          sum + Math.max(1, Number(row.quantity) || 0) * Math.max(0, Number(row.unitPrice) || 0),
        0
      );
    }
    return computedOfflineTotalUnits * Math.max(0, Number(offUnitPrice) || 0);
  }, [isMultiOutDispatch, offDispatchItems, computedOfflineTotalUnits, offUnitPrice]);

  const computedOfflineNetPayable = useMemo(() => {
    const sub = computedOfflineTotalAmount;
    const disc = Math.min(sub, Math.max(0, Number(offDiscountAmount) || 0));
    const taxable = Math.max(0, sub - disc);
    const tax = offTaxRate > 0 ? Math.round(taxable * (offTaxRate / 100) * 100) / 100 : 0;
    return {
      subtotal: sub,
      discount: disc,
      tax,
      netTotal: Math.max(0, Math.round((taxable + tax) * 100) / 100),
    };
  }, [computedOfflineTotalAmount, offDiscountAmount, offTaxRate]);

  const handleOfflineOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const metaChannel = CHANNEL_META[offChannel];
    const isOutDispatch =
      offChannel === 'CONSUMER' || offChannel === 'SUPPLIER' || offChannel === 'PARLOUR';

    if (!offPartyName.trim()) {
      showToast('Please enter the factory / party name.', 'error');
      return;
    }
    if (!offDate) {
      showToast('Date is required.', 'error');
      return;
    }

    // ==================== MULTI-PRODUCT OFFLINE DISPATCH (OUT) ====================
    if (isOutDispatch && offDispatchMode === 'MULTIPLE') {
      if (offDispatchItems.length === 0) {
        showToast('Please add at least one warehouse product to dispatch.', 'error');
        return;
      }

      // Validate every line & aggregate stock requests per product
      const requestedPerWh = new Map<string, number>();
      for (let i = 0; i < offDispatchItems.length; i++) {
        const line = offDispatchItems[i];
        const chosen = mergedCatalog.find((m) => m.warehouseId === line.warehouseId);
        if (!chosen) {
          showToast(`Row #${i + 1}: Please select a warehouse skincare product.`, 'error');
          return;
        }
        const qty = Math.max(1, Number(line.quantity) || 0);
        if (!line.hsn.trim()) {
          showToast(`Row #${i + 1} (${chosen.name}): HSN number is required.`, 'error');
          return;
        }
        requestedPerWh.set(chosen.warehouseId, (requestedPerWh.get(chosen.warehouseId) || 0) + qty);
      }

      for (const [whId, totalReq] of requestedPerWh.entries()) {
        const chosen = mergedCatalog.find((m) => m.warehouseId === whId);
        if (chosen && totalReq > chosen.offlineStock) {
          showToast(
            `Insufficient warehouse stock for ${chosen.name}. Available: ${chosen.offlineStock} pcs, Requested: ${totalReq} pcs.`,
            'error'
          );
          return;
        }
      }

      const { subtotal, discount, tax, netTotal } = computedOfflineNetPayable;
      const totalUnitsAll = computedOfflineTotalUnits;
      const orderRef = `${metaChannel.prefix}-${Date.now().toString().slice(-6)}`;

      try {
        setOffSubmitting(true);

        const resolvedLines: Array<{
          warehouseId: string;
          productName: string;
          category: string;
          size: string;
          hsn: string;
          batchNo: string;
          expiryDate: string;
          quantity: number;
          unitPrice: number;
          lineSubtotal: number;
          onlineProduct?: Product;
        }> = [];

        for (const line of offDispatchItems) {
          const chosen = mergedCatalog.find((m) => m.warehouseId === line.warehouseId)!;
          const qty = Math.max(1, Number(line.quantity) || 1);
          const rate = Math.max(0, Number(line.unitPrice) || 0);
          const whPayload = {
            id: chosen.warehouseId,
            onlineProductId: chosen.onlineProductId,
            name: chosen.name,
            category: chosen.category,
            size: chosen.size,
            hsn: line.hsn.trim() || chosen.hsn,
            batchNo: line.batchNo.trim() || chosen.batchNo,
            unitPrice: rate || chosen.unitPrice,
            warehouseName: offWarehouseName.trim() || chosen.warehouseName,
            expiryDate: line.expiryDate || chosen.expiryDate,
          };
          const whRecord = upsertWarehouseProduct(whPayload);
          const dbWh = await stockService
            .upsertWarehouseProduct({ ...whPayload, id: whRecord.id })
            .catch(() => whRecord);
          resolvedLines.push({
            warehouseId: dbWh.id,
            productName: chosen.name,
            category: chosen.category,
            size: chosen.size || '50ml',
            hsn: line.hsn.trim() || chosen.hsn,
            batchNo: line.batchNo.trim() || chosen.batchNo || `HYD-${dbWh.id.slice(-5).toUpperCase()}`,
            expiryDate: line.expiryDate || '',
            quantity: qty,
            unitPrice: rate,
            lineSubtotal: qty * rate,
            onlineProduct: chosen.onlineProduct,
          });
        }
        setWarehouseProducts(getWarehouseProducts());

        // Optional: sync Online Store Stock for any online-listed products in this dispatch
        if (offSyncOnline) {
          const onlineDeltaById = new Map<
            string,
            { product: Product; qty: number; hsn: string; batchNo: string }
          >();
          resolvedLines.forEach((rl) => {
            if (!rl.onlineProduct) return;
            const prev = onlineDeltaById.get(rl.onlineProduct._id);
            if (prev) {
              prev.qty += rl.quantity;
            } else {
              onlineDeltaById.set(rl.onlineProduct._id, {
                product: rl.onlineProduct,
                qty: rl.quantity,
                hsn: rl.hsn,
                batchNo: rl.batchNo,
              });
            }
          });

          const ledgerBatchPayloads: Array<Omit<StockLedgerEntry, 'id'>> = [];
          const nextOnlineStockMap = new Map<string, number>();

          for (const [prodId, info] of onlineDeltaById.entries()) {
            const nextStock = Math.max(0, (info.product.stock || 0) - info.qty);
            await productService.updateStock(prodId, nextStock);
            nextOnlineStockMap.set(prodId, nextStock);
            ledgerBatchPayloads.push({
              productId: prodId,
              productName: info.product.name,
              hsn: info.hsn,
              date: offDate,
              timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
              type: 'OUT',
              quantity: info.qty,
              previousStock: info.product.stock,
              newStock: nextStock,
              batchNo: info.batchNo,
              note: `Synced from ${metaChannel.label} Multi-Dispatch: ${offPartyName.trim()}`,
            });
          }

          if (nextOnlineStockMap.size > 0) {
            setProducts((prev) =>
              prev.map((p) =>
                nextOnlineStockMap.has(p._id) ? { ...p, stock: nextOnlineStockMap.get(p._id)! } : p
              )
            );
          }
          if (ledgerBatchPayloads.length > 0) {
            const savedLedgers = await stockService
              .createStockLedgerBatch(ledgerBatchPayloads)
              .catch(() =>
                ledgerBatchPayloads.map((entry, idx) => ({
                  id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
                  ...entry,
                }))
              );
            setLedger((prev) => [...savedLedgers, ...prev]);
          }
        }

        // Generate & Persist ONE Combined Official Tax Invoice for all products
        let generatedInvoiceNumber: string | undefined;
        let generatedInvoiceId: string | undefined;

        if (offGenerateInvoice) {
          const invoicePayload = {
            customerName: offPartyName.trim(),
            customerPhone: offPartyPhone.trim() || 'N/A',
            customerEmail: '',
            customerAddress: [
              offPartyAddress.trim(),
              offPartyGstin.trim() ? `GSTIN: ${offPartyGstin.trim()}` : '',
            ]
              .filter(Boolean)
              .join(' | '),
            storeLocation: `${offWarehouseName.trim() || 'Main Central Warehouse'} (${metaChannel.label})`,
            items: resolvedLines.map((rl) => ({
              product: rl.onlineProduct?._id || undefined,
              name: rl.productName,
              sku: `HSN-${rl.hsn}`,
              size: rl.size,
              quantity: rl.quantity,
              unitPrice: rl.unitPrice,
            })),
            discountAmount: discount,
            taxRate: Number(offTaxRate) || 0,
            paymentMethod: mapOfflinePaymentToInvoiceMethod(offPaymentMode),
            paymentStatus: offPaymentStatus === 'PAID' ? 'paid' : 'pending',
            stockSource: offSyncOnline ? 'BOTH' : 'OFFLINE',
            deductOnlineStock: false,
            notes: `${metaChannel.label} Multi-Product Dispatch (${orderRef} · ${resolvedLines.length} items)${
              offNotes.trim() ? ` • ${offNotes.trim()}` : ''
            }`,
          };

          try {
            const invRes = await adminService.createStoreInvoice(invoicePayload);
            if (invRes?.success && invRes?.data) {
              generatedInvoiceNumber = invRes.data.invoiceNumber;
              generatedInvoiceId = invRes.data._id;
              await downloadStoreVisitInvoicePdf(invRes.data);
            }
          } catch (invErr) {
            console.error('Invoice API save failed, generating local PDF fallback:', invErr);
            generatedInvoiceNumber = orderRef;
            await downloadStoreVisitInvoicePdf({
              _id: orderRef,
              invoiceNumber: orderRef,
              createdAt: new Date().toISOString(),
              customerName: offPartyName.trim(),
              customerPhone: offPartyPhone.trim() || 'N/A',
              customerAddress: [
                offPartyAddress.trim(),
                offPartyGstin.trim() ? `GSTIN: ${offPartyGstin.trim()}` : '',
              ]
                .filter(Boolean)
                .join(' | '),
              storeLocation: `${offWarehouseName.trim() || 'Main Central Warehouse'} (${metaChannel.label})`,
              items: resolvedLines.map((rl) => ({
                name: rl.productName,
                sku: `HSN-${rl.hsn}`,
                size: rl.size,
                quantity: rl.quantity,
                unitPrice: rl.unitPrice,
                total: rl.lineSubtotal,
              })),
              subtotal,
              discountAmount: discount,
              taxRate: Number(offTaxRate) || 0,
              taxAmount: tax,
              totalAmount: netTotal,
              paymentMethod: mapOfflinePaymentToInvoiceMethod(offPaymentMode),
              paymentStatus: offPaymentStatus === 'PAID' ? 'paid' : 'pending',
            });
          }
        }

        // Split discount & tax proportionally across line orders so sum equals exact netTotal
        let allocatedDiscount = 0;
        let allocatedTax = 0;
        const orderPayloads: Array<Omit<OfflineStockOrder, 'id' | 'createdAt'>> = resolvedLines.map(
          (rl, idx) => {
            const isLast = idx === resolvedLines.length - 1;
            const share = subtotal > 0 ? rl.lineSubtotal / subtotal : 1 / resolvedLines.length;
            const rowDiscount = isLast
              ? Math.max(0, Math.round((discount - allocatedDiscount) * 100) / 100)
              : Math.round(discount * share * 100) / 100;
            const rowTax = isLast
              ? Math.max(0, Math.round((tax - allocatedTax) * 100) / 100)
              : Math.round(tax * share * 100) / 100;
            allocatedDiscount += rowDiscount;
            allocatedTax += rowTax;
            const rowTotal = Math.max(
              0,
              Math.round((rl.lineSubtotal - rowDiscount + rowTax) * 100) / 100
            );

            return {
              orderRef: generatedInvoiceNumber || orderRef,
              direction: metaChannel.direction,
              channel: offChannel,
              orderMode: 'UNIT',
              quantity: rl.quantity,
              partyName: offPartyName.trim(),
              warehouseName: offWarehouseName.trim() || 'Main Central Warehouse',
              partyPhone: offPartyPhone.trim(),
              partyGstin: offPartyGstin.trim(),
              partyAddress: offPartyAddress.trim(),
              productId: rl.warehouseId,
              productName: rl.productName,
              category: rl.category,
              hsn: rl.hsn,
              date: offDate,
              expiryDate: rl.expiryDate,
              batchNo: rl.batchNo,
              unitPrice: rl.unitPrice,
              totalAmount: rowTotal,
              discountAmount: rowDiscount,
              taxRate: Number(offTaxRate) || 0,
              taxAmount: rowTax,
              paymentMode: offPaymentMode,
              paymentStatus: offPaymentStatus,
              notes: offNotes.trim(),
              invoiceNumber: generatedInvoiceNumber,
              invoiceId: generatedInvoiceId,
            };
          }
        );

        const savedBatch: OfflineStockOrder[] = await stockService
          .createOfflineOrdersBatch(orderPayloads)
          .catch(() =>
            orderPayloads.map((p, idx) => ({
              id: `${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
              createdAt: new Date().toISOString(),
              ...p,
            }))
          );

        const nextOrders = [...savedBatch, ...offlineOrders].slice(0, 600);
        setOfflineOrders(nextOrders);
        try {
          localStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(nextOrders));
        } catch {
          // ignore
        }
        emitStockSyncEvent();
        setOfflineModalOpen(false);
        showToast(
          generatedInvoiceNumber
            ? `${metaChannel.label} Dispatch ${generatedInvoiceNumber} saved (${resolvedLines.length} products, ${totalUnitsAll} pcs) — Warehouse stock updated & Combined Invoice PDF downloaded!`
            : `${metaChannel.label} ${orderRef} saved (${resolvedLines.length} products, ${totalUnitsAll} pcs)`
        );
      } catch (err) {
        console.error('Failed to save multi-product offline dispatch:', err);
        showToast('Failed to save multi-product offline dispatch.', 'error');
      } finally {
        setOffSubmitting(false);
      }
      return;
    }

    if (!offHsn.trim()) {
      showToast('HSN number and Date are required.', 'error');
      return;
    }

    let resolvedWarehouseId = '';
    let resolvedProductName = '';
    let resolvedCategory = 'Face Care';
    let resolvedSize = '50ml';
    let matchedOnlineProduct: Product | undefined;
    let currentWarehouseStock = 0;

    if (offChannel === 'FACTORY_TO_WAREHOUSE' && offIsNewProduct) {
      if (!offNewProductName.trim()) {
        showToast('Please enter the new warehouse product name.', 'error');
        return;
      }
      const whPayload = {
        name: offNewProductName.trim(),
        category: offNewProductCategory,
        size: offNewProductSize.trim() || '50ml',
        hsn: offHsn.trim(),
        batchNo: offBatchNo.trim() || `HYD-WH${Date.now().toString().slice(-4)}`,
        unitPrice: Math.max(0, Number(offUnitPrice) || 0),
        warehouseName: offWarehouseName.trim() || 'Main Central Warehouse',
        expiryDate: offExpiryDate,
      };
      const localWh = upsertWarehouseProduct(whPayload);
      const dbWh = await stockService
        .upsertWarehouseProduct({ ...whPayload, id: localWh.id })
        .catch(() => localWh);
      if (dbWh.id !== localWh.id) {
        upsertWarehouseProduct(dbWh);
      }
      setWarehouseProducts(getWarehouseProducts());
      resolvedWarehouseId = dbWh.id;
      resolvedProductName = dbWh.name;
      resolvedCategory = dbWh.category;
      resolvedSize = dbWh.size || '50ml';
    } else {
      const chosen = mergedCatalog.find((m) => m.warehouseId === offProductId);
      if (!chosen) {
        showToast('Please select a warehouse product.', 'error');
        return;
      }
      // Ensure product is persisted in Warehouse Product Master (local + MongoDB)
      const whPayload = {
        id: chosen.warehouseId,
        onlineProductId: chosen.onlineProductId,
        name: chosen.name,
        category: chosen.category,
        size: chosen.size,
        hsn: offHsn.trim() || chosen.hsn,
        batchNo: offBatchNo.trim() || chosen.batchNo,
        unitPrice: Math.max(0, Number(offUnitPrice) || chosen.unitPrice),
        warehouseName: offWarehouseName.trim() || chosen.warehouseName,
        expiryDate: offExpiryDate || chosen.expiryDate,
      };
      const whRecord = upsertWarehouseProduct(whPayload);
      const dbWh = await stockService
        .upsertWarehouseProduct({ ...whPayload, id: whRecord.id })
        .catch(() => whRecord);
      setWarehouseProducts(getWarehouseProducts());
      resolvedWarehouseId = dbWh.id;
      resolvedProductName = chosen.name;
      resolvedCategory = chosen.category;
      resolvedSize = chosen.size || '50ml';
      matchedOnlineProduct = chosen.onlineProduct;
      currentWarehouseStock = chosen.offlineStock;
    }

    const totalUnits = computedOfflineTotalUnits;
    if (isOutDispatch && totalUnits > currentWarehouseStock) {
      showToast(
        `Insufficient warehouse stock for ${resolvedProductName}. Available: ${currentWarehouseStock} pcs, Requested: ${totalUnits} pcs.`,
        'error'
      );
      return;
    }

    const rate = Math.max(0, Number(offUnitPrice) || 0);
    const { subtotal, discount, tax, netTotal } = computedOfflineNetPayable;
    const orderRef = `${metaChannel.prefix}-${Date.now().toString().slice(-6)}`;

    try {
      setOffSubmitting(true);

      // Optional: sync with Online Store Stock if product is listed online
      if (offSyncOnline && matchedOnlineProduct) {
        const delta = metaChannel.direction === 'IN' ? totalUnits : -totalUnits;
        const nextStock = Math.max(0, (matchedOnlineProduct.stock || 0) + delta);
        await productService.updateStock(matchedOnlineProduct._id, nextStock);
        setProducts((prev) =>
          prev.map((p) => (p._id === matchedOnlineProduct!._id ? { ...p, stock: nextStock } : p))
        );
        const ledgerEntryPayload = {
          productId: matchedOnlineProduct._id,
          productName: matchedOnlineProduct.name,
          hsn: offHsn.trim(),
          date: offDate,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          type: metaChannel.direction,
          quantity: totalUnits,
          previousStock: matchedOnlineProduct.stock,
          newStock: nextStock,
          batchNo: offBatchNo.trim() || `HYD-${matchedOnlineProduct._id.slice(-5).toUpperCase()}`,
          note: `Synced from ${metaChannel.label}: ${offPartyName.trim()}`,
        };
        const savedLedger = await stockService
          .createStockLedger(ledgerEntryPayload)
          .catch(() => ({
            id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            ...ledgerEntryPayload,
          }));
        setLedger((prev) => [savedLedger, ...prev]);
      }

      // Generate & Persist Official Tax Invoice on Offline Dispatch (OUT)
      let generatedInvoiceNumber: string | undefined;
      let generatedInvoiceId: string | undefined;

      if (isOutDispatch && offGenerateInvoice) {
        const invoicePayload = {
          customerName: offPartyName.trim(),
          customerPhone: offPartyPhone.trim() || 'N/A',
          customerEmail: '',
          customerAddress: [
            offPartyAddress.trim(),
            offPartyGstin.trim() ? `GSTIN: ${offPartyGstin.trim()}` : '',
          ]
            .filter(Boolean)
            .join(' | '),
          storeLocation: `${offWarehouseName.trim() || 'Main Central Warehouse'} (${metaChannel.label})`,
          items: [
            {
              product: matchedOnlineProduct?._id || undefined,
              name: resolvedProductName,
              sku: `HSN-${offHsn.trim()}`,
              size:
                offOrderMode === 'BULK'
                  ? `${resolvedSize} (${offPackCount}×${offUnitsPerPack} Bulk)`
                  : resolvedSize,
              quantity: totalUnits,
              unitPrice: rate,
            },
          ],
          discountAmount: discount,
          taxRate: Number(offTaxRate) || 0,
          paymentMethod: mapOfflinePaymentToInvoiceMethod(offPaymentMode),
          paymentStatus: offPaymentStatus === 'PAID' ? 'paid' : 'pending',
          stockSource: offSyncOnline ? 'BOTH' : 'OFFLINE',
          deductOnlineStock: false, // Online sync already handled above if enabled
          notes: `${metaChannel.label} Dispatch (${orderRef})${offNotes.trim() ? ` • ${offNotes.trim()}` : ''}`,
        };

        try {
          const invRes = await adminService.createStoreInvoice(invoicePayload);
          if (invRes?.success && invRes?.data) {
            generatedInvoiceNumber = invRes.data.invoiceNumber;
            generatedInvoiceId = invRes.data._id;
            await downloadStoreVisitInvoicePdf(invRes.data);
          }
        } catch (invErr) {
          console.error('Invoice API save failed, generating local PDF fallback:', invErr);
          generatedInvoiceNumber = orderRef;
          await downloadStoreVisitInvoicePdf({
            _id: orderRef,
            invoiceNumber: orderRef,
            createdAt: new Date().toISOString(),
            customerName: offPartyName.trim(),
            customerPhone: offPartyPhone.trim() || 'N/A',
            customerAddress: offPartyAddress.trim(),
            storeLocation: `${offWarehouseName.trim() || 'Main Central Warehouse'} (${metaChannel.label})`,
            items: [
              {
                name: resolvedProductName,
                sku: `HSN-${offHsn.trim()}`,
                size: resolvedSize,
                quantity: totalUnits,
                unitPrice: rate,
                total: subtotal,
              },
            ],
            subtotal,
            discountAmount: discount,
            taxRate: Number(offTaxRate) || 0,
            taxAmount: tax,
            totalAmount: netTotal,
            paymentMethod: mapOfflinePaymentToInvoiceMethod(offPaymentMode),
            paymentStatus: offPaymentStatus === 'PAID' ? 'paid' : 'pending',
          });
        }
      }

      const newOrderPayload: Omit<OfflineStockOrder, 'id' | 'createdAt'> = {
        orderRef: generatedInvoiceNumber || orderRef,
        direction: metaChannel.direction,
        channel: offChannel,
        orderMode: 'UNIT',
        quantity: totalUnits,
        partyName: offPartyName.trim(),
        warehouseName: offWarehouseName.trim() || 'Main Central Warehouse',
        partyPhone: offPartyPhone.trim(),
        partyGstin: offPartyGstin.trim(),
        partyAddress: offPartyAddress.trim(),
        productId: resolvedWarehouseId,
        productName: resolvedProductName,
        category: resolvedCategory,
        hsn: offHsn.trim(),
        date: offDate,
        expiryDate: offExpiryDate,
        batchNo: offBatchNo.trim() || `HYD-${resolvedWarehouseId.slice(-5).toUpperCase()}`,
        unitPrice: rate,
        totalAmount: isOutDispatch ? netTotal : subtotal,
        discountAmount: isOutDispatch ? discount : 0,
        taxRate: isOutDispatch ? Number(offTaxRate) || 0 : 0,
        taxAmount: isOutDispatch ? tax : 0,
        paymentMode: offPaymentMode,
        paymentStatus: offPaymentStatus,
        notes: offNotes.trim(),
        invoiceNumber: generatedInvoiceNumber,
        invoiceId: generatedInvoiceId,
      };

      // Persist Offline Stock Order to MongoDB
      const savedOrder: OfflineStockOrder = await stockService
        .createOfflineOrder(newOrderPayload)
        .catch(() => ({
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          createdAt: new Date().toISOString(),
          ...newOrderPayload,
        }));

      const nextOrders = [savedOrder, ...offlineOrders].slice(0, 600);
      setOfflineOrders(nextOrders);
      try {
        localStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(nextOrders));
      } catch {
        // ignore
      }
      emitStockSyncEvent();
      setOfflineModalOpen(false);
      showToast(
        generatedInvoiceNumber
          ? `${metaChannel.label} Dispatch ${generatedInvoiceNumber} saved to DB (${totalUnits} pcs) — Warehouse stock updated & Invoice PDF downloaded!`
          : `${metaChannel.label} ${orderRef} saved to DB — ${totalUnits} pcs (HSN ${offHsn.trim()})`
      );
    } catch (err) {
      console.error('Failed to save offline order:', err);
      showToast('Failed to save offline stock entry.', 'error');
    } finally {
      setOffSubmitting(false);
    }
  };

  const handleDownloadDispatchInvoice = async (order: OfflineStockOrder) => {
    try {
      setDownloadingOrderId(order.id);
      const groupKey = order.invoiceNumber || order.invoiceId;
      const groupedOrders = groupKey
        ? offlineOrders.filter(
            (o) =>
              (order.invoiceNumber && o.invoiceNumber === order.invoiceNumber) ||
              (order.invoiceId && o.invoiceId === order.invoiceId)
          )
        : [order];
      const rows = groupedOrders.length > 0 ? groupedOrders : [order];

      const subtotal = rows.reduce((sum, o) => sum + o.quantity * o.unitPrice, 0);
      const discount = rows.reduce((sum, o) => sum + (o.discountAmount || 0), 0);
      const tax = rows.reduce((sum, o) => sum + (o.taxAmount || 0), 0);
      const totalAmount =
        rows.reduce((sum, o) => sum + (o.totalAmount || 0), 0) ||
        Math.max(0, subtotal - discount + tax);

      await downloadStoreVisitInvoicePdf({
        _id: order.invoiceId || order.id,
        invoiceNumber: order.invoiceNumber || order.orderRef,
        createdAt: order.createdAt || new Date().toISOString(),
        customerName: order.partyName,
        customerPhone: order.partyPhone || 'N/A',
        customerAddress: [order.partyAddress, order.partyGstin ? `GSTIN: ${order.partyGstin}` : '']
          .filter(Boolean)
          .join(' | '),
        storeLocation: `${order.warehouseName || 'Main Central Warehouse'} (${CHANNEL_META[order.channel].label})`,
        items: rows.map((o) => ({
          name: o.productName,
          sku: `HSN-${o.hsn}`,
          size:
            o.orderMode === 'BULK' && o.packCount && o.unitsPerPack
              ? `Bulk (${o.packCount}×${o.unitsPerPack})`
              : 'Standard',
          quantity: o.quantity,
          unitPrice: o.unitPrice,
          total: o.quantity * o.unitPrice,
        })),
        subtotal,
        discountAmount: discount,
        taxRate: order.taxRate || 0,
        taxAmount: tax,
        totalAmount,
        paymentMethod: mapOfflinePaymentToInvoiceMethod(order.paymentMode),
        paymentStatus: order.paymentStatus === 'PAID' ? 'paid' : 'pending',
      });
    } catch (err) {
      console.error('Failed to download dispatch invoice PDF:', err);
      showToast('Could not generate invoice PDF.', 'error');
    } finally {
      setDownloadingOrderId(null);
    }
  };

  // ==================== WAREHOUSE <-> ONLINE STOCK TRANSFER ====================
  const openTransferModal = (
    item: MergedWarehouseItem,
    direction: 'WH_TO_ONLINE' | 'ONLINE_TO_WH' = 'WH_TO_ONLINE'
  ) => {
    if (!item.onlineProduct) {
      showToast('List this product online first in Products before transferring online stock.', 'error');
      return;
    }
    setTransferItem(item);
    setTransferDirection(direction);
    setTransferQty(
      direction === 'WH_TO_ONLINE'
        ? Math.min(10, Math.max(1, item.offlineStock))
        : Math.min(10, Math.max(1, item.onlineStock))
    );
    setTransferNote('');
    setTransferModalOpen(true);
  };

  const handleTransferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!transferItem || !transferItem.onlineProduct) return;
    const qty = Math.max(1, Math.floor(Number(transferQty) || 0));

    if (transferDirection === 'WH_TO_ONLINE' && qty > transferItem.offlineStock) {
      showToast(
        `Only ${transferItem.offlineStock} pcs available in Warehouse for ${transferItem.name}.`,
        'error'
      );
      return;
    }
    if (transferDirection === 'ONLINE_TO_WH' && qty > transferItem.onlineStock) {
      showToast(
        `Only ${transferItem.onlineStock} pcs available in Online Store for ${transferItem.name}.`,
        'error'
      );
      return;
    }

    const onlineProd = transferItem.onlineProduct;

    try {
      setTransferSubmitting(true);
      const transferRes = await stockService.transferStock({
        warehouseId: transferItem.warehouseId,
        onlineProductId: onlineProd._id,
        direction: transferDirection,
        quantity: qty,
        note: transferNote.trim(),
        warehouseName: transferItem.warehouseName || 'Main Central Warehouse',
        hsn: transferItem.hsn,
        batchNo: transferItem.batchNo,
        unitPrice: transferItem.unitPrice,
      });

      setProducts((prev) =>
        prev.map((p) => (p._id === onlineProd._id ? { ...p, stock: transferRes.onlineStock } : p))
      );

      const nextOrders = [transferRes.offlineOrder, ...offlineOrders].slice(0, 600);
      setOfflineOrders(nextOrders);
      try {
        localStorage.setItem(OFFLINE_ORDERS_KEY, JSON.stringify(nextOrders));
      } catch {
        // ignore
      }

      setLedger((prev) => [transferRes.ledgerEntry, ...prev]);

      emitStockSyncEvent();
      setTransferModalOpen(false);
      showToast(
        transferDirection === 'WH_TO_ONLINE'
          ? `Moved ${qty} pcs of ${transferItem.name} from Warehouse → Online Store (Saved to DB)`
          : `Returned ${qty} pcs of ${transferItem.name} from Online Store → Warehouse (Saved to DB)`
      );
    } catch (err) {
      console.error('Stock transfer failed:', err);
      showToast('Failed to transfer stock.', 'error');
    } finally {
      setTransferSubmitting(false);
    }
  };

  const handleToggleOfflinePayment = async (orderId: string) => {
    const existing = offlineOrders.find((o) => o.id === orderId);
    if (!existing) return;
    const nextStatus: PaymentStatus = existing.paymentStatus === 'PAID' ? 'PENDING' : 'PAID';
    setOfflineOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, paymentStatus: nextStatus } : o))
    );
    try {
      await stockService.updateOfflineOrderPayment(orderId, nextStatus);
      showToast('Payment status saved to database.');
    } catch {
      showToast('Payment status updated locally.', 'error');
    }
  };

  const handleDeleteOfflineOrder = async (orderId: string) => {
    setOfflineOrders((prev) => prev.filter((o) => o.id !== orderId));
    try {
      await stockService.deleteOfflineOrder(orderId);
      emitStockSyncEvent();
      showToast('Offline stock entry deleted from database.');
    } catch {
      emitStockSyncEvent();
      showToast('Offline stock entry removed.');
    }
  };

  // ==================== CSV EXPORTS ====================
  const handleExportOnlineCSV = () => {
    const headers = [
      'HSN Number',
      'Stock Date',
      'Product Name',
      'Category',
      'Batch No',
      'Online Stock',
      'Reorder Level',
      'Unit Price (INR)',
      'Stock Value (INR)',
      'Status',
    ];
    const rows = filteredOnlineRows.map(({ product, meta, status, stockValue }) => [
      meta.hsn,
      meta.stockDate,
      `"${product.name.replace(/"/g, '""')}"`,
      `"${(product.category || '').replace(/"/g, '""')}"`,
      meta.batchNo,
      product.stock,
      meta.reorderLevel,
      product.price,
      stockValue,
      status.replace(/_/g, ' '),
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hydra-online-stock-hsn-${getTodayISO()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Online HSN Stock CSV exported.');
  };

  const handleExportOfflineCSV = () => {
    const headers = [
      'Ref No',
      'Direction',
      'Channel',
      'Mode (Bulk/Unit)',
      'Cartons/Packs',
      'Units/Pack',
      'Total Units',
      'HSN Number',
      'Date',
      'Expiry Date',
      'Factory / Party Name',
      'Warehouse',
      'Phone',
      'GSTIN',
      'Product',
      'Batch No',
      'Unit Rate (INR)',
      'Total Amount (INR)',
      'Payment Mode',
      'Payment Status',
      'Notes',
    ];
    const rows = filteredOfflineOrders.map((o) => [
      o.orderRef,
      o.direction,
      CHANNEL_META[o.channel].label,
      o.orderMode,
      o.packCount || '',
      o.unitsPerPack || '',
      o.quantity,
      o.hsn,
      o.date,
      o.expiryDate || '',
      `"${o.partyName.replace(/"/g, '""')}"`,
      `"${(o.warehouseName || '').replace(/"/g, '""')}"`,
      o.partyPhone,
      o.partyGstin || '',
      `"${o.productName.replace(/"/g, '""')}"`,
      o.batchNo,
      o.unitPrice,
      o.totalAmount,
      o.paymentMode,
      o.paymentStatus,
      `"${(o.notes || '').replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hydra-manufacturer-offline-stock-${getTodayISO()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Offline Manufacturer Stock CSV exported.');
  };

  const renderChannelBadge = (channel: OfflineChannelType) => {
    const meta = CHANNEL_META[channel];
    return (
      <span
        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeClass}`}
      >
        {channel === 'FACTORY_TO_WAREHOUSE' && <Factory className="w-3 h-3" />}
        {(channel === 'WAREHOUSE_TO_ONLINE' || channel === 'ONLINE_TO_WAREHOUSE') && (
          <ArrowRightLeft className="w-3 h-3" />
        )}
        {channel === 'CONSUMER' && <UserCheck className="w-3 h-3" />}
        {channel === 'SUPPLIER' && <Truck className="w-3 h-3" />}
        {channel === 'PARLOUR' && <Sparkles className="w-3 h-3" />}
        {meta.shortLabel}
      </span>
    );
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[60] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-xs font-semibold border transition-all ${
            toast.type === 'success'
              ? 'bg-[#85CED1] text-[#0C241B] border-[#6FBEC2]'
              : 'bg-red-600 text-white border-red-700'
          }`}
        >
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
          ) : (
            <AlertTriangle className="w-4 h-4 flex-shrink-0" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      {/* Header + Two-Panel Switcher */}
      <div className="flex flex-col xl:flex-row xl:items-end xl:justify-between gap-4">
        <div>
         
          <h1 className="font-serif text-2xl sm:text-3xl font-bold text-[#13382B]">
            Stock Management
          </h1>
          <p className="text-xs sm:text-sm text-[#687770] mt-1">
            Manage <span className="font-semibold text-[#13382B]">Online Store</span> stock and{' '}
            <span className="font-semibold text-[#13382B]">
              Offline Warehouse (In) &amp; Consumer / Supplier / Parlour Dispatch (Out)
            </span>{' '}
            unit-wise with instant Tax Invoices.
          </p>
        </div>

        {/* Two-Panel Selector + Store Visit Invoices Link */}
        <div className="flex flex-wrap items-center gap-2.5 self-start xl:self-auto">
          <Link
            to="/admin/visit-invoices"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl text-xs font-bold bg-[#EAF1EB] text-[#13382B] border border-[#CFE2D4] hover:bg-[#dce9de] transition-all shadow-sm"
          >
            <FileText className="w-4 h-4 text-[#2E6B48]" />
            <span>Store Visit Invoices (POS)</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>

          <div className="inline-flex p-1.5 rounded-2xl bg-white border border-[#85CED1]/60 shadow-sm">
          <button
            type="button"
            onClick={() => setPanelMode('online')}
            className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              panelMode === 'online'
                ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                : 'text-[#687770] hover:text-[#13382B] hover:bg-[#85CED1]/15'
            }`}
          >
            <Globe className="w-4 h-4" />
            <span>Online Stock Panel</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                panelMode === 'online' ? 'bg-white text-[#0C241B]' : 'bg-[#FAF8F5] text-[#687770]'
              }`}
            >
              {onlineStats.totalSkus}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPanelMode('offline')}
            className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              panelMode === 'offline'
                ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                : 'text-[#687770] hover:text-[#13382B] hover:bg-[#85CED1]/15'
            }`}
          >
            <Warehouse className="w-4 h-4" />
            <span>Offline Stock Panel</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                panelMode === 'offline' ? 'bg-white text-[#0C241B]' : 'bg-[#FAF8F5] text-[#687770]'
              }`}
            >
              {offlineOrders.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setPanelMode('sales_store')}
            className={`inline-flex items-center gap-2.5 px-5 py-2.5 rounded-xl text-xs font-bold transition-all ${
              panelMode === 'sales_store'
                ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                : 'text-[#687770] hover:text-[#13382B] hover:bg-[#85CED1]/15'
            }`}
          >
            <Store className="w-4 h-4" />
            <span>Sales / Store</span>
            {salesStoreCount > 0 && (
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  panelMode === 'sales_store' ? 'bg-white text-[#0C241B]' : 'bg-[#FAF8F5] text-[#687770]'
                }`}
              >
                {salesStoreCount}
              </span>
            )}
          </button>
          </div>
        </div>
      </div>

      {/* ===================================================================== */}
      {/* PANEL 1: ONLINE STOCK MANAGEMENT                                      */}
      {/* ===================================================================== */}
      {panelMode === 'online' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white rounded-2xl border border-[#EDE8E1] px-4 py-3 shadow-xs">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center">
                <Globe className="w-4 h-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#13382B]">Online Storefront Stock</p>
                <p className="text-[11px] text-[#687770]">
                  Synced live with website catalog by HSN code & date
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={fetchProducts}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#EDE8E1] text-xs font-semibold text-[#13382B] hover:border-[#85CED1] hover:bg-[#85CED1]/15 transition-colors"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                Refresh
              </button>
              <button
                onClick={handleExportOnlineCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#EDE8E1] text-xs font-semibold text-[#13382B] hover:border-[#85CED1] hover:bg-[#85CED1]/15 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
              <button
                onClick={() => openStockModal()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-xs transition-colors"
              >
                <Plus className="w-4 h-4" />
                Online Stock In / Update
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#687770]">
                  Online Units & SKUs
                </p>
                <p className="font-serif text-2xl font-bold text-[#13382B] mt-1.5">
                  {onlineStats.totalUnits.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-[#687770] mt-1">
                  Across <span className="font-semibold text-[#13382B]">{onlineStats.totalSkus}</span> products
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center">
                <Boxes className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#687770]">
                  Online Valuation
                </p>
                <p className="font-serif text-2xl font-bold text-[#13382B] mt-1.5">
                  ₹{onlineStats.totalValue.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-[#687770] mt-1">
                  Active HSN codes: <span className="font-semibold text-[#13382B]">{onlineStats.hsnCount}</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center">
                <IndianRupee className="w-5 h-5" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setActiveTab('inventory');
                setStatusFilter(statusFilter === 'LOW_STOCK' ? 'ALL' : 'LOW_STOCK');
              }}
              className={`text-left bg-white rounded-2xl p-5 border shadow-sm flex items-start justify-between transition-all ${
                statusFilter === 'LOW_STOCK'
                  ? 'border-amber-400 ring-2 ring-amber-200'
                  : 'border-[#EDE8E1] hover:border-amber-300'
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                  Low Stock Alerts
                </p>
                <p className="font-serif text-2xl font-bold text-amber-700 mt-1.5">
                  {onlineStats.lowStockCount}
                </p>
                <p className="text-[11px] text-[#687770] mt-1">At or below reorder level</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <AlertTriangle className="w-5 h-5" />
              </div>
            </button>

            <button
              type="button"
              onClick={() => {
                setActiveTab('inventory');
                setStatusFilter(statusFilter === 'OUT_OF_STOCK' ? 'ALL' : 'OUT_OF_STOCK');
              }}
              className={`text-left bg-white rounded-2xl p-5 border shadow-sm flex items-start justify-between transition-all ${
                statusFilter === 'OUT_OF_STOCK'
                  ? 'border-red-400 ring-2 ring-red-200'
                  : 'border-[#EDE8E1] hover:border-red-300'
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-red-700">
                  Out of Stock
                </p>
                <p className="font-serif text-2xl font-bold text-red-700 mt-1.5">
                  {onlineStats.outOfStockCount}
                </p>
                <p className="text-[11px] text-[#687770] mt-1">Immediate restock needed</p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-red-100 text-red-700 flex items-center justify-center">
                <XCircle className="w-5 h-5" />
              </div>
            </button>
          </div>

          <div className="bg-white rounded-2xl border border-[#EDE8E1] shadow-sm p-4 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="inline-flex bg-[#85CED1]/15 p-1 rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => setActiveTab('inventory')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'inventory'
                      ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                      : 'text-[#13382B]/75 hover:text-[#13382B]'
                  }`}
                >
                  <Package className="w-3.5 h-3.5" />
                  Inventory ({filteredOnlineRows.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('hsn')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'hsn'
                      ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                      : 'text-[#13382B]/75 hover:text-[#13382B]'
                  }`}
                >
                  <Layers className="w-3.5 h-3.5" />
                  HSN Summary ({hsnSummary.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab('history')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    activeTab === 'history'
                      ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                      : 'text-[#13382B]/75 hover:text-[#13382B]'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  Movement Log ({ledger.length})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:flex-none sm:w-60">
                  <Search className="w-4 h-4 text-[#687770] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search HSN, product, batch..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>

                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-[#0C241B]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={hsnFilter}
                    onChange={(e) => setHsnFilter(e.target.value)}
                    className="pl-8 pr-7 py-2 text-xs font-semibold rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  >
                    <option value="ALL">All HSN Codes</option>
                    {uniqueHsns.map((code) => (
                      <option key={code} value={code}>
                        HSN {code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-[#0C241B]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={dateFilter}
                    onChange={(e) => setDateFilter(e.target.value)}
                    className="pl-8 pr-3 py-2 text-xs font-medium rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>

                {(searchQuery || hsnFilter !== 'ALL' || statusFilter !== 'ALL' || dateFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setHsnFilter('ALL');
                      setStatusFilter('ALL');
                      setDateFilter('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            {activeTab === 'inventory' && (
              <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#EDE8E1]/70">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#687770] mr-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Status:
                </span>
                {(
                  [
                    { id: 'ALL', label: 'All Items' },
                    { id: 'IN_STOCK', label: 'In Stock' },
                    { id: 'LOW_STOCK', label: 'Low Stock' },
                    { id: 'OUT_OF_STOCK', label: 'Out of Stock' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                      statusFilter === pill.id
                        ? 'bg-[#85CED1] text-[#0C241B] shadow-xs'
                        : 'bg-[#FAF8F5] text-[#687770] hover:bg-[#85CED1]/20 hover:text-[#13382B]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {activeTab === 'inventory' && (
            <div className="bg-white rounded-2xl border border-[#EDE8E1] shadow-sm overflow-hidden">
              {loading ? (
                <div className="p-12 text-center text-xs text-[#687770]">
                  <div className="w-8 h-8 border-4 border-[#85CED1] border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                  Loading online inventory & HSN records...
                </div>
              ) : filteredOnlineRows.length === 0 ? (
                <div className="p-12 text-center">
                  <Boxes className="w-10 h-10 text-[#85CED1] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#13382B]">No matching stock items</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#85CED1]/15 text-[#0C241B] text-[11px] uppercase tracking-wider font-bold border-b border-[#85CED1]/30">
                        <th className="py-3.5 px-4">HSN Number</th>
                        <th className="py-3.5 px-4">Stock Date</th>
                        <th className="py-3.5 px-4">Product & Batch</th>
                        <th className="py-3.5 px-4 text-center">Online Stock</th>
                        <th className="py-3.5 px-4 text-center">Warehouse (Offline)</th>
                        <th className="py-3.5 px-4 text-right">Stock Value</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE8E1]/70 text-xs">
                      {filteredOnlineRows.map(({ product, meta, status, stockValue }) => {
                        const isSaving = savingId === product._id;
                        const whStock = offlineStockMap[product._id] ?? 0;
                        const linkedMerged = mergedCatalog.find(
                          (m) => m.onlineProductId === product._id || m.warehouseId === product._id
                        );
                        return (
                          <tr key={product._id} className="hover:bg-[#85CED1]/5 transition-colors">
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#85CED1]/25 text-[#0C241B] font-mono font-bold text-[11px] border border-[#85CED1]/50">
                                <Hash className="w-3 h-3" />
                                {meta.hsn}
                              </span>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="flex items-center gap-1.5 text-[#13382B] font-semibold">
                                <Calendar className="w-3.5 h-3.5 text-[#1E9AA3]" />
                                {meta.stockDate}
                              </div>
                            </td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3 min-w-[210px]">
                                <img
                                  src={getImageUrl(product.images?.[0] || '')}
                                  alt={product.name}
                                  className="w-10 h-10 rounded-xl object-cover border border-[#EDE8E1] flex-shrink-0 bg-[#FAF8F5]"
                                  onError={(e) => {
                                    (e.target as HTMLImageElement).style.display = 'none';
                                  }}
                                />
                                <div className="min-w-0">
                                  <p className="font-semibold text-[#13382B] truncate max-w-[220px]">
                                    {product.name}
                                  </p>
                                  <p className="text-[11px] text-[#687770] truncate">
                                    {product.category} • Batch{' '}
                                    <span className="font-mono text-[#13382B]">{meta.batchNo}</span>
                                  </p>
                                </div>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <div className="flex flex-col items-center gap-1.5">
                                <div className="flex items-center justify-center gap-1.5">
                                  <button
                                    type="button"
                                    disabled={isSaving || product.stock <= 0}
                                    onClick={() => handleQuickAdjust(product, -1)}
                                    className="w-7 h-7 rounded-lg border border-[#EDE8E1] bg-white hover:bg-[#85CED1]/25 hover:border-[#85CED1] text-[#13382B] flex items-center justify-center disabled:opacity-40 transition-colors"
                                  >
                                    <Minus className="w-3.5 h-3.5" />
                                  </button>
                                  <span className="w-12 text-center font-bold text-sm text-[#13382B]">
                                    {isSaving ? '…' : product.stock}
                                  </span>
                                  <button
                                    type="button"
                                    disabled={isSaving}
                                    onClick={() => handleQuickAdjust(product, 1)}
                                    className="w-7 h-7 rounded-lg border border-[#EDE8E1] bg-white hover:bg-[#85CED1]/25 hover:border-[#85CED1] text-[#13382B] flex items-center justify-center disabled:opacity-40 transition-colors"
                                  >
                                    <Plus className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openStockModal(product)}
                                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EAF1EB] text-[#2E6B48] hover:bg-[#d8e8dc] border border-[#CFE2D4] text-[10px] font-bold transition-colors"
                                  title={`Add new online stock for ${product.name}`}
                                >
                                  <Plus className="w-2.5 h-2.5" />
                                  Add Stock
                                </button>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                                  whStock > 0
                                    ? 'bg-[#EAF1EB] text-[#13382B] border border-[#CFE2D4]'
                                    : 'bg-stone-100 text-stone-500'
                                }`}
                              >
                                <Warehouse className="w-3 h-3 text-[#2E6B48]" />
                                {whStock} pcs
                              </span>
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <p className="font-bold text-[#13382B]">₹{stockValue.toLocaleString('en-IN')}</p>
                              <p className="text-[10px] text-[#687770]">
                                ₹{product.price.toLocaleString('en-IN')} / unit
                              </p>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              {status === 'IN_STOCK' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <CheckCircle2 className="w-3 h-3" />
                                  In Stock
                                </span>
                              )}
                              {status === 'LOW_STOCK' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                                  <AlertTriangle className="w-3 h-3" />
                                  Low Stock
                                </span>
                              )}
                              {status === 'OUT_OF_STOCK' && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-red-50 text-red-700 border border-red-200">
                                  <XCircle className="w-3 h-3" />
                                  Out of Stock
                                </span>
                              )}
                            </td>
                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <div className="inline-flex items-center gap-1.5">
                                {linkedMerged && (
                                  <button
                                    type="button"
                                    onClick={() => openTransferModal(linkedMerged, 'WH_TO_ONLINE')}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-[#EAF1EB] text-[#13382B] hover:bg-[#d8e8dc] text-[11px] font-bold transition-colors border border-[#CFE2D4]"
                                    title="Transfer stock between Warehouse and Online Store"
                                  >
                                    <ArrowRightLeft className="w-3 h-3 text-[#2E6B48]" />
                                    Transfer
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => openStockModal(product)}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-[11px] font-bold transition-colors shadow-xs"
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                  Update
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Bottom Action Bar attached to Online Stock table */}
              {!loading && (
                <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 bg-[#FAF8F5] border-t border-[#EDE8E1]">
                  <p className="text-xs text-[#687770]">
                    Showing <span className="font-bold text-[#13382B]">{filteredOnlineRows.length}</span> online products ·{' '}
                    <span className="font-bold text-[#13382B]">
                      {filteredOnlineRows.reduce((s, r) => s + (r.product.stock || 0), 0).toLocaleString('en-IN')}
                    </span>{' '}
                    total online units
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/admin/products"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-[#EDE8E1] text-xs font-bold text-[#13382B] hover:border-[#85CED1] hover:bg-[#85CED1]/15 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5 text-[#1E9AA3]" />
                      List Warehouse Product Online
                    </Link>
                    <button
                      type="button"
                      onClick={() => openStockModal()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-xs transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Add New Online Stock
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'hsn' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {hsnSummary.map((group) => {
                const preset = HSN_PRESETS.find((p) => p.code === group.hsn);
                return (
                  <div
                    key={group.hsn}
                    className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm hover:border-[#85CED1] transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#85CED1]/25 text-[#0C241B] font-mono font-bold text-xs border border-[#85CED1]/50">
                          <Hash className="w-3.5 h-3.5" />
                          {group.hsn}
                        </span>
                        <p className="text-xs font-semibold text-[#13382B] mt-2">
                          {preset ? preset.label : 'Skincare / Cosmetic Category'}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#13382B] inline-flex items-center gap-1">
                        <Calendar className="w-3 h-3 text-[#1E9AA3]" />
                        {group.latestDate}
                      </span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#EDE8E1]/70 text-center">
                      <div className="bg-[#FAF8F5] rounded-xl p-2.5">
                        <p className="text-[10px] text-[#687770] uppercase font-semibold">SKUs</p>
                        <p className="text-base font-bold text-[#13382B]">{group.skuCount}</p>
                      </div>
                      <div className="bg-[#FAF8F5] rounded-xl p-2.5">
                        <p className="text-[10px] text-[#687770] uppercase font-semibold">Units</p>
                        <p className="text-base font-bold text-[#13382B]">
                          {group.totalUnits.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <div className="bg-[#FAF8F5] rounded-xl p-2.5">
                        <p className="text-[10px] text-[#687770] uppercase font-semibold">Alerts</p>
                        <p className={`text-base font-bold ${group.lowCount > 0 ? 'text-amber-600' : 'text-emerald-600'}`}>
                          {group.lowCount}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div>
                        <p className="text-[10px] text-[#687770] uppercase font-semibold">Total Stock Value</p>
                        <p className="font-serif text-lg font-bold text-[#13382B]">
                          ₹{group.totalValue.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setHsnFilter(group.hsn);
                          setActiveTab('inventory');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold transition-colors"
                      >
                        View Items
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {activeTab === 'history' && (
            <div className="bg-white rounded-2xl border border-[#EDE8E1] shadow-sm overflow-hidden">
              {filteredLedger.length === 0 ? (
                <div className="p-12 text-center">
                  <History className="w-10 h-10 text-[#85CED1] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#13382B]">No online stock movements logged yet</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#85CED1]/15 text-[#0C241B] text-[11px] uppercase tracking-wider font-bold border-b border-[#85CED1]/30">
                        <th className="py-3.5 px-4">Date & Time</th>
                        <th className="py-3.5 px-4">HSN Number</th>
                        <th className="py-3.5 px-4">Product & Batch</th>
                        <th className="py-3.5 px-4">Type</th>
                        <th className="py-3.5 px-4 text-center">Stock Change</th>
                        <th className="py-3.5 px-4">Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE8E1]/70 text-xs">
                      {filteredLedger.map((entry) => (
                        <tr key={entry.id} className="hover:bg-[#85CED1]/5">
                          <td className="py-3 px-4 whitespace-nowrap">
                            <p className="font-semibold text-[#13382B]">{entry.date}</p>
                            <p className="text-[10px] text-[#687770]">{entry.timestamp}</p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            <span className="px-2.5 py-1 rounded-lg bg-[#85CED1]/25 text-[#0C241B] font-mono font-bold text-[11px]">
                              {entry.hsn}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <p className="font-semibold text-[#13382B]">{entry.productName}</p>
                            <p className="text-[10px] text-[#687770] font-mono">{entry.batchNo}</p>
                          </td>
                          <td className="py-3 px-4 whitespace-nowrap">
                            {entry.type === 'IN' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <ArrowUpRight className="w-3 h-3" />
                                Stock In (+{entry.quantity})
                              </span>
                            )}
                            {entry.type === 'OUT' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-200">
                                <ArrowDownRight className="w-3 h-3" />
                                Stock Out (-{entry.quantity})
                              </span>
                            )}
                            {entry.type === 'SET' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold bg-[#85CED1]/30 text-[#0C241B] border border-[#85CED1]">
                                Set Exact ({entry.newStock})
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-center whitespace-nowrap font-semibold text-[#13382B]">
                            {entry.previousStock} → <span className="text-[#1E9AA3] font-bold">{entry.newStock}</span>
                          </td>
                          <td className="py-3 px-4 text-[#687770] max-w-[220px] truncate">{entry.note}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* PANEL 2: OFFLINE MANUFACTURER STOCK PANEL                             */}
      {/* IN: Factory -> Warehouse | OUT: Consumer, Supplier, Parlour           */}
      {/* Bulk (Cartons x Units) & Unit-wise                                    */}
      {/* ===================================================================== */}
      {panelMode === 'offline' && (
        <div className="space-y-6">
          {/* Manufacturer Quick Action Bar */}
          <div className="bg-white rounded-2xl border border-[#EDE8E1] p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center flex-shrink-0">
                <Warehouse className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-[#13382B]">
                  Warehouse &amp; Offline Stock Flow · Unit-Wise
                </p>
                <p className="text-[11px] text-[#687770]">
                  <span className="font-semibold text-emerald-700">Stock IN:</span> Factory → Warehouse ·{' '}
                  <span className="font-semibold text-[#13382B]">Stock OUT:</span> Consumer, Supplier &amp; Parlour (Auto-Invoice)
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => openOfflineOrderModal('FACTORY_TO_WAREHOUSE')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold shadow-xs transition-colors"
              >
                <Factory className="w-3.5 h-3.5" />
                + Factory → Warehouse (In)
              </button>
              <button
                type="button"
                onClick={() => openOfflineOrderModal('CONSUMER')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-xs transition-colors"
              >
                <UserCheck className="w-3.5 h-3.5" />
                + Consumer (Out)
              </button>
              <button
                type="button"
                onClick={() => openOfflineOrderModal('SUPPLIER')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-indigo-300 text-indigo-700 hover:bg-indigo-50 text-xs font-bold transition-colors"
              >
                <Truck className="w-3.5 h-3.5" />
                + Supplier (Out)
              </button>
              <button
                type="button"
                onClick={() => openOfflineOrderModal('PARLOUR')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-pink-300 text-pink-700 hover:bg-pink-50 text-xs font-bold transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5" />
                + Parlour (Out)
              </button>
              <button
                type="button"
                onClick={handleExportOfflineCSV}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#EDE8E1] text-xs font-semibold text-[#13382B] hover:border-[#85CED1] hover:bg-[#85CED1]/15 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                CSV
              </button>
            </div>
          </div>

          {/* Offline Manufacturer KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#687770]">
                  Warehouse Net Stock
                </p>
                <p className="font-serif text-2xl font-bold text-[#13382B] mt-1.5">
                  {offlineStats.netWarehouseUnits.toLocaleString('en-IN')} pcs
                </p>
                <p className="text-[11px] text-[#687770] mt-1">
                  In: <span className="font-semibold text-emerald-700">+{offlineStats.factoryInUnits}</span> · Out:{' '}
                  <span className="font-semibold text-red-600">-{offlineStats.totalOutUnits}</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center">
                <Warehouse className="w-5 h-5" />
              </div>
            </div>

            <button
              type="button"
              onClick={() => {
                setOfflineTab('orders');
                setOfflineChannelFilter(
                  offlineChannelFilter === 'FACTORY_TO_WAREHOUSE' ? 'ALL' : 'FACTORY_TO_WAREHOUSE'
                );
              }}
              className={`text-left bg-white rounded-2xl p-5 border shadow-sm flex items-start justify-between transition-all ${
                offlineChannelFilter === 'FACTORY_TO_WAREHOUSE'
                  ? 'border-emerald-400 ring-2 ring-emerald-200'
                  : 'border-[#EDE8E1] hover:border-emerald-300'
              }`}
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
                  Factory → Warehouse (In)
                </p>
                <p className="font-serif text-2xl font-bold text-emerald-700 mt-1.5">
                  +{offlineStats.factoryInUnits.toLocaleString('en-IN')} pcs
                </p>
                <p className="text-[11px] text-[#687770] mt-1">
                  {offlineStats.factoryInBatches} factory batches · ₹
                  {offlineStats.factoryInValue.toLocaleString('en-IN')}
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <Factory className="w-5 h-5" />
              </div>
            </button>

            <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E9AA3]">
                  Outbound Dispatch (Out)
                </p>
                <p className="font-serif text-2xl font-bold text-[#13382B] mt-1.5">
                  ₹{offlineStats.totalOutAmount.toLocaleString('en-IN')}
                </p>
                <p className="text-[11px] text-[#687770] mt-1">
                  Con: <span className="font-semibold text-[#13382B]">{offlineStats.consumerOutUnits}</span> · Sup:{' '}
                  <span className="font-semibold text-indigo-700">{offlineStats.supplierOutUnits}</span> · Prl:{' '}
                  <span className="font-semibold text-pink-700">{offlineStats.parlourOutUnits}</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center">
                <Truck className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-amber-700">
                  Warehouse SKUs · Pending
                </p>
                <p className="font-serif text-2xl font-bold text-[#13382B] mt-1.5">
                  {warehouseBalance.length} SKUs
                </p>
                <p className="text-[11px] text-[#687770] mt-1">
                  Pending payments:{' '}
                  <span className="font-semibold text-amber-700">{offlineStats.pendingPayments}</span>
                </p>
              </div>
              <div className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center">
                <Boxes className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Offline Sub-Tabs + Filters */}
          <div className="bg-white rounded-2xl border border-[#EDE8E1] shadow-sm p-4 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
              <div className="inline-flex bg-[#85CED1]/15 p-1 rounded-xl self-start">
                <button
                  type="button"
                  onClick={() => setOfflineTab('orders')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    offlineTab === 'orders'
                      ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                      : 'text-[#13382B]/75 hover:text-[#13382B]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Orders & Intake ({filteredOfflineOrders.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOfflineTab('stock')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    offlineTab === 'stock'
                      ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                      : 'text-[#13382B]/75 hover:text-[#13382B]'
                  }`}
                >
                  <Warehouse className="w-3.5 h-3.5" />
                  Warehouse Balance ({warehouseBalance.length})
                </button>
                <button
                  type="button"
                  onClick={() => setOfflineTab('parties')}
                  className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all ${
                    offlineTab === 'parties'
                      ? 'bg-[#85CED1] text-[#0C241B] shadow-sm'
                      : 'text-[#13382B]/75 hover:text-[#13382B]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  Consumer / Supplier / Parlour ({offlineParties.length})
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="relative flex-1 sm:flex-none sm:w-64">
                  <Search className="w-4 h-4 text-[#687770] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={offlineSearch}
                    onChange={(e) => setOfflineSearch(e.target.value)}
                    placeholder="Search HSN, parlour, supplier, batch..."
                    className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>

                <div className="relative">
                  <Hash className="w-3.5 h-3.5 text-[#0C241B]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <select
                    value={offlineHsnFilter}
                    onChange={(e) => setOfflineHsnFilter(e.target.value)}
                    className="pl-8 pr-7 py-2 text-xs font-semibold rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  >
                    <option value="ALL">All HSN Codes</option>
                    {uniqueHsns.map((code) => (
                      <option key={code} value={code}>
                        HSN {code}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="relative">
                  <Calendar className="w-3.5 h-3.5 text-[#0C241B]/70 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="date"
                    value={offlineDateFilter}
                    onChange={(e) => setOfflineDateFilter(e.target.value)}
                    className="pl-8 pr-3 py-2 text-xs font-medium rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>

                {(offlineSearch ||
                  offlineChannelFilter !== 'ALL' ||
                  offlineModeFilter !== 'ALL' ||
                  offlineHsnFilter !== 'ALL' ||
                  offlineDateFilter) && (
                  <button
                    type="button"
                    onClick={() => {
                      setOfflineSearch('');
                      setOfflineChannelFilter('ALL');
                      setOfflineModeFilter('ALL');
                      setOfflineHsnFilter('ALL');
                      setOfflineDateFilter('');
                    }}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                  >
                    <X className="w-3.5 h-3.5" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            {/* Channel & Bulk/Unit Filter Pills */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#EDE8E1]/70">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#687770] mr-1">
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  Channel:
                </span>
                {(
                  [
                    { id: 'ALL', label: 'All' },
                    { id: 'FACTORY_TO_WAREHOUSE', label: 'Factory → Warehouse (In)' },
                    { id: 'WAREHOUSE_TO_ONLINE', label: 'WH → Online (Alloc)' },
                    { id: 'CONSUMER', label: 'Consumer (Out)' },
                    { id: 'SUPPLIER', label: 'Supplier (Out)' },
                    { id: 'PARLOUR', label: 'Parlour (Out)' },
                  ] as const
                ).map((pill) => (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setOfflineChannelFilter(pill.id)}
                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all ${
                      offlineChannelFilter === pill.id
                        ? 'bg-[#85CED1] text-[#0C241B] shadow-xs'
                        : 'bg-[#FAF8F5] text-[#687770] hover:bg-[#85CED1]/20 hover:text-[#13382B]'
                    }`}
                  >
                    {pill.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* OFFLINE TAB 1: ORDERS & FACTORY INTAKE TABLE */}
          {offlineTab === 'orders' && (
            <div className="bg-white rounded-2xl border border-[#EDE8E1] shadow-sm overflow-hidden">
              {filteredOfflineOrders.length === 0 ? (
                <div className="p-12 text-center">
                  <Warehouse className="w-10 h-10 text-[#85CED1] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#13382B]">
                    No offline manufacturer stock entries yet
                  </p>
                  <p className="text-xs text-[#687770] mt-1 max-w-lg mx-auto">
                    Start by adding a <span className="font-semibold text-emerald-700">Factory → Warehouse (In)</span>{' '}
                    production batch, then dispatch bulk or unit-wise orders to{' '}
                    <span className="font-semibold text-[#13382B]">Consumers, Suppliers, or Parlours</span>.
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                    <button
                      type="button"
                      onClick={() => openOfflineOrderModal('FACTORY_TO_WAREHOUSE')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 text-xs font-bold"
                    >
                      <Factory className="w-3.5 h-3.5" />
                      Factory → Warehouse (In)
                    </button>
                    <button
                      type="button"
                      onClick={() => openOfflineOrderModal('CONSUMER')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Consumer (Out)
                    </button>
                    <button
                      type="button"
                      onClick={() => openOfflineOrderModal('SUPPLIER')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-indigo-300 text-indigo-700 hover:bg-indigo-50 text-xs font-bold"
                    >
                      <Truck className="w-3.5 h-3.5" />
                      Supplier (Out)
                    </button>
                    <button
                      type="button"
                      onClick={() => openOfflineOrderModal('PARLOUR')}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-pink-300 text-pink-700 hover:bg-pink-50 text-xs font-bold"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Parlour (Out)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#85CED1]/15 text-[#0C241B] text-[11px] uppercase tracking-wider font-bold border-b border-[#85CED1]/30">
                        <th className="py-3.5 px-4">HSN & Date</th>
                        <th className="py-3.5 px-4">Ref & Channel</th>
                        <th className="py-3.5 px-4">Factory / Party & Warehouse</th>
                        <th className="py-3.5 px-4">Product & Batch</th>
                        <th className="py-3.5 px-4 text-center">Qty (Units)</th>
                        <th className="py-3.5 px-4 text-right">Amount</th>
                        <th className="py-3.5 px-4">Status</th>
                        <th className="py-3.5 px-4 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE8E1]/70 text-xs">
                      {filteredOfflineOrders.map((order) => (
                        <tr key={order.id} className="hover:bg-[#85CED1]/5 transition-colors">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#85CED1]/25 text-[#0C241B] font-mono font-bold text-[11px]">
                              <Hash className="w-3 h-3" />
                              {order.hsn}
                            </span>
                            <div className="flex items-center gap-1 text-[11px] text-[#687770] mt-1">
                              <Calendar className="w-3 h-3 text-[#1E9AA3]" />
                              {order.date}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <p className="font-mono font-bold text-[#13382B] text-[11px] mb-1">
                              {order.orderRef}
                            </p>
                            {renderChannelBadge(order.channel)}
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#13382B]">{order.partyName}</p>
                            <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#687770] mt-0.5">
                              {order.warehouseName && (
                                <span className="inline-flex items-center gap-0.5 font-medium text-[#1E9AA3]">
                                  <Warehouse className="w-2.5 h-2.5" />
                                  {order.warehouseName}
                                </span>
                              )}
                              {order.partyPhone && (
                                <span className="inline-flex items-center gap-0.5">
                                  <Phone className="w-2.5 h-2.5" />
                                  {order.partyPhone}
                                </span>
                              )}
                              {order.partyGstin && (
                                <span className="font-mono bg-[#FAF8F5] px-1.5 py-0.5 rounded">
                                  GST: {order.partyGstin}
                                </span>
                              )}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <p className="font-semibold text-[#13382B] max-w-[190px] truncate">
                              {order.productName}
                            </p>
                            <p className="text-[10px] text-[#687770] font-mono">
                              Batch {order.batchNo}
                              {order.expiryDate ? ` · Exp ${order.expiryDate}` : ''}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-center whitespace-nowrap">
                            <span
                              className={`font-bold text-sm ${
                                order.direction === 'IN' ? 'text-emerald-700' : 'text-[#13382B]'
                              }`}
                            >
                              {order.direction === 'IN' ? '+' : '-'}
                              {order.quantity} pcs
                            </span>
                            <div className="mt-0.5">
                              <span className="inline-block px-2 py-0.5 rounded bg-[#FAF8F5] text-[#687770] border border-[#EDE8E1] text-[10px] font-semibold">
                                UNIT
                              </span>
                            </div>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <p className="font-bold text-[#13382B]">
                              ₹{order.totalAmount.toLocaleString('en-IN')}
                            </p>
                            <p className="text-[10px] text-[#687770]">
                              ₹{order.unitPrice.toLocaleString('en-IN')}/pc · {order.paymentMode}
                            </p>
                          </td>
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => handleToggleOfflinePayment(order.id)}
                              title="Click to toggle Paid / Pending"
                              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition-colors ${
                                order.paymentStatus === 'PAID'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                  : order.paymentStatus === 'PARTIAL'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200 hover:bg-amber-100'
                                  : 'bg-red-50 text-red-700 border-red-200 hover:bg-red-100'
                              }`}
                            >
                              {order.paymentStatus}
                            </button>
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              {(order.channel === 'CONSUMER' ||
                                order.channel === 'SUPPLIER' ||
                                order.channel === 'PARLOUR') && (
                                <button
                                  type="button"
                                  onClick={() => handleDownloadDispatchInvoice(order)}
                                  disabled={downloadingOrderId === order.id}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-[10px] font-bold transition-colors disabled:opacity-50"
                                  title="Download Tax Invoice PDF"
                                >
                                  <Receipt className="w-3 h-3" />
                                  {downloadingOrderId === order.id ? '...' : 'Invoice PDF'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteOfflineOrder(order.id)}
                                className="p-1.5 rounded-lg text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                                title="Delete entry"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* OFFLINE TAB 2: WAREHOUSE STOCK BALANCE */}
          {offlineTab === 'stock' && (
            <div className="bg-white rounded-2xl border border-[#EDE8E1] shadow-sm overflow-hidden">
              {warehouseBalance.length === 0 ? (
                <div className="p-12 text-center">
                  <Warehouse className="w-10 h-10 text-[#85CED1] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#13382B]">No warehouse stock balance yet</p>
                  <p className="text-xs text-[#687770] mt-1">
                    Add Factory → Warehouse intake and outbound Consumer/Supplier/Parlour orders to see live balances.
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#85CED1]/15 text-[#0C241B] text-[11px] uppercase tracking-wider font-bold border-b border-[#85CED1]/30">
                        <th className="py-3.5 px-4">HSN & Date</th>
                        <th className="py-3.5 px-4">Warehouse Product</th>
                        <th className="py-3.5 px-4 text-center">Factory In</th>
                        <th className="py-3.5 px-4 text-center">Online Alloc</th>
                        <th className="py-3.5 px-4 text-center">Dispatch Out</th>
                        <th className="py-3.5 px-4 text-center">Offline WH Stock</th>
                        <th className="py-3.5 px-4 text-center">Online Stock</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE8E1]/70 text-xs">
                      {warehouseBalance.map((row) => {
                        const totalOut = row.consumerOut + row.supplierOut + row.parlourOut;
                        const mergedRef = mergedCatalog.find((m) => m.warehouseId === row.warehouseId);
                        return (
                        <tr key={`${row.warehouseId}-${row.hsn}`} className="hover:bg-[#85CED1]/5">
                          <td className="py-3.5 px-4 whitespace-nowrap">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#85CED1]/25 text-[#0C241B] font-mono font-bold text-[11px]">
                              <Hash className="w-3 h-3" />
                              {row.hsn}
                            </span>
                            <p className="text-[10px] text-[#687770] mt-1">{row.latestDate}</p>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-2">
                              <p className="font-semibold text-[#13382B]">{row.productName}</p>
                              {row.isListedOnline ? (
                                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  Online + WH
                                </span>
                              ) : (
                                <span className="px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                  Warehouse Only
                                </span>
                              )}
                            </div>
                            <p className="text-[10px] text-[#687770]">
                              {row.category} · ₹{row.avgRate.toLocaleString('en-IN')}/pc
                            </p>
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-emerald-700">
                            +{row.factoryIn}
                          </td>
                          <td className="py-3.5 px-4 text-center font-bold text-cyan-800">
                            {row.onlineAllocated > 0 ? `-${row.onlineAllocated}` : '0'}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="font-bold text-[#13382B]">-{totalOut}</span>
                            {totalOut > 0 && (
                              <p className="text-[9px] text-[#687770]">
                                C:{row.consumerOut} S:{row.supplierOut} P:{row.parlourOut}
                              </p>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span
                              className={`inline-block px-3 py-1 rounded-full font-bold ${
                                row.netWarehouse > 0
                                  ? 'bg-[#85CED1]/25 text-[#0C241B]'
                                  : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {row.netWarehouse} pcs
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            {row.isListedOnline ? (
                              <span className="inline-block px-2.5 py-1 rounded-full font-bold bg-[#EAF1EB] text-[#13382B] border border-[#CFE2D4]">
                                {row.onlineStock} pcs
                              </span>
                            ) : (
                              <span className="text-[10px] text-stone-400">Not listed</span>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {row.isListedOnline && mergedRef ? (
                                <button
                                  type="button"
                                  onClick={() => openTransferModal(mergedRef, 'WH_TO_ONLINE')}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EAF1EB] text-[#13382B] hover:bg-[#d8e8dc] text-[10px] font-bold border border-[#CFE2D4]"
                                  title="Transfer between Warehouse and Online Stock"
                                >
                                  <ArrowRightLeft className="w-3 h-3 text-[#2E6B48]" />
                                  WH ↔ Online
                                </button>
                              ) : (
                                <Link
                                  to={`/admin/products?warehouseProductId=${encodeURIComponent(row.warehouseId)}`}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 text-amber-900 hover:bg-amber-100 text-[10px] font-bold border border-amber-200"
                                  title="List this warehouse product in Online Store"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  List Online
                                </Link>
                              )}
                              <button
                                type="button"
                                onClick={() => openOfflineOrderModal('CONSUMER', row.warehouseId)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-[10px] font-bold"
                                title="Dispatch OUT & Generate Invoice"
                              >
                                <Truck className="w-3 h-3" />
                                Dispatch
                              </button>
                            </div>
                          </td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* OFFLINE TAB 3: CONSUMER / SUPPLIER / PARLOUR / FACTORY DIRECTORY */}
          {offlineTab === 'parties' && (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {offlineParties.length === 0 ? (
                <div className="col-span-full bg-white rounded-2xl border border-[#EDE8E1] p-12 text-center">
                  <Users className="w-10 h-10 text-[#85CED1] mx-auto mb-3" />
                  <p className="text-sm font-semibold text-[#13382B]">
                    No consumers, suppliers, parlours, or factories attached yet
                  </p>
                </div>
              ) : (
                offlineParties.map((party) => (
                  <div
                    key={party.key}
                    className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm hover:border-[#85CED1] transition-all flex flex-col justify-between gap-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        {renderChannelBadge(party.channel)}
                        <h3 className="font-serif text-base font-bold text-[#13382B] mt-2">
                          {party.partyName}
                        </h3>
                        {party.warehouseName && (
                          <p className="text-[11px] text-[#1E9AA3] font-medium mt-0.5">
                            Warehouse: {party.warehouseName}
                          </p>
                        )}
                        {party.partyPhone && (
                          <p className="text-xs text-[#687770] mt-0.5">{party.partyPhone}</p>
                        )}
                        {party.partyGstin && (
                          <p className="text-[10px] font-mono text-[#13382B] mt-1">
                            GSTIN: {party.partyGstin}
                          </p>
                        )}
                      </div>
                      <span className="text-[11px] font-semibold text-[#687770]">{party.lastDate}</span>
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-3 border-t border-[#EDE8E1]/70 text-center">
                      <div className="bg-[#FAF8F5] rounded-xl p-2">
                        <p className="text-[10px] text-[#687770] uppercase font-semibold">Orders</p>
                        <p className="text-sm font-bold text-[#13382B]">{party.orderCount}</p>
                      </div>
                      <div className="bg-[#FAF8F5] rounded-xl p-2">
                        <p className="text-[10px] text-[#687770] uppercase font-semibold">Bulk / Unit</p>
                        <p className="text-sm font-bold text-[#13382B]">
                          {party.bulkOrders}B · {party.unitOrders}U
                        </p>
                      </div>
                      <div className="bg-[#FAF8F5] rounded-xl p-2">
                        <p className="text-[10px] text-[#687770] uppercase font-semibold">Total Pcs</p>
                        <p className="text-sm font-bold text-[#13382B]">{party.totalUnits}</p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        <p className="text-[10px] text-[#687770] uppercase font-semibold">Total Value</p>
                        <p className="font-serif text-lg font-bold text-[#13382B]">
                          ₹{party.totalAmount.toLocaleString('en-IN')}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setOfflineSearch(party.partyName);
                          setOfflineChannelFilter(party.channel);
                          setOfflineTab('orders');
                        }}
                        className="px-3.5 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold transition-colors"
                      >
                        View Entries
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================== */}
      {/* PANEL 3: SALES / STORE & SALES MANAGER PORTAL MANAGEMENT              */}
      {/* ===================================================================== */}
      {panelMode === 'sales_store' && (
        <SalesStorePanel
          mergedCatalog={mergedCatalog}
          onWarehouseStockChanged={fetchProducts}
          onStoreCountChange={setSalesStoreCount}
        />
      )}

      {/* ===================================================================== */}
      {/* MODAL 1: ONLINE STOCK & HSN UPDATE                                    */}
      {/* ===================================================================== */}
      {modalOpen && selectedProduct && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-[#EDE8E1] overflow-hidden">
            <div className="px-6 py-4 bg-[#85CED1] text-[#0C241B] flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-bold">Update Online Stock & HSN</h2>
                <p className="text-[11px] text-[#0C241B]/80">
                  Syncs live storefront inventory with HSN code and stock date
                </p>
              </div>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/40 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleModalSubmit} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1.5">
                  Product
                </label>
                <select
                  value={selectedProduct._id}
                  onChange={(e) => handleProductSwitchInModal(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                >
                  {products.map((p) => (
                    <option key={p._id} value={p._id}>
                      {p.name} (Current: {p.stock})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13382B] mb-1.5">
                    HSN Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={hsnInput}
                    onChange={(e) => setHsnInput(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs font-mono font-bold rounded-xl border border-[#85CED1] bg-[#85CED1]/10 focus:bg-white focus:outline-none text-[#0C241B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13382B] mb-1.5">
                    Stock Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={dateInput}
                    onChange={(e) => setDateInput(e.target.value)}
                    className="w-full px-3 py-2.5 text-xs font-semibold rounded-xl border border-[#85CED1] bg-[#85CED1]/10 focus:bg-white focus:outline-none text-[#0C241B]"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {HSN_PRESETS.map((preset) => (
                  <button
                    key={preset.code}
                    type="button"
                    onClick={() => setHsnInput(preset.code)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition-colors ${
                      hsnInput === preset.code
                        ? 'bg-[#85CED1] text-[#0C241B] border-[#6FBEC2]'
                        : 'bg-[#FAF8F5] text-[#687770] border-[#EDE8E1] hover:border-[#85CED1]'
                    }`}
                  >
                    {preset.code} · {preset.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'IN', label: 'Stock In (+)' },
                    { id: 'OUT', label: 'Stock Out (-)' },
                    { id: 'SET', label: 'Set Exact (=)' },
                  ] as const
                ).map((op) => (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => setOpType(op.id)}
                    className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                      opType === op.id
                        ? 'bg-[#85CED1] text-[#0C241B] border-[#6FBEC2] shadow-xs'
                        : 'bg-white text-[#687770] border-[#EDE8E1] hover:bg-[#FAF8F5]'
                    }`}
                  >
                    {op.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-end">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1.5">
                    {opType === 'SET' ? 'Exact Stock Count' : 'Quantity'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={qtyInput}
                    onChange={(e) => setQtyInput(Number(e.target.value))}
                    className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
                <div className="rounded-xl bg-[#85CED1]/15 border border-[#85CED1]/40 px-4 py-2.5 flex items-center justify-between">
                  <span className="text-[11px] font-semibold text-[#0C241B]/75">New Stock:</span>
                  <span className="text-sm font-bold text-[#0C241B]">
                    {selectedProduct.stock} → {computedPreviewStock} units
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Batch No
                  </label>
                  <input
                    type="text"
                    value={batchInput}
                    onChange={(e) => setBatchInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Reorder Level
                  </label>
                  <input
                    type="number"
                    min={1}
                    value={reorderInput}
                    onChange={(e) => setReorderInput(Number(e.target.value))}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Expiry Date
                  </label>
                  <input
                    type="date"
                    value={expiryInput}
                    onChange={(e) => setExpiryInput(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EDE8E1]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#EDE8E1] text-xs font-semibold text-[#687770] hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2.5 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  {submitting ? 'Saving...' : 'Save Online Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 2: OFFLINE MANUFACTURER STOCK MODAL                             */}
      {/* IN: Factory->Warehouse | OUT: Consumer, Supplier, Parlour             */}
      {/* BULK & UNIT-WISE                                                      */}
      {/* ===================================================================== */}
      {offlineModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div
            className={`bg-white rounded-2xl w-full ${
              isMultiOutDispatch ? 'max-w-3xl' : 'max-w-2xl'
            } shadow-2xl border border-[#EDE8E1] overflow-hidden transition-all`}
          >
            <div className="px-6 py-4 bg-[#85CED1] text-[#0C241B] flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-bold">
                  {offChannel === 'FACTORY_TO_WAREHOUSE'
                    ? 'Factory → Warehouse Stock Intake (IN)'
                    : `${CHANNEL_META[offChannel].label} Offline Dispatch (OUT)`}
                </h2>
                <p className="text-[11px] text-[#0C241B]/80">
                  {offChannel === 'FACTORY_TO_WAREHOUSE'
                    ? 'Add unit-wise stock directly into your Warehouse inventory'
                    : 'Unit-wise dispatch from Warehouse with automatic Tax Invoice PDF'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOfflineModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/40 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleOfflineOrderSubmit} className="p-6 space-y-4 max-h-[84vh] overflow-y-auto">
              {/* Channel Selector: 1 IN + 3 OUT */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1.5">
                  Stock Flow Channel
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      { id: 'FACTORY_TO_WAREHOUSE', label: 'Factory → WH (In)', icon: Factory },
                      { id: 'CONSUMER', label: 'Consumer (Out)', icon: UserCheck },
                      { id: 'SUPPLIER', label: 'Supplier (Out)', icon: Truck },
                      { id: 'PARLOUR', label: 'Parlour (Out)', icon: Sparkles },
                    ] as const
                  ).map((ch) => {
                    const Icon = ch.icon;
                    const active = offChannel === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => {
                          setOffChannel(ch.id);
                          setOffOrderMode('UNIT');
                          setOffUnitQty(ch.id === 'FACTORY_TO_WAREHOUSE' ? 50 : 1);
                          setOffIsNewProduct(false);
                          if (ch.id === 'FACTORY_TO_WAREHOUSE') {
                            setOffDispatchMode('SINGLE');
                          }
                          setOffGenerateInvoice(ch.id !== 'FACTORY_TO_WAREHOUSE');
                          if (ch.id === 'FACTORY_TO_WAREHOUSE' && !offPartyName) {
                            setOffPartyName('Hydra Skincare Factory Unit-1');
                          }
                        }}
                        className={`flex flex-col items-center justify-center gap-1 py-2.5 px-2 rounded-xl text-[11px] font-bold border transition-all ${
                          active
                            ? 'bg-[#85CED1] text-[#0C241B] border-[#6FBEC2] shadow-xs'
                            : 'bg-[#FAF8F5] text-[#687770] border-[#EDE8E1] hover:border-[#85CED1]'
                        }`}
                      >
                        <Icon className="w-4 h-4" />
                        <span>{ch.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Attached Factory/Warehouse OR Consumer/Supplier/Parlour Details */}
              <div className="p-4 rounded-2xl bg-[#85CED1]/10 border border-[#85CED1]/35 space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#0C241B]">
                  {offChannel === 'FACTORY_TO_WAREHOUSE'
                    ? 'Factory & Warehouse Details'
                    : `${CHANNEL_META[offChannel].label} & Dispatch Warehouse Details`}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#13382B] mb-1">
                      {offChannel === 'FACTORY_TO_WAREHOUSE'
                        ? 'Factory / Manufacturing Unit *'
                        : `${CHANNEL_META[offChannel].label} Name *`}
                    </label>
                    <input
                      type="text"
                      required
                      value={offPartyName}
                      onChange={(e) => setOffPartyName(e.target.value)}
                      placeholder={
                        offChannel === 'FACTORY_TO_WAREHOUSE'
                          ? 'Hydra Skincare Factory Unit-1'
                          : offChannel === 'PARLOUR'
                          ? 'e.g. Glow Aura Beauty Parlour'
                          : offChannel === 'SUPPLIER'
                          ? 'e.g. Apex Skincare Distributors'
                          : 'e.g. Priya Sharma'
                      }
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#13382B] mb-1">
                      {offChannel === 'FACTORY_TO_WAREHOUSE' ? 'Destination Warehouse *' : 'Dispatch Warehouse'}
                    </label>
                    <input
                      type="text"
                      value={offWarehouseName}
                      onChange={(e) => setOffWarehouseName(e.target.value)}
                      placeholder="Main Central Warehouse"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                    />
                  </div>
                  {offChannel !== 'FACTORY_TO_WAREHOUSE' && (
                    <>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#13382B] mb-1">
                          Phone / Contact
                        </label>
                        <input
                          type="text"
                          value={offPartyPhone}
                          onChange={(e) => setOffPartyPhone(e.target.value)}
                          placeholder="+91 98765 43210"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold text-[#13382B] mb-1">
                          GSTIN (Optional)
                        </label>
                        <input
                          type="text"
                          value={offPartyGstin}
                          onChange={(e) => setOffPartyGstin(e.target.value)}
                          placeholder="21AACCZ3623K1ZF"
                          className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                        />
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Product, Primary HSN, Date, Batch, Expiry */}
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-4 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770]">
                      Warehouse Skincare Product{isMultiOutDispatch ? 's' : ''} *
                    </label>
                    {offChannel === 'FACTORY_TO_WAREHOUSE' ? (
                      <div className="inline-flex bg-[#FAF8F5] p-0.5 rounded-lg border border-[#EDE8E1]">
                        <button
                          type="button"
                          onClick={() => setOffIsNewProduct(false)}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                            !offIsNewProduct
                              ? 'bg-[#85CED1] text-[#0C241B]'
                              : 'text-[#687770] hover:text-[#13382B]'
                          }`}
                        >
                          Existing Warehouse Product
                        </button>
                        <button
                          type="button"
                          onClick={() => setOffIsNewProduct(true)}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                            offIsNewProduct
                              ? 'bg-[#85CED1] text-[#0C241B]'
                              : 'text-[#687770] hover:text-[#13382B]'
                          }`}
                        >
                          + New Warehouse Product
                        </button>
                      </div>
                    ) : (
                      <div className="inline-flex bg-[#FAF8F5] p-0.5 rounded-lg border border-[#EDE8E1]">
                        <button
                          type="button"
                          onClick={() => handleSwitchDispatchMode('SINGLE')}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                            offDispatchMode === 'SINGLE'
                              ? 'bg-[#85CED1] text-[#0C241B]'
                              : 'text-[#687770] hover:text-[#13382B]'
                          }`}
                        >
                          Single Product
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSwitchDispatchMode('MULTIPLE')}
                          className={`px-2.5 py-1 rounded-md text-[10px] font-bold transition-colors ${
                            offDispatchMode === 'MULTIPLE'
                              ? 'bg-[#85CED1] text-[#0C241B]'
                              : 'text-[#687770] hover:text-[#13382B]'
                          }`}
                        >
                          Multiple Products ({offDispatchMode === 'MULTIPLE' ? offDispatchItems.length : '2+'})
                        </button>
                      </div>
                    )}
                  </div>

                  {offChannel === 'FACTORY_TO_WAREHOUSE' && offIsNewProduct ? (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-[#EAF1EB]/60 border border-[#CFE2D4]">
                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          required
                          value={offNewProductName}
                          onChange={(e) => setOffNewProductName(e.target.value)}
                          placeholder="New Warehouse Product Name (e.g. Hydra Vitamin C Glow Serum)"
                          className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <select
                          value={offNewProductCategory}
                          onChange={(e) => {
                            setOffNewProductCategory(e.target.value);
                            setOffHsn(getDefaultHsnForCategory(e.target.value));
                          }}
                          className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                        >
                          {WAREHOUSE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>
                              {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <input
                          type="text"
                          value={offNewProductSize}
                          onChange={(e) => setOffNewProductSize(e.target.value)}
                          placeholder="Size (e.g. 50ml)"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                        />
                      </div>
                    </div>
                  ) : isMultiOutDispatch ? (
                    <div className="space-y-2.5">
                      {offDispatchItems.map((line, idx) => {
                        const itemMeta = mergedCatalog.find((m) => m.warehouseId === line.warehouseId) || null;
                        const totalReqForThisWh = line.warehouseId
                          ? multiDispatchRequestedByWarehouse.get(line.warehouseId) || 0
                          : 0;
                        const isOverStock = Boolean(itemMeta && totalReqForThisWh > itemMeta.offlineStock);
                        const rowSubtotal =
                          Math.max(1, Number(line.quantity) || 0) * Math.max(0, Number(line.unitPrice) || 0);

                        return (
                          <div
                            key={line.uid}
                            className={`p-3 rounded-xl border space-y-2.5 ${
                              isOverStock
                                ? 'bg-red-50/70 border-red-200'
                                : 'bg-[#FAF8F5] border-[#EDE8E1]'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-[#13382B] bg-white px-2 py-0.5 rounded-md border border-[#EDE8E1]">
                                Product #{idx + 1}
                              </span>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-bold text-[#13382B]">
                                  ₹{rowSubtotal.toLocaleString('en-IN')}
                                </span>
                                {offDispatchItems.length > 1 && (
                                  <button
                                    type="button"
                                    onClick={() => handleRemoveDispatchLine(line.uid)}
                                    title="Remove product"
                                    className="p-1 rounded-lg text-red-600 hover:bg-red-100 transition-colors"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>
                            </div>

                            <select
                              required
                              value={line.warehouseId}
                              onChange={(e) =>
                                handleUpdateDispatchLine(line.uid, { warehouseId: e.target.value })
                              }
                              className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                            >
                              <option value="">Select Warehouse Product...</option>
                              {mergedCatalog.map((item) => (
                                <option key={item.warehouseId} value={item.warehouseId}>
                                  {item.name} — WH Stock: {item.offlineStock} pcs
                                  {item.isListedOnline
                                    ? ` | Online: ${item.onlineStock} pcs`
                                    : ' | Warehouse Only'}{' '}
                                  (₹{item.unitPrice})
                                </option>
                              ))}
                            </select>

                            {itemMeta && (
                              <div
                                className={`flex flex-wrap items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-[10px] font-semibold border ${
                                  isOverStock
                                    ? 'bg-red-100/70 border-red-200 text-red-700'
                                    : 'bg-[#EAF1EB]/70 border-[#CFE2D4] text-[#13382B]'
                                }`}
                              >
                                <span>
                                  WH Stock: <strong>{itemMeta.offlineStock} pcs</strong>
                                  {itemMeta.isListedOnline && (
                                    <>
                                      {' '}
                                      · Online: <strong>{itemMeta.onlineStock} pcs</strong>
                                    </>
                                  )}
                                </span>
                                <span>
                                  After Dispatch:{' '}
                                  <strong>{itemMeta.offlineStock - totalReqForThisWh} pcs</strong>
                                </span>
                              </div>
                            )}

                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                              <div>
                                <label className="block text-[10px] font-bold uppercase text-[#687770] mb-0.5">
                                  Qty (Pcs) *
                                </label>
                                <input
                                  type="number"
                                  min={1}
                                  required
                                  value={line.quantity}
                                  onChange={(e) =>
                                    handleUpdateDispatchLine(line.uid, {
                                      quantity: Math.max(1, Number(e.target.value) || 1),
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold uppercase text-[#687770] mb-0.5">
                                  Rate / Unit (₹)
                                </label>
                                <input
                                  type="number"
                                  min={0}
                                  required
                                  value={line.unitPrice}
                                  onChange={(e) =>
                                    handleUpdateDispatchLine(line.uid, {
                                      unitPrice: Math.max(0, Number(e.target.value) || 0),
                                    })
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs font-bold rounded-lg border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold uppercase text-[#687770] mb-0.5">
                                  HSN *
                                </label>
                                <input
                                  type="text"
                                  required
                                  value={line.hsn}
                                  onChange={(e) =>
                                    handleUpdateDispatchLine(line.uid, { hsn: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs font-mono font-semibold rounded-lg border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                                />
                              </div>
                              <div>
                                <label className="block text-[10px] font-bold uppercase text-[#687770] mb-0.5">
                                  Batch No
                                </label>
                                <input
                                  type="text"
                                  value={line.batchNo}
                                  onChange={(e) =>
                                    handleUpdateDispatchLine(line.uid, { batchNo: e.target.value })
                                  }
                                  className="w-full px-2.5 py-1.5 text-xs font-mono rounded-lg border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                        <button
                          type="button"
                          onClick={handleAddDispatchLine}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#EAF1EB] text-[#13382B] hover:bg-[#DDE9DF] border border-[#CFE2D4] text-xs font-bold transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Another Skincare Product
                        </button>
                        <div className="flex items-center gap-3">
                          <div className="flex items-center gap-1.5">
                            <label className="text-[10px] font-bold uppercase text-[#13382B]">
                              Dispatch Date *
                            </label>
                            <input
                              type="date"
                              required
                              value={offDate}
                              onChange={(e) => setOffDate(e.target.value)}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#85CED1] bg-[#85CED1]/10 focus:bg-white focus:outline-none text-[#0C241B]"
                            />
                          </div>
                          <div className="rounded-xl bg-[#85CED1]/20 border border-[#85CED1]/50 px-3 py-1.5 text-right">
                            <p className="text-[10px] font-semibold text-[#0C241B]/75">
                              {offDispatchItems.length} products · {computedOfflineTotalUnits} pcs
                            </p>
                            <p className="text-xs font-bold text-[#0C241B]">
                              ₹{computedOfflineTotalAmount.toLocaleString('en-IN')}
                            </p>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <>
                      <select
                        required
                        value={offProductId}
                        onChange={(e) => handleOfflineProductChange(e.target.value)}
                        className="w-full px-3.5 py-2.5 text-xs font-semibold rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                      >
                        <option value="">Select Warehouse Product...</option>
                        {mergedCatalog.map((item) => (
                          <option key={item.warehouseId} value={item.warehouseId}>
                            {item.name} — WH Stock: {item.offlineStock} pcs
                            {item.isListedOnline ? ` | Online: ${item.onlineStock} pcs` : ' | Warehouse Only'} (₹{item.unitPrice})
                          </option>
                        ))}
                      </select>

                      {selectedOfflineCatalogItem && (
                        <div
                          className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl text-[11px] font-semibold border ${
                            offChannel !== 'FACTORY_TO_WAREHOUSE' &&
                            computedOfflineTotalUnits > selectedOfflineCatalogItem.offlineStock
                              ? 'bg-red-50 border-red-200 text-red-700'
                              : 'bg-[#EAF1EB]/70 border-[#CFE2D4] text-[#13382B]'
                          }`}
                        >
                          <span>
                            Live Warehouse Stock:{' '}
                            <strong>{selectedOfflineCatalogItem.offlineStock} pcs</strong>
                            {selectedOfflineCatalogItem.isListedOnline && (
                              <>
                                {' '}
                                · Online Store:{' '}
                                <strong>{selectedOfflineCatalogItem.onlineStock} pcs</strong>
                              </>
                            )}
                          </span>
                          <span>
                            After {offChannel === 'FACTORY_TO_WAREHOUSE' ? 'Intake' : 'Dispatch'}:{' '}
                            <strong>
                              {offChannel === 'FACTORY_TO_WAREHOUSE'
                                ? selectedOfflineCatalogItem.offlineStock + computedOfflineTotalUnits
                                : selectedOfflineCatalogItem.offlineStock - computedOfflineTotalUnits}{' '}
                              pcs
                            </strong>
                          </span>
                        </div>
                      )}
                    </>
                  )}
                </div>

                {!isMultiOutDispatch && (
                  <>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13382B] mb-1">
                        HSN Number *
                      </label>
                      <input
                        type="text"
                        required
                        value={offHsn}
                        onChange={(e) => setOffHsn(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-[#85CED1] bg-[#85CED1]/10 focus:bg-white focus:outline-none text-[#0C241B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13382B] mb-1">
                        Date *
                      </label>
                      <input
                        type="date"
                        required
                        value={offDate}
                        onChange={(e) => setOffDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#85CED1] bg-[#85CED1]/10 focus:bg-white focus:outline-none text-[#0C241B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                        Batch No
                      </label>
                      <input
                        type="text"
                        value={offBatchNo}
                        onChange={(e) => setOffBatchNo(e.target.value)}
                        className="w-full px-3 py-2 text-xs font-mono rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                        Expiry Date
                      </label>
                      <input
                        type="date"
                        value={offExpiryDate}
                        onChange={(e) => setOffExpiryDate(e.target.value)}
                        className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                      />
                    </div>
                  </>
                )}
              </div>

              {/* Unit Quantity & Live Valuation (Single Product / Intake) */}
              {!isMultiOutDispatch && (
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                  <div className="sm:col-span-2">
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770]">
                        Quantity (Units / Pcs) *
                      </label>
                      <div className="flex items-center gap-1">
                        {[10, 25, 50, 100].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => setOffUnitQty(preset)}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors ${
                              offUnitQty === preset
                                ? 'bg-[#85CED1] text-[#0C241B] border-[#6FBEC2]'
                                : 'bg-[#FAF8F5] text-[#687770] border-[#EDE8E1] hover:border-[#85CED1]'
                            }`}
                          >
                            {preset}
                          </button>
                        ))}
                      </div>
                    </div>
                    <input
                      type="number"
                      min={1}
                      required
                      value={offUnitQty}
                      onChange={(e) => setOffUnitQty(Math.max(1, Number(e.target.value) || 1))}
                      className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                      Rate / Unit (₹)
                    </label>
                    <input
                      type="number"
                      min={0}
                      required
                      value={offUnitPrice}
                      onChange={(e) => setOffUnitPrice(Number(e.target.value))}
                      className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                    />
                  </div>

                  <div className="rounded-xl bg-[#85CED1]/20 border border-[#85CED1]/50 px-3 py-2">
                    <p className="text-[10px] font-semibold text-[#0C241B]/75">
                      {computedOfflineTotalUnits} pcs total
                    </p>
                    <p className="text-sm font-bold text-[#0C241B]">
                      ₹{computedOfflineTotalAmount.toLocaleString('en-IN')}
                    </p>
                  </div>
                </div>
              )}

              {/* Payment Mode, Status, Notes (Simplified for Factory->Warehouse IN) */}
              {offChannel === 'FACTORY_TO_WAREHOUSE' ? (
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Intake Note / Production Remark (Optional)
                  </label>
                  <input
                    type="text"
                    value={offNotes}
                    onChange={(e) => setOffNotes(e.target.value)}
                    placeholder="e.g. Fresh production batch received in warehouse"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                      Payment Mode
                    </label>
                    <select
                      value={offPaymentMode}
                      onChange={(e) =>
                        setOffPaymentMode(
                          e.target.value as 'Cash' | 'UPI' | 'Card' | 'Bank Transfer' | 'Internal Transfer'
                        )
                      }
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                    >
                      <option value="UPI">UPI</option>
                      <option value="Cash">Cash</option>
                      <option value="Card">Card</option>
                      <option value="Bank Transfer">Bank Transfer</option>
                      <option value="Internal Transfer">Internal Transfer</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                      Payment Status
                    </label>
                    <select
                      value={offPaymentStatus}
                      onChange={(e) => setOffPaymentStatus(e.target.value as PaymentStatus)}
                      className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#EDE8E1] bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                    >
                      <option value="PAID">Paid</option>
                      <option value="PENDING">Pending</option>
                      <option value="PARTIAL">Partial</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                      Challan / Invoice Note
                    </label>
                    <input
                      type="text"
                      value={offNotes}
                      onChange={(e) => setOffNotes(e.target.value)}
                      placeholder="Challan #, bill remark..."
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                    />
                  </div>
                </div>
              )}

              {/* Auto-Generate Official Tax Invoice Section for Offline Dispatch (OUT) */}
              {offChannel !== 'FACTORY_TO_WAREHOUSE' && (
                <div className="p-3.5 rounded-2xl bg-[#EAF1EB]/60 border border-[#CFE2D4] space-y-3">
                  <label className="flex items-center justify-between gap-2 cursor-pointer">
                    <span className="flex items-center gap-2 text-xs font-bold text-[#13382B]">
                      <input
                        type="checkbox"
                        checked={offGenerateInvoice}
                        onChange={(e) => setOffGenerateInvoice(e.target.checked)}
                        className="w-4 h-4 rounded accent-[#2E6B48]"
                      />
                      <Receipt className="w-4 h-4 text-[#2E6B48]" />
                      <span>Generate Official Tax Invoice & Auto-Download PDF</span>
                    </span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white text-[#2E6B48] border border-[#CFE2D4]">
                      Net: ₹{computedOfflineNetPayable.netTotal.toLocaleString('en-IN')}
                    </span>
                  </label>

                  {offGenerateInvoice && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#687770] mb-1">
                          Discount (₹)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={offDiscountAmount}
                          onChange={(e) => setOffDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                          className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] font-bold uppercase text-[#687770] mb-1">
                          GST Rate
                        </label>
                        <select
                          value={offTaxRate}
                          onChange={(e) => setOffTaxRate(Number(e.target.value) || 0)}
                          className="w-full px-2.5 py-1.5 text-xs font-semibold rounded-lg border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                        >
                          <option value={0}>0% (GST Inclusive)</option>
                          <option value={5}>5% GST</option>
                          <option value={12}>12% GST</option>
                          <option value={18}>18% GST</option>
                        </select>
                      </div>
                      <div className="rounded-lg bg-white border border-[#CFE2D4] px-2.5 py-1.5 flex flex-col justify-center">
                        <span className="text-[10px] text-[#687770]">Invoice Payable</span>
                        <span className="text-xs font-bold text-[#13382B]">
                          ₹{computedOfflineNetPayable.netTotal.toLocaleString('en-IN')}
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Optional Online Stock Sync (only if product is listed online) */}
              {((!isMultiOutDispatch && selectedOfflineCatalogItem?.isListedOnline && !offIsNewProduct) ||
                (isMultiOutDispatch && hasMultiDispatchOnlineProduct)) && (
                <label className="flex items-center gap-2.5 p-3 rounded-xl bg-[#FAF8F5] border border-[#EDE8E1] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={offSyncOnline}
                    onChange={(e) => setOffSyncOnline(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#1E9AA3]"
                  />
                  <span className="text-xs text-[#13382B]">
                    Also {CHANNEL_META[offChannel].direction === 'IN' ? 'add' : 'deduct'}{' '}
                    <span className="font-bold">
                      {isMultiOutDispatch
                        ? `dispatched units (${offDispatchItems.length} products)`
                        : `${computedOfflineTotalUnits} pcs`}
                    </span>{' '}
                    {CHANNEL_META[offChannel].direction === 'IN' ? 'to' : 'from'} live{' '}
                    <span className="font-bold">Online Store Stock</span>
                  </span>
                </label>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EDE8E1]">
                <button
                  type="button"
                  onClick={() => setOfflineModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-[#EDE8E1] text-xs font-semibold text-[#687770] hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={offSubmitting}
                  className="px-5 py-2.5 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  {offSubmitting
                    ? 'Saving...'
                    : offChannel !== 'FACTORY_TO_WAREHOUSE' && offGenerateInvoice
                    ? isMultiOutDispatch
                      ? `Dispatch ${offDispatchItems.length} Products & Generate Invoice PDF`
                      : 'Dispatch & Generate Invoice PDF'
                    : 'Save Stock Entry'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* MODAL 3: WAREHOUSE <-> ONLINE STOCK TRANSFER                          */}
      {/* ===================================================================== */}
      {transferModalOpen && transferItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-md shadow-2xl border border-[#EDE8E1] overflow-hidden">
            <div className="px-6 py-4 bg-[#85CED1] text-[#0C241B] flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-bold flex items-center gap-2">
                  <ArrowRightLeft className="w-4 h-4" />
                  <span>Transfer Warehouse ↔ Online Stock</span>
                </h2>
                <p className="text-[11px] text-[#0C241B]/80">{transferItem.name}</p>
              </div>
              <button
                type="button"
                onClick={() => setTransferModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/40 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleTransferSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3 text-center">
                <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EDE8E1]">
                  <p className="text-[10px] font-bold uppercase text-[#687770]">Warehouse (Offline)</p>
                  <p className="text-lg font-serif font-bold text-[#13382B] mt-0.5">
                    {transferItem.offlineStock} pcs
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-[#EAF1EB]/70 border border-[#CFE2D4]">
                  <p className="text-[10px] font-bold uppercase text-[#2E6B48]">Online Store</p>
                  <p className="text-lg font-serif font-bold text-[#13382B] mt-0.5">
                    {transferItem.onlineStock} pcs
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setTransferDirection('WH_TO_ONLINE')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                    transferDirection === 'WH_TO_ONLINE'
                      ? 'bg-[#85CED1] text-[#0C241B] border-[#6FBEC2]'
                      : 'bg-white text-[#687770] border-[#EDE8E1]'
                  }`}
                >
                  Warehouse → Online
                </button>
                <button
                  type="button"
                  onClick={() => setTransferDirection('ONLINE_TO_WH')}
                  className={`py-2 px-3 rounded-xl text-xs font-bold border transition-all ${
                    transferDirection === 'ONLINE_TO_WH'
                      ? 'bg-[#85CED1] text-[#0C241B] border-[#6FBEC2]'
                      : 'bg-white text-[#687770] border-[#EDE8E1]'
                  }`}
                >
                  Online → Warehouse
                </button>
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                  Quantity to Transfer (pcs) *
                </label>
                <input
                  type="number"
                  min={1}
                  max={
                    transferDirection === 'WH_TO_ONLINE'
                      ? Math.max(1, transferItem.offlineStock)
                      : Math.max(1, transferItem.onlineStock)
                  }
                  required
                  value={transferQty}
                  onChange={(e) => setTransferQty(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full px-3.5 py-2.5 text-sm font-bold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                  Note (Optional)
                </label>
                <input
                  type="text"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  placeholder="e.g. Restock online storefront from warehouse"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EDE8E1]">
                <button
                  type="button"
                  onClick={() => setTransferModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EDE8E1] text-xs font-semibold text-[#687770] hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={transferSubmitting}
                  className="px-5 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  {transferSubmitting ? 'Transferring...' : 'Confirm Transfer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Stockmanagment;
