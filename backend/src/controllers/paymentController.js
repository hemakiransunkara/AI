const asyncHandler = require('express-async-handler');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const Booking = require('../models/Booking');

exports.createPaymentIntent = asyncHandler(async (req, res) => {
  const { bookingId } = req.body;

  const booking = await Booking.findById(bookingId);
  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  if (booking.client.toString() !== req.user.id) {
    res.status(403);
    throw new Error('Not authorized');
  }

  if (booking.payment.status === 'paid') {
    res.status(400);
    throw new Error('Booking is already paid');
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(booking.payment.amount * 100), // cents
    currency: booking.payment.currency.toLowerCase(),
    metadata: {
      bookingId: booking._id.toString(),
      bookingRef: booking.bookingId,
      clientId: req.user.id,
    },
    description: `Snappshoot booking ${booking.bookingId}`,
  });

  booking.payment.stripePaymentIntentId = paymentIntent.id;
  await booking.save();

  res.json({
    success: true,
    clientSecret: paymentIntent.client_secret,
    amount: booking.payment.amount,
    currency: booking.payment.currency,
  });
});

exports.confirmPayment = asyncHandler(async (req, res) => {
  const { paymentIntentId } = req.body;

  const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);

  if (paymentIntent.status !== 'succeeded') {
    res.status(400);
    throw new Error('Payment not successful');
  }

  const booking = await Booking.findOne({
    'payment.stripePaymentIntentId': paymentIntentId,
  });

  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  booking.payment.status = 'paid';
  booking.payment.paidAt = new Date();
  booking.status = 'confirmed';
  booking.timeline.push({ status: 'confirmed', message: 'Payment received, booking confirmed' });

  await booking.save();
  res.json({ success: true, data: booking });
});

exports.stripeWebhook = asyncHandler(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.rawBody, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    res.status(400);
    throw new Error(`Webhook signature verification failed: ${err.message}`);
  }

  switch (event.type) {
    case 'payment_intent.succeeded': {
      const paymentIntent = event.data.object;
      const booking = await Booking.findOne({
        'payment.stripePaymentIntentId': paymentIntent.id,
      });
      if (booking && booking.payment.status !== 'paid') {
        booking.payment.status = 'paid';
        booking.payment.paidAt = new Date();
        booking.status = 'confirmed';
        booking.timeline.push({ status: 'confirmed', message: 'Payment confirmed via webhook' });
        await booking.save();
      }
      break;
    }
    case 'payment_intent.payment_failed': {
      const paymentIntent = event.data.object;
      await Booking.findOneAndUpdate(
        { 'payment.stripePaymentIntentId': paymentIntent.id },
        { 'payment.status': 'failed' }
      );
      break;
    }
    case 'charge.refunded': {
      const charge = event.data.object;
      await Booking.findOneAndUpdate(
        { 'payment.stripeChargeId': charge.id },
        {
          'payment.status': 'refunded',
          'payment.refundAmount': charge.amount_refunded / 100,
          'payment.refundedAt': new Date(),
          status: 'refunded',
        }
      );
      break;
    }
  }

  res.json({ received: true });
});

exports.requestRefund = asyncHandler(async (req, res) => {
  const booking = await Booking.findById(req.params.bookingId);

  if (!booking) {
    res.status(404);
    throw new Error('Booking not found');
  }

  if (booking.client.toString() !== req.user.id && req.user.role !== 'admin') {
    res.status(403);
    throw new Error('Not authorized');
  }

  if (booking.payment.status !== 'paid') {
    res.status(400);
    throw new Error('No payment to refund');
  }

  const paymentIntent = await stripe.paymentIntents.retrieve(booking.payment.stripePaymentIntentId);
  const chargeId = paymentIntent.latest_charge;

  const refund = await stripe.refunds.create({ charge: chargeId });

  booking.payment.status = 'refunded';
  booking.payment.refundAmount = refund.amount / 100;
  booking.payment.refundedAt = new Date();
  booking.payment.stripeChargeId = chargeId;
  booking.status = 'refunded';
  booking.timeline.push({ status: 'refunded', message: 'Refund processed' });

  await booking.save();
  res.json({ success: true, data: booking });
});
