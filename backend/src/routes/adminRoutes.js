const express = require('express');
const router = express.Router();
const asyncHandler = require('express-async-handler');
const { protect, authorize } = require('../middleware/auth');
const User = require('../models/User');
const Photographer = require('../models/Photographer');
const Booking = require('../models/Booking');
const Review = require('../models/Review');

router.use(protect, authorize('admin'));

// Dashboard stats
router.get('/stats', asyncHandler(async (req, res) => {
  const [totalUsers, totalPhotographers, totalBookings, totalRevenue] = await Promise.all([
    User.countDocuments({ role: 'client' }),
    Photographer.countDocuments(),
    Booking.countDocuments(),
    Booking.aggregate([
      { $match: { 'payment.status': 'paid' } },
      { $group: { _id: null, total: { $sum: '$commission.amount' } } },
    ]),
  ]);

  const recentBookings = await Booking.find()
    .populate('client', 'name email')
    .populate({ path: 'photographer', populate: { path: 'user', select: 'name' } })
    .sort({ createdAt: -1 })
    .limit(10);

  const bookingsByStatus = await Booking.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const monthlyRevenue = await Booking.aggregate([
    { $match: { 'payment.status': 'paid', createdAt: { $gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000) } } },
    {
      $group: {
        _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
        revenue: { $sum: '$commission.amount' },
        bookings: { $sum: 1 },
      },
    },
    { $sort: { '_id.year': 1, '_id.month': 1 } },
  ]);

  res.json({
    success: true,
    data: {
      totalUsers,
      totalPhotographers,
      totalBookings,
      totalRevenue: totalRevenue[0]?.total || 0,
      recentBookings,
      bookingsByStatus,
      monthlyRevenue,
    },
  });
}));

// Users management
router.get('/users', asyncHandler(async (req, res) => {
  const { role, page = 1, limit = 20, search } = req.query;
  const filter = {};
  if (role) filter.role = role;
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
  ];

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await User.countDocuments(filter);
  const users = await User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(parseInt(limit));

  res.json({ success: true, data: users, pagination: { total, page: parseInt(page), limit: parseInt(limit) } });
}));

router.put('/users/:id/toggle-active', asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) { res.status(404); throw new Error('User not found'); }
  user.isActive = !user.isActive;
  await user.save();
  res.json({ success: true, data: user });
}));

// Photographers management
router.get('/photographers', asyncHandler(async (req, res) => {
  const { verified, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (verified !== undefined) filter.isVerified = verified === 'true';
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Photographer.countDocuments(filter);
  const photographers = await Photographer.find(filter)
    .populate('user', 'name email avatar isActive')
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));
  res.json({ success: true, data: photographers, pagination: { total, page: parseInt(page), limit: parseInt(limit) } });
}));

router.put('/photographers/:id/verify', asyncHandler(async (req, res) => {
  const photographer = await Photographer.findByIdAndUpdate(
    req.params.id,
    { isVerified: req.body.isVerified },
    { new: true }
  ).populate('user', 'name email');
  if (!photographer) { res.status(404); throw new Error('Photographer not found'); }
  res.json({ success: true, data: photographer });
}));

router.put('/photographers/:id/feature', asyncHandler(async (req, res) => {
  const photographer = await Photographer.findByIdAndUpdate(
    req.params.id,
    { featuredOrder: req.body.featuredOrder || 0 },
    { new: true }
  );
  if (!photographer) { res.status(404); throw new Error('Photographer not found'); }
  res.json({ success: true, data: photographer });
}));

// Bookings management
router.get('/bookings', asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const filter = {};
  if (status) filter.status = status;
  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Booking.countDocuments(filter);
  const bookings = await Booking.find(filter)
    .populate('client', 'name email')
    .populate({ path: 'photographer', populate: { path: 'user', select: 'name' } })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));
  res.json({ success: true, data: bookings, pagination: { total, page: parseInt(page), limit: parseInt(limit) } });
}));

// Reviews management
router.put('/reviews/:id/visibility', asyncHandler(async (req, res) => {
  const review = await Review.findByIdAndUpdate(
    req.params.id,
    { isVisible: req.body.isVisible },
    { new: true }
  );
  if (!review) { res.status(404); throw new Error('Review not found'); }
  res.json({ success: true, data: review });
}));

module.exports = router;
