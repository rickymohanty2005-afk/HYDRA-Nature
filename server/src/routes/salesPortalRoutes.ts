import { Router } from 'express';
import {
  getMySalesStoreDashboard,
  createSalesStoreInvoice,
  deleteSalesStoreInvoice,
} from '../controllers/salesStoreController';
import { protect, authorize } from '../middleware/auth';

const router = Router();

router.use(protect, authorize('sales_manager', 'admin'));

router.get('/my-store', getMySalesStoreDashboard);
router.post('/invoices', createSalesStoreInvoice);
router.delete('/invoices/:id', deleteSalesStoreInvoice);

export default router;
