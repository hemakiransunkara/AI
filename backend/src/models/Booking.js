const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      unique: true,
      required: true,
    },
    client: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    photographer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Photographer',
      required: true,
    },
    package: {
      name: String,
      price: Number,
      duration: Number,
      description: String,
      deliverables: [String],
    },
    extras: [
      {
        name: String,
        price: Number,
      },
    ],
    date: {
      type: Date,
      required: true,
    },
    startTime: {
      type: String,
      required: true,
    },
    endTime: String,
    location: {
      address: String,
      city: String,
      state: String,
      country: String,
      coordinates: {
        lat: Number,
        lng: Number,
      },
    },
    eventType: {
      type: String,
      enum: ['wedding', 'portrait', 'event', 'product', 'real-estate', 'family', 'corporate', 'other'],
    },
    specialRequests: String,
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed', 'cancelled', 'rejected', 'refunded'],
      default: 'pending',
    },
    payment: {
      amount: Number,
      currency: { type: String, default: 'USD' },
      status: {
        type: String,
        enum: ['pending', 'paid', 'refunded', 'partially_refunded', 'failed'],
        default: 'pending',
      },
      stripePaymentIntentId: String,
      stripeChargeId: String,
      paidAt: Date,
      refundAmount: Number,
      refundedAt: Date,
    },
    commission: {
      rate: { type: Number, default: 0.15 }, // 15% platform fee
      amount: Number,
      photographerEarnings: Number,
    },
    deliveryDetails: {
      estimatedDate: Date,
      deliveredAt: Date,
      downloadLinks: [String],
      notes: String,
    },
    cancellation: {
      cancelledBy: { type: String, enum: ['client', 'photographer', 'admin'] },
      reason: String,
      cancelledAt: Date,
    },
    timeline: [
      {
        status: String,
        message: String,
        timestamp: { type: Date, default: Date.now },
      },
    ],
    reviewLeft: { type: Boolean, default: false },
  },
  { timestamps: true }
);

bookingSchema.index({ client: 1, status: 1 });
bookingSchema.index({ photographer: 1, status: 1 });
bookingSchema.index({ date: 1 });
bookingSchema.index({ bookingId: 1 });

module.exports = mongoose.model('Booking', bookingSchema);
