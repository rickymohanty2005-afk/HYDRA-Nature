import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Plus,
  Truck,
  Mail,
  Lock,
  User,
  Phone,
  MapPin,
  Trash2,
  X,
  RefreshCw,
  ExternalLink,
  Warehouse,
  CheckCircle2,
  AlertTriangle,
  Eye,
  EyeOff,
  Boxes,
  IndianRupee,
  Receipt,
} from 'lucide-react';
import { salesStoreService, SalesStore } from '../../services/salesStoreService';
import { HydraHaloLoader } from '../../components/common/HydraHaloLoader';
import {
  MergedWarehouseItem,
  getTodayISO,
  hydrateStockFromDatabase,
  emitStockSyncEvent,
} from '../../utils/stockSync';

interface SalesStorePanelProps {
  mergedCatalog: MergedWarehouseItem[];
  onWarehouseStockChanged: () => void;
  onStoreCountChange?: (count: number) => void;
}

export const SalesStorePanel: React.FC<SalesStorePanelProps> = ({
  mergedCatalog,
  onWarehouseStockChanged,
  onStoreCountChange,
}) => {
  const [stores, setStores] = useState<SalesStore[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // Add Store / Sales Manager Modal
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [unitType, setUnitType] = useState<'Store' | 'Sales Person'>('Store');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'Store' | 'Sales Person'>('ALL');
  const [storeNo, setStoreNo] = useState('');
  const [storeName, setStoreName] = useState('');
  const [location, setLocation] = useState('');
  const [managerName, setManagerName] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [managerPhone, setManagerPhone] = useState('');
  const [creating, setCreating] = useState(false);

  // Dispatch Warehouse Stock to Store Modal
  const [dispatchModalOpen, setDispatchModalOpen] = useState(false);
  const [targetStore, setTargetStore] = useState<SalesStore | null>(null);
  const [dispWarehouseId, setDispWarehouseId] = useState('');
  const [dispQty, setDispQty] = useState<number>(10);
  const [dispBatchNo, setDispBatchNo] = useState('');
  const [dispUnitPrice, setDispUnitPrice] = useState<number>(0);
  const [dispDate, setDispDate] = useState(getTodayISO());
  const [dispNotes, setDispNotes] = useState('');
  const [dispatching, setDispatching] = useState(false);

  const showToast = (message: string, type: 'success' | 'error' = 'success') => {
    setToast({ type, message });
    setTimeout(() => setToast(null), 3500);
  };

  const fetchStores = async () => {
    try {
      setLoading(true);
      const list = await salesStoreService.getAllStores();
      setStores(list);
      onStoreCountChange?.(list.length);
    } catch (err: any) {
      console.error('Failed to load sales stores:', err);
      showToast(err?.response?.data?.message || 'Failed to load sales/stores', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStores();
  }, []);

  const openAddStoreModal = () => {
    const nextNum = stores.length + 1;
    setUnitType('Store');
    setStoreNo(`STR-${String(nextNum).padStart(3, '0')}`);
    setStoreName('');
    setLocation('');
    setManagerName('');
    setManagerEmail('');
    setPassword('');
    setShowPassword(false);
    setManagerPhone('');
    setAddModalOpen(true);
  };

  const handleSelectUnitType = (nextType: 'Store' | 'Sales Person') => {
    setUnitType(nextType);
    const nextNum = stores.length + 1;
    if (nextType === 'Sales Person' && storeNo.startsWith('STR-')) {
      setStoreNo(`SLS-${String(nextNum).padStart(3, '0')}`);
    } else if (nextType === 'Store' && storeNo.startsWith('SLS-')) {
      setStoreNo(`STR-${String(nextNum).padStart(3, '0')}`);
    }
  };

  const handleCreateStore = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setCreating(true);
      await salesStoreService.createStore({
        unitType,
        storeNo: storeNo.trim().toUpperCase(),
        storeName: storeName.trim(),
        location: location.trim(),
        managerName: managerName.trim(),
        managerEmail: managerEmail.trim().toLowerCase(),
        password,
        managerPhone: managerPhone.trim(),
      });
      setAddModalOpen(false);
      showToast(
        `${unitType} ${storeNo.trim().toUpperCase()} created! Sales Manager can now log in at /auth with ${managerEmail.trim().toLowerCase()}`
      );
      await fetchStores();
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Failed to create store', 'error');
    } finally {
      setCreating(false);
    }
  };

  const openDispatchModal = (store: SalesStore) => {
    setTargetStore(store);
    const firstAvailable = mergedCatalog.find((m) => m.offlineStock > 0) || mergedCatalog[0];
    if (firstAvailable) {
      setDispWarehouseId(firstAvailable.warehouseId);
      setDispBatchNo(firstAvailable.batchNo);
      setDispUnitPrice(firstAvailable.unitPrice);
      setDispQty(Math.min(10, Math.max(1, firstAvailable.offlineStock)));
    } else {
      setDispWarehouseId('');
      setDispBatchNo('HYD-WH01');
      setDispUnitPrice(0);
      setDispQty(1);
    }
    setDispDate(getTodayISO());
    setDispNotes('');
    setDispatchModalOpen(true);
  };

  const handleDispatchProductChange = (whId: string) => {
    setDispWarehouseId(whId);
    const found = mergedCatalog.find((m) => m.warehouseId === whId);
    if (!found) return;
    setDispBatchNo(found.batchNo);
    setDispUnitPrice(found.unitPrice);
    setDispQty(Math.min(10, Math.max(1, found.offlineStock)));
  };

  const selectedWhItem = mergedCatalog.find((m) => m.warehouseId === dispWarehouseId) || null;

  const handleDispatchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetStore || !selectedWhItem) {
      showToast('Please select a warehouse product.', 'error');
      return;
    }
    const qty = Math.max(1, Math.floor(Number(dispQty) || 0));
    if (qty > selectedWhItem.offlineStock) {
      showToast(
        `Insufficient Warehouse stock for ${selectedWhItem.name}. Available: ${selectedWhItem.offlineStock} pcs.`,
        'error'
      );
      return;
    }

    try {
      setDispatching(true);
      await salesStoreService.dispatchToStore(targetStore._id, {
        warehouseId: selectedWhItem.warehouseId,
        onlineProductId: selectedWhItem.onlineProductId,
        productName: selectedWhItem.name,
        category: selectedWhItem.category,
        size: selectedWhItem.size,
        hsn: selectedWhItem.hsn,
        batchNo: dispBatchNo.trim() || selectedWhItem.batchNo,
        quantity: qty,
        unitPrice: Math.max(0, Number(dispUnitPrice) || 0),
        date: dispDate,
        notes: dispNotes.trim(),
        warehouseName: selectedWhItem.warehouseName,
      });

      await hydrateStockFromDatabase();
      emitStockSyncEvent();
      onWarehouseStockChanged();
      await fetchStores();

      setDispatchModalOpen(false);
      showToast(
        `Dispatched ${qty} pcs of ${selectedWhItem.name} (Batch ${dispBatchNo.trim() || selectedWhItem.batchNo}) to ${targetStore.storeNo}!`
      );
    } catch (err: any) {
      showToast(err?.response?.data?.message || err?.message || 'Dispatch failed', 'error');
    } finally {
      setDispatching(false);
    }
  };

  const handleDeleteStore = async (store: SalesStore) => {
    if (
      !window.confirm(
        `Delete Sales / Store ${store.storeNo} (${store.storeName}) and its Sales Manager login (${store.managerEmail})?`
      )
    ) {
      return;
    }
    try {
      await salesStoreService.deleteStore(store._id);
      showToast(`Store ${store.storeNo} deleted.`);
      await fetchStores();
    } catch (err: any) {
      showToast(err?.response?.data?.message || 'Could not delete store', 'error');
    }
  };

  const totalStoreAvailable = stores.reduce((s, st) => s + (st.stats?.totalAvailable || 0), 0);
  const totalStoreSold = stores.reduce((s, st) => s + (st.stats?.totalSold || 0), 0);
  const totalStoreRevenue = stores.reduce((s, st) => s + (st.stats?.totalRevenue || 0), 0);

  return (
    <div className="space-y-6">
      {toast && (
        <div
          className={`fixed bottom-6 right-6 z-[60] flex items-center gap-2.5 px-4 py-3 rounded-2xl shadow-xl text-xs font-semibold border ${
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

      {/* Top Action Bar */}
      <div className="bg-white rounded-2xl border border-[#EDE8E1] p-4 shadow-xs flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center flex-shrink-0">
            <Store className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-[#13382B]">
              Sales / Store Management &amp; Sales Manager Access
            </p>
            <p className="text-[11px] text-[#687770]">
              Create Sale/Store No with <span className="font-semibold text-[#13382B]">Sales Manager Gmail &amp; Password</span>, dispatch Warehouse stock (unit, batch, price), and let each store generate invoices with auto stock reduction.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={fetchStores}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#FAF8F5] border border-[#EDE8E1] text-xs font-semibold text-[#13382B] hover:border-[#85CED1]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
          <button
            type="button"
            onClick={openAddStoreModal}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-xs"
          >
            <Plus className="w-4 h-4" />
            Add Sales / Store
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#687770]">
              Active Sales / Stores
            </p>
            <p className="font-serif text-2xl font-bold text-[#13382B] mt-1.5">{stores.length}</p>
            <p className="text-[11px] text-[#687770] mt-1">Assigned Sales Managers</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center">
            <Store className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#687770]">
              Total Store Stock Left
            </p>
            <p className="font-serif text-2xl font-bold text-[#13382B] mt-1.5">
              {totalStoreAvailable.toLocaleString('en-IN')} pcs
            </p>
            <p className="text-[11px] text-[#687770] mt-1">Across all stores</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#EAF1EB] text-[#2E6B48] flex items-center justify-center">
            <Boxes className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-[#1E9AA3]">
              Units Sold by Stores
            </p>
            <p className="font-serif text-2xl font-bold text-[#13382B] mt-1.5">
              {totalStoreSold.toLocaleString('en-IN')} pcs
            </p>
            <p className="text-[11px] text-[#687770] mt-1">Auto-deducted via invoices</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-[#85CED1]/25 text-[#0C241B] flex items-center justify-center">
            <Receipt className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white rounded-2xl p-5 border border-[#EDE8E1] shadow-sm flex items-start justify-between">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-700">
              Total Store Sales Revenue
            </p>
            <p className="font-serif text-2xl font-bold text-emerald-700 mt-1.5">
              ₹{totalStoreRevenue.toLocaleString('en-IN')}
            </p>
            <p className="text-[11px] text-[#687770] mt-1">Generated by Sales Managers</p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center">
            <IndianRupee className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Stores List */}
      {loading ? (
        <HydraHaloLoader label="Loading Sales / Stores" />
      ) : stores.length === 0 ? (
        <div className="bg-white rounded-2xl border border-[#EDE8E1] p-12 text-center">
          <Store className="w-10 h-10 text-[#85CED1] mx-auto mb-3" />
          <p className="text-sm font-semibold text-[#13382B]">No Sales / Stores added yet</p>
          <p className="text-xs text-[#687770] mt-1 max-w-md mx-auto">
            Add your first Sale No / Store No with a Sales Manager Gmail &amp; Password, then dispatch Warehouse stock to that store.
          </p>
          <button
            type="button"
            onClick={openAddStoreModal}
            className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold"
          >
            <Plus className="w-4 h-4" />
            Add First Sales / Store
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(['ALL', 'Store', 'Sales Person'] as const).map((tab) => {
              const count =
                tab === 'ALL'
                  ? stores.length
                  : stores.filter((s) => (s.unitType || 'Store') === tab).length;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setTypeFilter(tab)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all ${
                    typeFilter === tab
                      ? 'bg-[#13382B] text-white'
                      : 'bg-white border border-[#EDE8E1] text-[#687770] hover:border-[#85CED1]'
                  }`}
                >
                  {tab === 'ALL' ? `All (${count})` : `${tab} (${count})`}
                </button>
              );
            })}
          </div>
          {stores
            .filter((st) => typeFilter === 'ALL' || (st.unitType || 'Store') === typeFilter)
            .map((st) => (
            <div
              key={st._id}
              className="bg-white rounded-2xl border border-[#EDE8E1] shadow-sm overflow-hidden"
            >
              {/* Store Card Header */}
              <div className="p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-[#EDE8E1]/70 bg-[#FAF8F5]/60">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2.5 py-1 rounded-lg bg-[#13382B] text-white font-mono font-bold text-xs">
                      {st.storeNo}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                        st.unitType === 'Sales Person'
                          ? 'bg-purple-50 text-purple-700 border-purple-200'
                          : 'bg-sky-50 text-sky-700 border-sky-200'
                      }`}
                    >
                      {st.unitType || 'Store'}
                    </span>
                    <h3 className="font-serif text-lg font-bold text-[#13382B]">{st.storeName}</h3>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EAF1EB] text-[#2E6B48] border border-[#CFE2D4]">
                      Role: Sales Manager
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs text-[#687770]">
                    <span className="inline-flex items-center gap-1 font-medium text-[#13382B]">
                      <User className="w-3.5 h-3.5 text-[#1E9AA3]" />
                      {st.managerName}
                    </span>
                    <span className="inline-flex items-center gap-1 font-mono text-[11px]">
                      <Mail className="w-3.5 h-3.5 text-[#1E9AA3]" />
                      {st.managerEmail}
                    </span>
                    {st.managerPhone && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="w-3.5 h-3.5" />
                        {st.managerPhone}
                      </span>
                    )}
                    {st.location && (
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5" />
                        {st.location}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-3 px-3 py-1.5 rounded-xl bg-white border border-[#EDE8E1] text-xs">
                    <div>
                      <span className="text-[10px] text-[#687770] block">Available</span>
                      <span className="font-bold text-[#13382B]">{st.stats?.totalAvailable || 0} pcs</span>
                    </div>
                    <div className="h-6 w-px bg-[#EDE8E1]" />
                    <div>
                      <span className="text-[10px] text-[#687770] block">Sold</span>
                      <span className="font-bold text-[#2E6B48]">{st.stats?.totalSold || 0} pcs</span>
                    </div>
                    <div className="h-6 w-px bg-[#EDE8E1]" />
                    <div>
                      <span className="text-[10px] text-[#687770] block">Revenue</span>
                      <span className="font-bold text-[#13382B]">
                        ₹{(st.stats?.totalRevenue || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openDispatchModal(st)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-xs"
                  >
                    <Truck className="w-3.5 h-3.5" />
                    Dispatch Warehouse Stock
                  </button>

                  <Link
                    to={`/admin/sales-portal?storeId=${st._id}`}
                    className="inline-flex items-center gap-1 px-3 py-2 rounded-xl bg-[#EAF1EB] text-[#13382B] hover:bg-[#dce9de] border border-[#CFE2D4] text-xs font-bold"
                    title="Open this store's Sales Manager Dashboard"
                  >
                    <ExternalLink className="w-3.5 h-3.5 text-[#2E6B48]" />
                    Portal
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleDeleteStore(st)}
                    className="p-2 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    title="Delete store"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Dispatched Store Inventory Table */}
              {st.inventory && st.inventory.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#85CED1]/10 text-[#0C241B] text-[10px] uppercase tracking-wider font-bold border-b border-[#EDE8E1]">
                        <th className="py-2.5 px-4">Product</th>
                        <th className="py-2.5 px-4">Batch &amp; HSN</th>
                        <th className="py-2.5 px-4 text-right">Unit Price</th>
                        <th className="py-2.5 px-4 text-center">Dispatched</th>
                        <th className="py-2.5 px-4 text-center">Sold</th>
                        <th className="py-2.5 px-4 text-center">Available Stock</th>
                        <th className="py-2.5 px-4 text-right">Last Dispatch</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE8E1]/60">
                      {st.inventory.map((it, idx) => (
                        <tr key={`${it.warehouseId}-${it.batchNo}-${idx}`} className="hover:bg-[#FAF8F5]">
                          <td className="py-2.5 px-4">
                            <p className="font-semibold text-[#13382B]">{it.productName}</p>
                            <p className="text-[10px] text-[#687770]">
                              {it.category} · {it.size}
                            </p>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[11px] text-[#13382B]">
                            <span className="px-2 py-0.5 rounded bg-[#FAF8F5] border border-[#EDE8E1]">
                              {it.batchNo}
                            </span>
                            <span className="ml-1.5 text-[10px] text-[#687770]">HSN {it.hsn}</span>
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-[#13382B]">
                            ₹{it.unitPrice.toLocaleString('en-IN')}
                          </td>
                          <td className="py-2.5 px-4 text-center font-semibold text-emerald-700">
                            +{it.dispatchedQty}
                          </td>
                          <td className="py-2.5 px-4 text-center font-semibold text-indigo-700">
                            -{it.soldQty}
                          </td>
                          <td className="py-2.5 px-4 text-center">
                            <span
                              className={`inline-block px-2.5 py-0.5 rounded-full font-bold ${
                                it.availableQty <= 0
                                  ? 'bg-red-50 text-red-700'
                                  : it.availableQty <= 5
                                  ? 'bg-amber-50 text-amber-800'
                                  : 'bg-[#EAF1EB] text-[#2E6B48]'
                              }`}
                            >
                              {it.availableQty} pcs
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right text-[11px] text-[#687770]">
                            {it.lastDispatchDate || '—'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="p-4 text-center text-xs text-[#687770]">
                  No stock dispatched to {st.storeNo} yet. Click{' '}
                  <button
                    type="button"
                    onClick={() => openDispatchModal(st)}
                    className="font-bold text-[#1E9AA3] hover:underline"
                  >
                    Dispatch Warehouse Stock
                  </button>{' '}
                  to allocate products, units, batch &amp; price.
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* MODAL 1: ADD SALES / STORE + SALES MANAGER ACCOUNT */}
      {addModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-[#EDE8E1] overflow-hidden">
            <div className="px-6 py-4 bg-[#85CED1] text-[#0C241B] flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-bold">Add Sales / Store &amp; Sales Manager</h2>
                <p className="text-[11px] text-[#0C241B]/80">
                  Creates Store No &amp; Gmail login (Role: Sales Manager) for store dashboard access
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAddModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateStore} className="p-6 space-y-4 max-h-[82vh] overflow-y-auto">
              {/* Two-Type Division: Store vs Sales Person */}
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13382B] mb-1.5">
                  Select Type *
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleSelectUnitType('Store')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                      unitType === 'Store'
                        ? 'bg-[#13382B] text-white border-[#13382B] shadow-xs'
                        : 'bg-[#FAF8F5] text-[#687770] border-[#EDE8E1] hover:border-[#85CED1]'
                    }`}
                  >
                    <Store className="w-4 h-4" />
                    Store
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSelectUnitType('Sales Person')}
                    className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-xl border text-xs font-bold transition-all ${
                      unitType === 'Sales Person'
                        ? 'bg-[#13382B] text-white border-[#13382B] shadow-xs'
                        : 'bg-[#FAF8F5] text-[#687770] border-[#EDE8E1] hover:border-[#85CED1]'
                    }`}
                  >
                    <User className="w-4 h-4" />
                    Sales Person
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#13382B] mb-1">
                    {unitType === 'Sales Person' ? 'Sales Person No / ID *' : 'Sale No / Store No *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={storeNo}
                    onChange={(e) => setStoreNo(e.target.value.toUpperCase())}
                    placeholder={unitType === 'Sales Person' ? 'e.g. SLS-001' : 'e.g. STR-001'}
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-[#85CED1] bg-[#85CED1]/10 focus:bg-white focus:outline-none text-[#0C241B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Assigned Role
                  </label>
                  <input
                    type="text"
                    readOnly
                    value="Sales Manager"
                    className="w-full px-3 py-2 text-xs font-bold rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] text-[#2E6B48] cursor-not-allowed"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    {unitType === 'Sales Person'
                      ? 'Sales Person / Territory Name *'
                      : 'Store / Sales Counter Name *'}
                  </label>
                  <input
                    type="text"
                    required
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder={
                      unitType === 'Sales Person'
                        ? 'e.g. Field Sales - West Zone'
                        : 'e.g. Hydra Bhubaneswar Store'
                    }
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    {unitType === 'Sales Person' ? 'Territory / City' : 'Location / City'}
                  </label>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="e.g. Kalinga Nagar, Odisha"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
              </div>

              <div className="p-4 rounded-2xl bg-[#EAF1EB]/60 border border-[#CFE2D4] space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#13382B]">
                  Sales Manager Login Credentials (Admin Portal Access)
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#13382B] mb-1">
                      Manager Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={managerName}
                      onChange={(e) => setManagerName(e.target.value)}
                      placeholder="e.g. Rahul Verma"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-[#13382B] mb-1">
                      Phone (Optional)
                    </label>
                    <input
                      type="text"
                      value={managerPhone}
                      onChange={(e) => setManagerPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full px-3 py-2 text-xs rounded-xl border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-[#13382B] mb-1">
                      Manager Gmail (Login Email) *
                    </label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 text-[#687770] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="email"
                        required
                        value={managerEmail}
                        onChange={(e) => setManagerEmail(e.target.value)}
                        placeholder="store01@gmail.com"
                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-semibold text-[#13382B] mb-1">
                      Login Password (min 6 chars) *
                    </label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 text-[#687770] absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="Enter password for Sales Manager login"
                        className="w-full pl-9 pr-10 py-2 text-xs rounded-xl border border-[#CFE2D4] bg-white focus:border-[#13382B] focus:outline-none text-[#13382B]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#687770] hover:text-[#13382B]"
                      >
                        {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#EDE8E1]">
                <button
                  type="button"
                  onClick={() => setAddModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EDE8E1] text-xs font-semibold text-[#687770]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="px-5 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  {creating ? 'Creating...' : 'Create Sales / Store'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: DISPATCH WAREHOUSE STOCK (UNIT, BATCH, PRICE) TO STORE */}
      {dispatchModalOpen && targetStore && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-[#EDE8E1] overflow-hidden">
            <div className="px-6 py-4 bg-[#85CED1] text-[#0C241B] flex items-center justify-between">
              <div>
                <h2 className="font-serif text-lg font-bold flex items-center gap-2">
                  <Truck className="w-4 h-4" />
                  <span>Dispatch Warehouse Stock → {targetStore.storeNo}</span>
                </h2>
                <p className="text-[11px] text-[#0C241B]/80">
                  {targetStore.storeName} · Manager: {targetStore.managerName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDispatchModalOpen(false)}
                className="p-1.5 rounded-lg hover:bg-white/40"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleDispatchSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                  Select Warehouse Product *
                </label>
                <select
                  required
                  value={dispWarehouseId}
                  onChange={(e) => handleDispatchProductChange(e.target.value)}
                  className="w-full px-3 py-2.5 text-xs font-semibold rounded-xl border border-[#EDE8E1] bg-[#FAF8F5] focus:bg-white focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                >
                  <option value="">Choose Warehouse Product...</option>
                  {mergedCatalog.map((item) => (
                    <option key={item.warehouseId} value={item.warehouseId}>
                      {item.name} — Warehouse Stock: {item.offlineStock} pcs (Batch {item.batchNo} · ₹{item.unitPrice})
                    </option>
                  ))}
                </select>
                {selectedWhItem && (
                  <div
                    className={`mt-2 flex items-center justify-between px-3 py-2 rounded-xl text-[11px] font-semibold border ${
                      dispQty > selectedWhItem.offlineStock
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-[#EAF1EB]/70 border-[#CFE2D4] text-[#13382B]'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1">
                      <Warehouse className="w-3.5 h-3.5 text-[#2E6B48]" />
                      Warehouse Available: <strong>{selectedWhItem.offlineStock} pcs</strong>
                    </span>
                    <span>
                      Remaining WH: <strong>{selectedWhItem.offlineStock - (Number(dispQty) || 0)} pcs</strong>
                    </span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Dispatch Units *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={selectedWhItem ? Math.max(1, selectedWhItem.offlineStock) : undefined}
                    required
                    value={dispQty}
                    onChange={(e) => setDispQty(Math.max(1, Number(e.target.value) || 1))}
                    className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Batch No *
                  </label>
                  <input
                    type="text"
                    required
                    value={dispBatchNo}
                    onChange={(e) => setDispBatchNo(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono font-bold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Unit Price (₹) *
                  </label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={dispUnitPrice}
                    onChange={(e) => setDispUnitPrice(Math.max(0, Number(e.target.value) || 0))}
                    className="w-full px-3 py-2 text-sm font-bold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Dispatch Date
                  </label>
                  <input
                    type="date"
                    required
                    value={dispDate}
                    onChange={(e) => setDispDate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-semibold rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-[#687770] mb-1">
                    Dispatch Note (Optional)
                  </label>
                  <input
                    type="text"
                    value={dispNotes}
                    onChange={(e) => setDispNotes(e.target.value)}
                    placeholder="Challan or remark..."
                    className="w-full px-3 py-2 text-xs rounded-xl border border-[#EDE8E1] focus:border-[#85CED1] focus:outline-none text-[#13382B]"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-[#EDE8E1]">
                <button
                  type="button"
                  onClick={() => setDispatchModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-[#EDE8E1] text-xs font-semibold text-[#687770]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={dispatching}
                  className="px-5 py-2 rounded-xl bg-[#85CED1] text-[#0C241B] hover:bg-[#6FBEC2] text-xs font-bold shadow-sm disabled:opacity-50"
                >
                  {dispatching ? 'Dispatching...' : `Dispatch ${dispQty} pcs to ${targetStore.storeNo}`}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesStorePanel;
