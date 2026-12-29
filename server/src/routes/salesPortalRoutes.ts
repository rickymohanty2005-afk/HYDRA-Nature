import { Router } from 'express';
import {
  getMySalesStoreDashboard,
  createSalesStoreInvoice,
  deleteSalesStoreInvoice,
} from '../controllers/salesStoreController';
import {
  getMyStoreCrmLeads,
  createMyStoreCrmLead,
  updateMyStoreCrmLead,
  addMyStoreCrmFollowUp,
  deleteMyStoreCrmLead,
} from '../controllers/crmController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect, authorize('sales_manager', 'admin'));

router.get('/my-store', getMySalesStoreDashboard);
router.post('/invoices', createSalesStoreInvoice);
router.delete('/invoices/:id', deleteSalesStoreInvoice);

// Sales Manager CRM (Strictly scoped to their own Sale No / Store No)
router.get('/crm/leads', getMyStoreCrmLeads);
router.post('/crm/leads', createMyStoreCrmLead);
router.put('/crm/leads/:id', updateMyStoreCrmLead);
router.post('/crm/leads/:id/follow-up', addMyStoreCrmFollowUp);
router.delete('/crm/leads/:id', deleteMyStoreCrmLead);

export default router;
