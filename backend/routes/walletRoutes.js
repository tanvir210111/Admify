import express from 'express';
import {
  getWallet,
  validateCoupon,
  submitPaymentOrder,
  deductServiceCredits,
  activateAgencyService,
  getAppFeeClearances,
  submitAppFeeDeposit,
} from '../controllers/walletController.js';
import { protect } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', protect, getWallet);
router.post('/coupon/validate', protect, validateCoupon);
router.post('/payment-order', protect, submitPaymentOrder);
router.post('/deduct', protect, deductServiceCredits);
router.post('/agency-service/activate', protect, activateAgencyService);
router.get('/app-fee/clearances', protect, getAppFeeClearances);
router.post('/app-fee/deposit', protect, submitAppFeeDeposit);

export default router;
