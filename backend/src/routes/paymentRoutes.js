const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createPaymentIntent,
  confirmPayment,
  stripeWebhook,
  requestRefund,
} = require('../controllers/paymentController');

router.post('/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

router.use(protect);
router.post('/create-intent', authorize('client'), createPaymentIntent);
router.post('/confirm', authorize('client'), confirmPayment);
router.post('/refund/:bookingId', requestRefund);

module.exports = router;
