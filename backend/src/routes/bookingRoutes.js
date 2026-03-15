const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createBooking,
  getBookings,
  getBooking,
  updateBookingStatus,
  cancelBooking,
  addDelivery,
} = require('../controllers/bookingController');

router.use(protect);

router.post('/', authorize('client'), createBooking);
router.get('/', getBookings);
router.get('/:id', getBooking);
router.put('/:id/status', authorize('photographer', 'admin'), updateBookingStatus);
router.put('/:id/cancel', authorize('client', 'admin'), cancelBooking);
router.post('/:id/delivery', authorize('photographer'), addDelivery);

module.exports = router;
