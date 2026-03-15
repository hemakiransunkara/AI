const asyncHandler = require('express-async-handler');
const Review = require('../models/Review');
const Booking = require('../models/Booking');
const Photographer = require('../models/Photographer');
const APIFeatures = require('../utils/apiFeatures');

exports.createReview = asyncHandler(async (req, res) => {
  const { bookingId, ratings, title, comment } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  if (booking.client.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized to review this booking');
  }

  if (booking.status !== 'completed') {
    res.status(400);
    throw new Error('Can only review completed bookings');
  }

  if (booking.reviewLeft) {
    res.status(400);
    throw new Error('You have already reviewed this booking');
  }

  const review = await Review.create({
    booking: bookingId,
    client: req.user.id,
    photographer: booking.photographer,
    ratings,
    title,
    comment,
  });

  booking.reviewLeft = true;
  await booking.save();

  const populatedReview = await Review.findById(review._id).populate('client', 'name avatar');
  res.status(201).json({ success: true, data: populatedReview });
});

exports.getPhotographerReviews = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, sort = '-createdAt' } = req.query;
  const skip = (parseInt(page) - 1) * parseInt(limit);

  const total = await Review.countDocuments({
    photographer: req.params.photographerId,
    isVisible: true,
  });

  const reviews = await Review.find({ photographer: req.params.photographerId, isVisible: true })
    .populate('client', 'name avatar')
    .sort(sort)
    .skip(skip)
    .limit(parseInt(limit));

  res.json({
    success: true,
    data: reviews,
    pagination: { total, page: parseInt(page), limit: parseInt(limit), pages: Math.ceil(total / parseInt(limit)) },
  });
});

exports.replyToReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error('Review not found');
  }

  const photographer = await Photographer.findOne({ user: req.user.id });
  if (!photographer || photographer._id.toString() !== review.photographer.toString()) {
    res.status(403);
    throw new Error('Not authorized to reply to this review');
  }

  review.reply = { text: req.body.text, repliedAt: new Date() };
  await review.save();

  res.json({ success: true, data: review });
});

exports.markHelpful = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error('Review not found');
  }

  const alreadyMarked = review.helpful.includes(req.user.id);
  if (alreadyMarked) {
    review.helpful = review.helpful.filter((id) => id.toString() !== req.user.id);
  } else {
    review.helpful.push(req.user.id);
  }

  await review.save();
  res.json({ success: true, data: { helpful: review.helpful.length, marked: !alreadyMarked } });
});

exports.deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) {
    res.status(404);
    throw new Error('Review not found');
  }

  if (review.client.toString() !== req.user.id && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized to delete this review');
  }

  await Booking.findByIdAndUpdate(review.booking, { reviewLeft: false });
  await review.deleteOne();

  res.json({ success: true, message: 'Review deleted' });
});
