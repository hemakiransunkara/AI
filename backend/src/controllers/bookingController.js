const asyncHandler = require('express-async-handler');
const { v4: uuidv4 } = require('uuid');
const Booking = require('../models/Booking');
const Photographer = require('../models/Photographer');
const { sendEmail, emailTemplates } = require('../utils/email');
const User = require('../models/User');

const generateBookingId = () => {
  return 'SNP-' + Date.now().toString(36).toUpperCase() + '-' + uuidv4().slice(0, 4).toUpperCase();
};

exports.createBooking = asyncHandler(async (req, res) => {
  const { photographerId, packageId, date, startTime, location, eventType, specialRequests, extras } = req.body;

  const photographer = await Photographer.findById(photographerId).populate('user', 'name email');
  if (!photographer) {
    res.status(404);
    throw new Error('Photographer not found');
  }

  const pkg = photographer.packages.id(packageId);
  if (!pkg) {
    res.status(404);
    throw new Error('Package not found');
  }

  // Check availability
  const existingBooking = await Booking.findOne({
    photographer: photographerId,
    date: new Date(date),
    startTime,
    status: { $in: ['pending', 'confirmed'] },
  });

  if (existingBooking) {
    res.status(400);
    throw new Error('This time slot is already booked');
  }

  const blockedDate = photographer.blockedDates.some(
    (d) => new Date(d).toDateString() === new Date(date).toDateString()
  );

  if (blockedDate) {
    res.status(400);
    throw new Error('Photographer is not available on this date');
  }

  let totalAmount = pkg.price;
  const selectedExtras = [];
  if (extras && extras.length > 0) {
    extras.forEach((extraId) => {
      const extra = pkg.extras.find((e) => e._id.toString() === extraId || e.name === extraId);
      if (extra) {
        totalAmount += extra.price;
        selectedExtras.push(extra);
      }
    });
  }

  const commissionRate = 0.15;
  const commissionAmount = totalAmount * commissionRate;

  const booking = await Booking.create({
    bookingId: generateBookingId(),
    client: req.user.id,
    photographer: photographerId,
    package: {
      name: pkg.name,
      price: pkg.price,
      duration: pkg.duration,
      description: pkg.description,
      deliverables: pkg.deliverables,
    },
    extras: selectedExtras,
    date: new Date(date),
    startTime,
    location,
    eventType,
    specialRequests,
    payment: {
      amount: totalAmount,
      currency: 'USD',
      status: 'pending',
    },
    commission: {
      rate: commissionRate,
      amount: commissionAmount,
      photographerEarnings: totalAmount - commissionAmount,
    },
    timeline: [{ status: 'pending', message: 'Booking request created' }],
  });

  await Photographer.findByIdAndUpdate(photographerId, {
    $inc: { 'stats.totalBookings': 1 },
  });

  // Send notifications
  try {
    const client = await User.findById(req.user.id);
    const emailContent = emailTemplates.bookingRequest(
      photographer.user.name,
      client.name,
      booking
    );
    await sendEmail({ to: photographer.user.email, ...emailContent });
  } catch (err) {
    console.error('Failed to send booking notification email:', err.message);
  }

  const populatedBooking = await Booking.findById(booking._id)
    .populate('photographer', 'user')
    .populate('client', 'name email avatar');

  res.status(201).json({ success: true, data: populatedBooking });
});

exports.getBookings = asyncHandler(async (req, res) => {
  const { status, page = 1, limit = 10 } = req.query;
  const filter = {};

  if (req.user.role === 'client') {
    filter.client = req.user.id;
  } else if (req.user.role === 'photographer') {
    const photographer = await Photographer.findOne({ user: req.user.id });
    if (!photographer) {
      res.status(404);
      throw new Error('Photographer profile not found');
    }
    filter.photographer = photographer._id;
  }

  if (status) filter.status = status;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const total = await Booking.countDocuments(filter);
  const bookings = await Booking.find(filter)
    .populate('client', 'name email avatar phone')
    .populate({ path: 'photographer', populate: { path: 'user', select: 'name avatar' } })
    .sort({ createdAt: -1 })
    .skip(skip)
    .limit(parseInt(limit));

  res.json({
    success: true,
    data: bookings,
    pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
  });
});

exports.getBooking = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.id)
    .populate('client', 'name email avatar phone')
    .populate({ path: 'photographer', populate: { path: 'user', select: 'name avatar email' } });

  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  const photographer = await Photographer.findById(booking.photographer._id);
  const isClient = booking.client._id.toString() === req.user.id;
  const isPhotographer = photographer && photographer.user.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isClient && !isPhotographer && !isAdmin) {
    res.status(403);
    throw new Error('Not authorized to view this booking');
  }

  res.json({ success: true, data: booking });
});

exports.updateBookingStatus = asyncHandler(async (req, res) => {
  const { status, reason } = req.body;
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  const photographer = await Photographer.findById(booking.photographer);
  const isPhotographer = photographer && photographer.user.toString() === req.user.id;
  const isAdmin = req.user.role === 'admin';

  if (!isPhotographer && !isAdmin) {
    res.status(403);
    throw new Error('Not authorized to update this booking');
  }

  const validTransitions = {
    pending: ['confirmed', 'rejected'],
    confirmed: ['completed', 'cancelled'],
    completed: [],
    cancelled: [],
    rejected: [],
  };

  if (!validTransitions[booking.status].includes(status)) {
    res.status(400);
    throw new Error(`Cannot transition from ${booking.status} to ${status}`);
  }

  booking.status = status;
  booking.timeline.push({ status, message: reason || `Booking ${status}` });

  if (status === 'completed') {
    await Photographer.findByIdAndUpdate(booking.photographer, {
      $inc: { 'stats.completedBookings': 1 },
    });
  }

  if (status === 'cancelled' || status === 'rejected') {
    booking.cancellation = {
      cancelledBy: isAdmin ? 'admin' : 'photographer',
      reason,
      cancelledAt: new Date(),
    };
  }

  await booking.save();
  res.json({ success: true, data: booking });
});

exports.cancelBooking = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  if (booking.client.toString() !== req.user.id && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to cancel this booking');
  }

  if (!['pending', 'confirmed'].includes(booking.status)) {
    res.status(400);
    throw new Error('Booking cannot be cancelled at this stage');
  }

  booking.status = 'cancelled';
  booking.cancellation = { cancelledBy: 'client', reason, cancelledAt: new Date() };
  booking.timeline.push({ status: 'cancelled', message: reason || 'Cancelled by client' });

  await booking.save();
  res.json({ success: true, data: booking });
});

exports.addDelivery = asyncHandler(async (req, res) => {
  const { downloadLinks, notes, estimatedDate } = req.body;
  const booking = await Booking.findById(req.params.id);

  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  const photographer = await Photographer.findById(booking.photographer);
  if (!photographer || photographer.user.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized');
  }

  booking.deliveryDetails = {
    estimatedDate,
    deliveredAt: new Date(),
    downloadLinks,
    notes,
  };
  booking.timeline.push({ status: 'delivered', message: 'Photos delivered' });
  await booking.save();

  res.json({ success: true, data: booking });
});
