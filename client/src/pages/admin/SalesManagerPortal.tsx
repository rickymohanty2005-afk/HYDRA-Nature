import React, { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Store,
  Boxes,
  Receipt,
  IndianRupee,
  ShoppingBag,
  Plus,
  Trash2,
  Download,
  RefreshCw,
  Search,
  Calendar,
  User,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  CreditCard,
  Users,
} from 'lucide-react';
import { CrmWorkspace } from '../../components/admin/CrmWorkspace';
import {
  salesStoreService,
  SalesStore,
  SalesStoreInventoryItem,
  SalesStoreInvoice,
} from '../../services/salesStoreService';
import { downloadStoreVisitInvoicePdf } from '../../utils/invoiceGenerator';
import { getTodayISO } from '../../utils/stockSync';
import { HydraHaloLoader } from '../../components/common/HydraHaloLoader';

interface InvoiceLineDraft {
  key: string; // `${warehouseId}::${batchNo}`
  warehouseId: string;
  productName: string;
  hsn: string;
  batchNo: string;
  size: string;
  quantity: number;
  unitPrice: number;
}

export const SalesManagerPortal: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const queryStoreId = searchParams.get('storeId') || undefined;
  const tabParam = searchParams.get('tab');

  const [activeTab, setActiveTab] = useState<'invoice' | 'stock' | 'history' | 'crm'>(
    tabParam === 'crm' || tabParam === 'stock' || tabParam === 'history' ? tabParam : 'invoice'
  );

  useEffect(() => {
    if (tabParam === 'crm' || tabParam === 'stock' || tabParam === 'history' || tabParam === 'invoice') {
      setActiveTab(tabParam);
    }
  }, [tabParam]);

  const handleTabChange = (tab: 'invoice' | 'stock' | 'history' | 'crm') => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    next.set('tab', tab);
    setSearchParams(next, { replace: true });
  };
  const [store, setStore] = useState<SalesStore | null>(null);
  const [invoices, setInvoices] = useState<SalesStoreInvoice[]>([]);
  const [stats, setStats] = useState({
    totalInvoices: 0,
    totalRevenue: 0,
    totalUnitsSold: 0,
    totalAvailableUnits: 0,
    totalDispatchedUnits: 0,
    skuCount: 0,
  });
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Search filters
  const [productSearch, setProductSearch] = useState('');
  const [historySearch, setHistorySearch] = useState('');

  // Invoice form state
  const [invoiceDate, setInvoiceDate] = useState(getTodayISO());
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerAddress, setCustomerAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'upi' | 'card' | 'netbanking'>('cash');
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending'>('paid');
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [taxRate, setTaxRate] = useState<number>(0);
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<InvoiceLineDraft[]>([
    {
      key: '',
      warehouseId: '',
      productName: '',
      hsn: '',
      batchNo: '',
      size: '50ml',
      quantity: 1,
      unitPrice: 0,
    },
  ]);
  const [submitting, setSubmitting] = useState(false);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const fetchDashboard = async () => {
    try {
      setLoading(true);
      setErrorMsg(null);
      const data = await salesStoreService.getMyStoreDashboard(queryStoreId);
      setStore(data.store);
      setInvoices(data.invoices || []);
      setStats(data.stats);
    } catch (err: any) {
      setErrorMsg(
        err?.response?.data?.message || err?.message || 'Could not load Sales / Store dashboard.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, [queryStoreId]);

  const inventory = store?.inventory || [];

  const filteredInventory = useMemo(() => {
    const q = productSearch.trim().toLowerCase();
    if (!q) return inventory;
    return inventory.filter((it) =>
      `${it.productName} ${it.batchNo} ${it.hsn} ${it.category}`.toLowerCase().includes(q)
    );
  }, [inventory, productSearch]);

  const filteredInvoices = useMemo(() => {
    const q = historySearch.trim().toLowerCase();
    if (!q) return invoices;
    return invoices.filter((inv) =>
      `${inv.invoiceNumber} ${inv.customerName} ${inv.customerPhone} ${inv.invoiceDate} ${inv.items
        .map((i) => i.productName)
        .join(' ')}`
        .toLowerCase()
        .includes(q)
    );
  }, [invoices, historySearch]);

  const makeKey = (it: SalesStoreInventoryItem) => `${it.warehouseId}::${it.batchNo}`;

  const handleQuickAttach = (item: SalesStoreInventoryItem) => {
    if (item.availableQty <= 0) {
      setErrorMsg(`"${item.productName}" (Batch ${item.batchNo}) is out of stock in this store.`);
      return;
    }
    setErrorMsg(null);
    const key = makeKey(item);
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.key === key);
      if (idx !== -1) {
        const nextQty = Math.min(item.availableQty, prev[idx].quantity + 1);
        return prev.map((l, i) => (i === idx ? { ...l, quantity: nextQty } : l));
      }
      const draft: InvoiceLineDraft = {
        key,
        warehouseId: item.warehouseId,
        productName: item.productName,
        hsn: item.hsn,
        batchNo: item.batchNo,
        size: item.size || '50ml',
        quantity: 1,
        unitPrice: item.unitPrice,
      };
      if (prev.length === 1 && !prev[0].warehouseId) {
        return [draft];
      }
      return [...prev, draft];
    });
  };

  const handleSelectLineProduct = (lineIdx: number, selectedKey: string) => {
    const found = inventory.find((it) => makeKey(it) === selectedKey);
    if (!found) return;
    setLines((prev) =>
      prev.map((l, i) =>
        i === lineIdx
          ? {
              key: selectedKey,
              warehouseId: found.warehouseId,
              productName: found.productName,
              hsn: found.hsn,
              batchNo: found.batchNo,
              size: found.size || '50ml',
              quantity: Math.min(Math.max(1, l.quantity), Math.max(1, found.availableQty)),
              unitPrice: found.unitPrice,
            }
          : l
      )
    );
  };

  const handleAddLine = () => {
    setLines((prev) => [
      ...prev,
      {
        key: '',
        warehouseId: '',
        productName: '',
        hsn: '',
        batchNo: '',
        size: '50ml',
        quantity: 1,
        unitPrice: 0,
      },
    ]);
  };

  const handleRemoveLine = (idx: number) => {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, i) => i !== idx));
  };

  const subtotal = lines.reduce(
    (s, l) => s + (Number(l.quantity) || 1) * (Number(l.unitPrice) || 0),
    0
  );
  const appliedDiscount = Math.min(subtotal, Math.max(0, Number(discountAmount) || 0));
  const taxable = Math.max(0, subtotal - appliedDiscount);
  const taxAmount = taxRate > 0 ? Math.round(taxable * (taxRate / 100) * 100) / 100 : 0;
  const totalPayable = Math.max(0, Math.round((taxable + taxAmount) * 100) / 100);

  const downloadPdfForStoreInvoice = async (inv: SalesStoreInvoice) => {
    await downloadStoreVisitInvoicePdf({
      _id: inv._id,
      invoiceNumber: inv.invoiceNumber,
      createdAt: inv.invoiceDate ? new Date(inv.invoiceDate).toISOString() : inv.createdAt,
      customerName: inv.customerName,
      customerPhone: inv.customerPhone,
      customerEmail: inv.customerEmail,
      customerAddress: inv.customerAddress,
      storeLocation: `${inv.storeNo} — ${inv.storeName}`,
      servedByName: inv.createdByName,
      items: inv.items.map((it) => ({
        name: it.productName,
        sku: `HSN-${it.hsn} | Batch ${it.batchNo}`,
        size: it.size,
        quantity: it.quantity,
        unitPrice: it.unitPrice,
        total: it.total,
      })),
      subtotal: inv.subtotal,
      discountAmount: inv.discountAmount,
      taxRate: inv.taxRate,
      taxAmount: inv.taxAmount,
      totalAmount: inv.totalAmount,
      paymentMethod: inv.paymentMethod,
      paymentStatus: inv.paymentStatus,
    });
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!customerName.trim() || !customerPhone.trim()) {
      setErrorMsg('Customer name and phone number are required.');
      return;
    }

    const validLines = lines.filter((l) => l.warehouseId && l.quantity > 0);
    if (validLines.length === 0) {
      setErrorMsg('Please select at least one product from your store stock.');
      return;
    }

    try {
      setSubmitting(true);
      const res = await salesStoreService.createStoreInvoice({
        storeId: queryStoreId,
        invoiceDate,
        customerName: customerName.trim(),
        customerPhone: customerPhone.trim(),
        customerEmail: customerEmail.trim(),
        customerAddress: customerAddress.trim(),
        items: validLines.map((l) => ({
          warehouseId: l.warehouseId,
          productName: l.productName,
          batchNo: l.batchNo,
          quantity: Number(l.quantity) || 1,
          unitPrice: Number(l.unitPrice) || 0,
        })),
        discountAmount: appliedDiscount,
        taxRate: Number(taxRate) || 0,
        paymentMethod,
        paymentStatus,
        notes: notes.trim(),
      });

      setSuccessMsg(
        `Invoice ${res.invoice.invoiceNumber} saved! Store stock auto-reduced. Downloading PDF...`
      );
      await downloadPdfForStoreInvoice(res.invoice);

      // Reset form
      setCustomerName('');
      setCustomerPhone('');
      setCustomerEmail('');
      setCustomerAddress('');
      setDiscountAmount(0);
      setNotes('');
      setLines([
        {
          key: '',
          warehouseId: '',
          productName: '',
          hsn: '',
          batchNo: '',
          size: '50ml',
          quantity: 1,
          unitPrice: 0,
        },
      ]);

      await fetchDashboard();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || err?.message || 'Failed to generate invoice.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDownloadFromHistory = async (inv: SalesStoreInvoice) => {
    try {
      setDownloadingId(inv._id);
      await downloadPdfForStoreInvoice(inv);
    } finally {
      setDownloadingId(null);
    }
  };

  const handleDeleteInvoice = async (inv: SalesStoreInvoice) => {
    if (!window.confirm(`Delete invoice ${inv.invoiceNumber} and restore stock to ${store?.storeNo}?`)) {
      return;
    }
    try {
      await salesStoreService.deleteStoreInvoice(inv._id);
      setSuccessMsg(`Invoice ${inv.invoiceNumber} deleted and stock restored.`);
      await fetchDashboard();
    } catch (err: any) {
      setErrorMsg(err?.response?.data?.message || 'Could not delete invoice.');
    }
  };

  if (loading && !store) {
    return (
      <HydraHaloLoader label="Loading your Sales / Store Dashboard" />
    );
  }

  if (!store) {
    return (
      <div className="bg-white rounded-3xl border border-[#EDE8E1] p-10 text-center space-y-3">
        <Store className="w-10 h-10 text-red-400 mx-auto" />
        <h2 className="font-serif text-xl font-bold text-[#13382B]">No Store Assigned</h2>
        <p className="text-xs text-gray-500">{errorMsg || 'Please contact the administrator.'}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="px-3 py-1 rounded-xl bg-[#13382B] text-white font-mono font-bold text-xs">
              {store.storeNo}
            </span>
            <h1 className="font-serif text-2xl font-bold text-[#13382B]">{store.storeName}</h1>
            <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[#EAF1EB] text-[#2E6B48] border border-[#CFE2D4]">
              Sales Manager: {store.managerName}
            </span>
          </div>
          <p className="text-xs text-[#687770] mt-1">
            Manage Warehouse-dispatched products, units, batch &amp; price, and generate customer invoices with automatic stock reduction.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start lg:self-auto">
          <button
            type="button"
            onClick={fetchDashboard}
            className="px-3 py-2 rounded-xl bg-white border border-[#EDE8E1] text-xs font-semibold text-[#13382B] hover:border-[#85CED1] flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <div className="inline-flex flex-wrap bg-[#FAF8F5] p-1 rounded-2xl border border-[#EDE8E1]">
            <button
              type="button"
              onClick={() => handleTabChange('invoice')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeTab === 'invoice' ? 'bg-[#85CED1] text-[#0C241B] shadow-xs' : 'text-gray-600'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              Generate Invoice
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('stock')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeTab === 'stock' ? 'bg-[#85CED1] text-[#0C241B] shadow-xs' : 'text-gray-600'
              }`}
            >
              <Boxes className="w-3.5 h-3.5" />
              Store Stock ({inventory.length})
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('history')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeTab === 'history' ? 'bg-[#85CED1] text-[#0C241B] shadow-xs' : 'text-gray-600'
              }`}
            >
              <Receipt className="w-3.5 h-3.5" />
              Invoices ({stats.totalInvoices})
            </button>
            <button
              type="button"
              onClick={() => handleTabChange('crm')}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all ${
                activeTab === 'crm' ? 'bg-[#85CED1] text-[#0C241B] shadow-xs' : 'text-gray-600'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              CRM &amp; Leads
            </button>
          </div>
        </div>
      </div>

      {/* KPI Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-[#EDE8E1] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Available Store Stock</span>
            <Boxes className="w-4 h-4 text-[#2E6B48]" />
          </div>
          <p className="text-2xl font-serif font-bold text-[#13382B] mt-2">
            {stats.totalAvailableUnits.toLocaleString('en-IN')} pcs
          </p>
          <p className="text-[11px] text-gray-400 mt-1">
            Dispatched from WH: {stats.totalDispatchedUnits} pcs
          </p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#EDE8E1] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Units Sold</span>
            <ShoppingBag className="w-4 h-4 text-[#1E9AA3]" />
          </div>
          <p className="text-2xl font-serif font-bold text-[#13382B] mt-2">
            {stats.totalUnitsSold.toLocaleString('en-IN')} pcs
          </p>
          <p className="text-[11px] text-gray-400 mt-1">Auto-reduced from store stock</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#EDE8E1] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Store Revenue</span>
            <IndianRupee className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="text-2xl font-serif font-bold text-emerald-700 mt-2">
            ₹{stats.totalRevenue.toLocaleString('en-IN')}
          </p>
          <p className="text-[11px] text-gray-400 mt-1">Total billed value</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-[#EDE8E1] shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-gray-500">Generated Invoices</span>
            <Receipt className="w-4 h-4 text-[#13382B]" />
          </div>
          <p className="text-2xl font-serif font-bold text-[#13382B] mt-2">{stats.totalInvoices}</p>
          <p className="text-[11px] text-gray-400 mt-1">Store No: {store.storeNo}</p>
        </div>
      </div>

      {/* Banners */}
      {successMsg && (
        <div className="p-4 bg-[#EAF1EB] border border-[#B8DAC2] rounded-2xl text-xs font-medium text-[#2E6B48] flex items-center justify-between">
          <span className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {successMsg}
          </span>
          <button onClick={() => setSuccessMsg(null)} className="font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}
      {errorMsg && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-2xl text-xs font-medium text-red-700 flex items-center justify-between">
          <span className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4" />
            {errorMsg}
          </span>
          <button onClick={() => setErrorMsg(null)} className="font-bold hover:underline">
            Dismiss
          </button>
        </div>
      )}

      {/* TAB 1: GENERATE INVOICE & AUTO-REDUCE STORE STOCK */}
      {activeTab === 'invoice' && (
        <form onSubmit={handleCreateInvoice} className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 space-y-6">
            {/* Invoice Date & Customer Details */}
            <div className="bg-white rounded-3xl p-6 border border-[#EDE8E1] shadow-sm space-y-4">
              <h2 className="font-serif text-base font-bold text-[#13382B] flex items-center gap-2 pb-3 border-b border-[#EDE8E1]">
                <User className="w-4 h-4 text-[#2E6B48]" />
                <span>Invoice Date &amp; Customer Details</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Invoice Date *
                  </label>
                  <div className="relative">
                    <Calendar className="w-3.5 h-3.5 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="date"
                      required
                      value={invoiceDate}
                      onChange={(e) => setInvoiceDate(e.target.value)}
                      className="w-full pl-9 pr-3 py-2.5 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs font-semibold focus:outline-none focus:border-[#13382B]"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Ananya Sharma"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs focus:outline-none focus:border-[#13382B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Phone Number *
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98765 43210"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs focus:outline-none focus:border-[#13382B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Customer Email (Optional)
                  </label>
                  <input
                    type="email"
                    placeholder="customer@gmail.com"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs focus:outline-none focus:border-[#13382B]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Customer Address (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="City / Street address"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs focus:outline-none focus:border-[#13382B]"
                  />
                </div>
              </div>
            </div>

            {/* Automatic Attached Store Products Selector */}
            <div className="bg-white rounded-3xl p-6 border border-[#EDE8E1] shadow-sm space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#EDE8E1]">
                <div>
                  <h2 className="font-serif text-base font-bold text-[#13382B] flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-[#2E6B48]" />
                    <span>Dispatched Store Products — Select to Auto-Fill</span>
                  </h2>
                  <p className="text-[11px] text-gray-400">
                    Click any product dispatched to {store.storeNo} to auto-fetch batch, HSN &amp; price.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleAddLine}
                  className="px-3 py-1.5 bg-[#EAF1EB] text-[#2E6B48] hover:bg-[#d8e8dc] rounded-xl text-xs font-bold flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Row
                </button>
              </div>

              {/* Quick-pick cards */}
              {inventory.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-[#FAF8F5] border border-[#EDE8E1] text-xs text-gray-500">
                  No products have been dispatched from Warehouse to {store.storeNo} yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 max-h-48 overflow-y-auto pr-1">
                  {inventory.map((it) => {
                    const key = makeKey(it);
                    const attached = lines.find((l) => l.key === key);
                    return (
                      <button
                        type="button"
                        key={key}
                        disabled={it.availableQty <= 0}
                        onClick={() => handleQuickAttach(it)}
                        className={`p-2.5 rounded-xl border text-left transition-all disabled:opacity-45 ${
                          attached
                            ? 'bg-[#EAF1EB] border-[#2E6B48] shadow-xs'
                            : 'bg-[#FAF8F5] border-[#EDE8E1] hover:border-[#85CED1] hover:bg-white'
                        }`}
                      >
                        <p className="text-xs font-bold text-[#13382B] truncate">{it.productName}</p>
                        <p className="text-[10px] font-mono text-gray-500">
                          Batch {it.batchNo} · HSN {it.hsn}
                        </p>
                        <div className="flex items-center justify-between mt-1.5">
                          <span className="text-[11px] font-bold text-[#13382B]">₹{it.unitPrice}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                              it.availableQty <= 0
                                ? 'bg-red-100 text-red-700'
                                : 'bg-emerald-100 text-emerald-700'
                            }`}
                          >
                            Stock: {it.availableQty}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Selected Line Items */}
              <div className="space-y-3 pt-2">
                {lines.map((line, idx) => {
                  const invMatch = inventory.find((it) => makeKey(it) === line.key);
                  return (
                    <div
                      key={idx}
                      className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EDE8E1] space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-gray-700">
                        <div className="flex items-center gap-2">
                          <span>Item #{idx + 1}</span>
                          {invMatch && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#EAF1EB] text-[#2E6B48]">
                              Store Stock: {invMatch.availableQty} →{' '}
                              {Math.max(0, invMatch.availableQty - (Number(line.quantity) || 1))} pcs
                            </span>
                          )}
                        </div>
                        {lines.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(idx)}
                            className="text-red-500 hover:text-red-700 text-[11px] flex items-center gap-1"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                        <div className="sm:col-span-5">
                          <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                            Select Store Product *
                          </label>
                          <select
                            required
                            value={line.key}
                            onChange={(e) => handleSelectLineProduct(idx, e.target.value)}
                            className="w-full px-3 py-2 bg-white border border-[#EDE8E1] rounded-xl text-xs font-semibold text-[#13382B]"
                          >
                            <option value="">Choose Dispatched Product...</option>
                            {inventory.map((it) => (
                              <option
                                key={makeKey(it)}
                                value={makeKey(it)}
                                disabled={it.availableQty <= 0}
                              >
                                {it.productName} (Batch {it.batchNo}) — ₹{it.unitPrice} · Avail:{' '}
                                {it.availableQty} pcs
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                            Batch / HSN
                          </label>
                          <input
                            type="text"
                            readOnly
                            value={line.batchNo ? `${line.batchNo}` : '—'}
                            className="w-full px-2.5 py-2 bg-stone-100 border border-[#EDE8E1] rounded-xl text-[11px] font-mono text-gray-600"
                          />
                        </div>

                        <div className="sm:col-span-2">
                          <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                            Price (₹)
                          </label>
                          <input
                            type="number"
                            min={0}
                            required
                            value={line.unitPrice}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((l, i) =>
                                  i === idx ? { ...l, unitPrice: Math.max(0, Number(e.target.value) || 0) } : l
                                )
                              )
                            }
                            className="w-full px-2.5 py-2 bg-white border border-[#EDE8E1] rounded-xl text-xs font-bold"
                          />
                        </div>

                        <div className="sm:col-span-1">
                          <label className="block text-[11px] font-semibold text-gray-600 mb-1">
                            Qty
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={invMatch ? Math.max(1, invMatch.availableQty) : undefined}
                            required
                            value={line.quantity}
                            onChange={(e) =>
                              setLines((prev) =>
                                prev.map((l, i) =>
                                  i === idx
                                    ? { ...l, quantity: Math.max(1, parseInt(e.target.value, 10) || 1) }
                                    : l
                                )
                              )
                            }
                            className="w-full px-2 py-2 bg-white border border-[#EDE8E1] rounded-xl text-xs font-bold text-center"
                          />
                        </div>

                        <div className="sm:col-span-2 text-right">
                          <span className="block text-[10px] text-gray-400">Line Total</span>
                          <span className="text-sm font-bold text-[#13382B]">
                            ₹{(line.quantity * line.unitPrice).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Payment & Notes */}
            <div className="bg-white rounded-3xl p-6 border border-[#EDE8E1] shadow-sm space-y-4">
              <h2 className="font-serif text-base font-bold text-[#13382B] flex items-center gap-2 pb-3 border-b border-[#EDE8E1]">
                <CreditCard className="w-4 h-4 text-[#2E6B48]" />
                <span>Payment Details</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Payment Mode
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(
                      [
                        { id: 'cash', label: 'Cash' },
                        { id: 'upi', label: 'UPI / QR' },
                        { id: 'card', label: 'Card' },
                        { id: 'netbanking', label: 'Bank Transfer' },
                      ] as const
                    ).map((pm) => (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => setPaymentMethod(pm.id)}
                        className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                          paymentMethod === pm.id
                            ? 'bg-[#85CED1] text-[#0C241B] border-[#6FBEC2]'
                            : 'bg-[#FAF8F5] text-gray-700 border-[#EDE8E1]'
                        }`}
                      >
                        {pm.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    Payment Status
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setPaymentStatus('paid')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                        paymentStatus === 'paid'
                          ? 'bg-emerald-600 text-white border-emerald-600'
                          : 'bg-[#FAF8F5] text-gray-700 border-[#EDE8E1]'
                      }`}
                    >
                      Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => setPaymentStatus('pending')}
                      className={`py-2 px-3 rounded-xl text-xs font-bold border ${
                        paymentStatus === 'pending'
                          ? 'bg-amber-600 text-white border-amber-600'
                          : 'bg-[#FAF8F5] text-gray-700 border-[#EDE8E1]'
                      }`}
                    >
                      Pending
                    </button>
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Bill remark or consultation memo..."
                    className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Right Summary Card */}
          <div className="lg:col-span-4">
            <div className="bg-white rounded-3xl p-6 border border-[#EDE8E1] shadow-md sticky top-6 space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#EDE8E1]">
                <h3 className="font-serif text-base font-bold text-[#13382B]">Invoice Summary</h3>
                <span className="text-[10px] font-mono text-gray-400">{store.storeNo}</span>
              </div>

              <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#EDE8E1] text-xs space-y-1">
                <p className="font-bold text-[#13382B]">{customerName.trim() || 'Walk-in Customer'}</p>
                <p className="text-[11px] text-gray-500">{customerPhone.trim() || 'Phone not entered'}</p>
                <p className="text-[10px] text-gray-400">Date: {invoiceDate}</p>
              </div>

              <div className="space-y-3 pt-2 border-t border-gray-100">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Discount (₹)</label>
                  <input
                    type="number"
                    min={0}
                    value={discountAmount || ''}
                    onChange={(e) => setDiscountAmount(Math.max(0, Number(e.target.value) || 0))}
                    placeholder="0"
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">GST Rate</label>
                  <select
                    value={taxRate}
                    onChange={(e) => setTaxRate(Number(e.target.value) || 0)}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs"
                  >
                    <option value={0}>0% — GST Inclusive</option>
                    <option value={5}>5% GST</option>
                    <option value={12}>12% GST</option>
                    <option value={18}>18% GST</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2 pt-3 border-t border-gray-100 text-xs">
                <div className="flex justify-between text-gray-500">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                {appliedDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Discount</span>
                    <span>-₹{appliedDiscount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                {taxAmount > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <span>GST ({taxRate}%)</span>
                    <span>+₹{taxAmount.toLocaleString('en-IN')}</span>
                  </div>
                )}
                <div className="flex justify-between text-base font-serif font-bold text-[#13382B] pt-2 border-t border-[#EDE8E1]">
                  <span>Total Payable</span>
                  <span className="text-xl">₹{totalPayable.toLocaleString('en-IN')}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-3.5 bg-[#85CED1] text-[#0C241B] rounded-2xl text-xs font-bold tracking-wider hover:bg-[#6FBEC2] transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50"
              >
                <Download className="w-4 h-4" />
                <span>{submitting ? 'SAVING & GENERATING...' : 'SAVE & GENERATE INVOICE PDF'}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* TAB 2: STORE STOCK LISTING (WAREHOUSE DISPATCHED) */}
      {activeTab === 'stock' && (
        <div className="bg-white rounded-3xl border border-[#EDE8E1] p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-serif text-lg font-bold text-[#13382B]">
              {store.storeNo} Dispatched Products &amp; Batches
            </h2>
            <div className="relative sm:w-64">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search product, batch, HSN..."
                value={productSearch}
                onChange={(e) => setProductSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs"
              />
            </div>
          </div>

          {filteredInventory.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">No dispatched products found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#EDE8E1] text-[11px] font-bold text-gray-500 uppercase">
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Batch &amp; HSN</th>
                    <th className="py-3 px-4 text-right">Unit Price</th>
                    <th className="py-3 px-4 text-center">Dispatched</th>
                    <th className="py-3 px-4 text-center">Sold</th>
                    <th className="py-3 px-4 text-center">Available</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE8E1]">
                  {filteredInventory.map((it) => (
                    <tr key={makeKey(it)} className="hover:bg-[#FAF8F5]/70">
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#13382B]">{it.productName}</p>
                        <p className="text-[10px] text-gray-500">
                          {it.category} · {it.size}
                        </p>
                      </td>
                      <td className="py-3 px-4 font-mono">
                        <span className="px-2 py-0.5 rounded bg-[#FAF8F5] border border-[#EDE8E1]">
                          {it.batchNo}
                        </span>
                        <span className="ml-1.5 text-[10px] text-gray-500">HSN {it.hsn}</span>
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-[#13382B]">
                        ₹{it.unitPrice.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-emerald-700">
                        +{it.dispatchedQty}
                      </td>
                      <td className="py-3 px-4 text-center font-semibold text-indigo-700">
                        -{it.soldQty}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full font-bold ${
                            it.availableQty <= 0
                              ? 'bg-red-50 text-red-700'
                              : 'bg-[#EAF1EB] text-[#2E6B48]'
                          }`}
                        >
                          {it.availableQty} pcs
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          disabled={it.availableQty <= 0}
                          onClick={() => {
                            handleQuickAttach(it);
                            setActiveTab('invoice');
                          }}
                          className="px-3 py-1.5 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-[11px] font-bold disabled:opacity-40"
                        >
                          Sell / Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 3: STORE INVOICES ARCHIVE */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-3xl border border-[#EDE8E1] p-6 shadow-sm space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-serif text-lg font-bold text-[#13382B]">
              {store.storeNo} Generated Invoices
            </h2>
            <div className="relative sm:w-72">
              <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search invoice #, customer, phone..."
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] border border-[#EDE8E1] rounded-xl text-xs"
              />
            </div>
          </div>

          {filteredInvoices.length === 0 ? (
            <p className="text-xs text-gray-500 py-8 text-center">No invoices generated yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#EDE8E1] text-[11px] font-bold text-gray-500 uppercase">
                    <th className="py-3 px-4">Invoice # &amp; Date</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4">Items Sold</th>
                    <th className="py-3 px-4">Payment</th>
                    <th className="py-3 px-4 text-right">Amount</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDE8E1]">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv._id} className="hover:bg-[#FAF8F5]/70">
                      <td className="py-3 px-4 font-mono font-bold text-[#13382B]">
                        {inv.invoiceNumber}
                        <span className="block text-[10px] font-sans font-normal text-gray-400">
                          {inv.invoiceDate}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-[#13382B]">{inv.customerName}</p>
                        <p className="text-[11px] text-gray-500">{inv.customerPhone}</p>
                      </td>
                      <td className="py-3 px-4 max-w-xs truncate">
                        {inv.items.map((it) => `${it.productName} (${it.quantity})`).join(', ')}
                      </td>
                      <td className="py-3 px-4 uppercase font-bold text-[10px]">
                        {inv.paymentMethod} · {inv.paymentStatus}
                      </td>
                      <td className="py-3 px-4 text-right font-serif font-bold text-[#13382B]">
                        ₹{inv.totalAmount.toLocaleString('en-IN')}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={downloadingId === inv._id}
                            onClick={() => handleDownloadFromHistory(inv)}
                            className="px-3 py-1.5 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-[11px] font-bold inline-flex items-center gap-1"
                          >
                            <Download className="w-3.5 h-3.5" />
                            PDF
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteInvoice(inv)}
                            className="p-1.5 rounded-lg text-red-500 hover:bg-red-50"
                            title="Delete invoice & restore store stock"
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

      {/* TAB 4: CRM & LEADS (Per-Store Scoped) */}
      {activeTab === 'crm' && (
        <CrmWorkspace mode="sales_manager" storeIdQuery={queryStoreId} />
      )}
    </div>
  );
};

export default SalesManagerPortal;
