const mongoose = require('mongoose');

const packageSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, min: 0 },
  duration: { type: Number, required: true }, // in minutes
  deliverables: [String],
  extras: [
    {
      name: String,
      price: Number,
    },
  ],
});

const availabilitySlotSchema = new mongoose.Schema({
  dayOfWeek: { type: Number, min: 0, max: 6 }, // 0=Sun, 6=Sat
  startTime: String, // "HH:MM"
  endTime: String,
  isAvailable: { type: Boolean, default: true },
});

const portfolioItemSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: String,
  caption: String,
  category: {
    type: String,
    enum: ['wedding', 'portrait', 'event', 'product', 'real-estate', 'family', 'corporate', 'other'],
    default: 'other',
  },
  featured: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

const photographerSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    bio: {
      type: String,
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
    },
    tagline: {
      type: String,
      maxlength: [200, 'Tagline cannot exceed 200 characters'],
    },
    specializations: [
      {
        type: String,
        enum: ['wedding', 'portrait', 'event', 'product', 'real-estate', 'family', 'corporate', 'other'],
      },
    ],
    experience: {
      type: Number, // years of experience
      default: 0,
      min: 0,
    },
    equipment: [String],
    languages: [String],
    location: {
      city: String,
      state: String,
      country: String,
      coordinates: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] }, // [lng, lat]
      },
      serviceRadius: { type: Number, default: 50 }, // km
    },
    packages: [packageSchema],
    portfolio: [portfolioItemSchema],
    availability: [availabilitySlotSchema],
    blockedDates: [Date],
    ratings: {
      average: { type: Number, default: 0, min: 0, max: 5 },
      count: { type: Number, default: 0 },
    },
    stats: {
      totalBookings: { type: Number, default: 0 },
      completedBookings: { type: Number, default: 0 },
      responseTime: { type: Number, default: 0 }, // avg hours
      responseRate: { type: Number, default: 100 }, // percentage
    },
    socialLinks: {
      instagram: String,
      website: String,
      facebook: String,
      youtube: String,
    },
    stripeAccountId: String,
    isVerified: { type: Boolean, default: false },
    isAvailable: { type: Boolean, default: true },
    profileCompleteness: { type: Number, default: 0 },
    featuredOrder: { type: Number, default: 0 },
    searchBoost: { type: Number, default: 0 },
  },
  { timestamps: true }
);

photographerSchema.index({ 'location.coordinates': '2dsphere' });
photographerSchema.index({ 'ratings.average': -1 });
photographerSchema.index({ specializations: 1 });
photographerSchema.index({ 'location.city': 1 });
photographerSchema.index({ isVerified: 1, isAvailable: 1 });

photographerSchema.pre('save', function (next) {
  const fields = ['bio', 'tagline', 'specializations', 'packages', 'portfolio', 'location.city'];
  let completed = 0;
  const total = fields.length;
  if (this.bio) completed++;
  if (this.tagline) completed++;
  if (this.specializations && this.specializations.length > 0) completed++;
  if (this.packages && this.packages.length > 0) completed++;
  if (this.portfolio && this.portfolio.length > 0) completed++;
  if (this.location && this.location.city) completed++;
  this.profileCompleteness = Math.round((completed / total) * 100);
  next();
});

module.exports = mongoose.model('Photographer', photographerSchema);
