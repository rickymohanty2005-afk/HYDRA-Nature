import { Router } from 'express';
import {
  getDashboardAnalytics,
  getAllCustomers,
} from '../controllers/adminAnalyticsController';
import {
  createStoreVisitInvoice,
  getAllStoreVisitInvoices,
  getStoreVisitInvoiceById,
  deleteStoreVisitInvoice,
} from '../controllers/admininvoice';
import {
  getStockOverview,
  upsertWarehouseProduct,
  createOfflineStockOrder,
  updateOfflineOrderPayment,
  deleteOfflineStockOrder,
  deleteOfflineOrdersByInvoice,
  upsertStockMeta,
  createStockLedger,
  transferWarehouseOnlineStock,
  linkWarehouseProductOnline,
} from '../controllers/stockController';
import {
  getAllSalesStores,
  createSalesStore,
  dispatchWarehouseToStore,
  deleteSalesStore,
} from '../controllers/salesStoreController';
import {
  getAdminAllCrmLeads,
  createAdminCrmLead,
  updateAdminCrmLead,
  addAdminCrmFollowUp,
  deleteAdminCrmLead,
} from '../controllers/crmController';
import {
  getAllEmployees,
  createEmployee,
  updateEmployee,
  deleteEmployee,
  getAllLeaves,
  createLeave,
  updateLeave,
  deleteLeave,
} from '../controllers/employeeController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect, authorize('admin'));

router.get('/analytics', getDashboardAnalytics);
router.get('/customers', getAllCustomers);

// Physical Store Visit Invoices (POS / Walk-in)
router.post('/store-invoices', createStoreVisitInvoice);
router.get('/store-invoices', getAllStoreVisitInvoices);
router.get('/store-invoices/:id', getStoreVisitInvoiceById);
router.delete('/store-invoices/:id', deleteStoreVisitInvoice);

// Unified Stock Management (Warehouse, Offline Orders, Online Meta & Movement Ledger)
router.get('/stock/overview', getStockOverview);
router.post('/stock/warehouse-products', upsertWarehouseProduct);
router.post('/stock/offline-orders', createOfflineStockOrder);
router.patch('/stock/offline-orders/:id/payment', updateOfflineOrderPayment);
router.delete('/stock/offline-orders/by-invoice/:invoiceNumber', deleteOfflineOrdersByInvoice);
router.delete('/stock/offline-orders/:id', deleteOfflineStockOrder);
router.put('/stock/meta/:productId', upsertStockMeta);
router.post('/stock/ledger', createStockLedger);
router.post('/stock/transfer', transferWarehouseOnlineStock);
router.post('/stock/link-online', linkWarehouseProductOnline);

// Sales / Store Management (Admin creates Store No + Sales Manager login & dispatches Warehouse stock)
router.get('/sales-stores', getAllSalesStores);
router.post('/sales-stores', createSalesStore);
router.post('/sales-stores/:id/dispatch', dispatchWarehouseToStore);
router.delete('/sales-stores/:id', deleteSalesStore);

// Admin-Only CRM System (All Sale No / Store No * Wise CRM View & Management)
router.get('/crm/leads', getAdminAllCrmLeads);
router.post('/crm/leads', createAdminCrmLead);
router.put('/crm/leads/:id', updateAdminCrmLead);
router.post('/crm/leads/:id/follow-up', addAdminCrmFollowUp);
router.delete('/crm/leads/:id', deleteAdminCrmLead);

// Admin-Only Employee Lifecycle (Onboarding with Custom empId + Calendar-Wise Leave Management)
router.get('/employees/leaves', getAllLeaves);
router.post('/employees/leaves', createLeave);
router.put('/employees/leaves/:id', updateLeave);
router.delete('/employees/leaves/:id', deleteLeave);

router.get('/employees', getAllEmployees);
router.post('/employees', createEmployee);
router.put('/employees/:id', updateEmployee);
router.delete('/employees/:id', deleteEmployee);

export default router;
