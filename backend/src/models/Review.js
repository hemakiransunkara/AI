const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Booking',
      required: true,
      unique: true,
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
    ratings: {
      overall: { type: Number, required: true, min: 1, max: 5 },
      quality: { type: Number, min: 1, max: 5 },
      communication: { type: Number, min: 1, max: 5 },
      punctuality: { type: Number, min: 1, max: 5 },
      value: { type: Number, min: 1, max: 5 },
    },
    title: { type: String, maxlength: 200 },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      maxlength: [2000, 'Comment cannot exceed 2000 characters'],
    },
    photos: [
      {
        url: String,
        publicId: String,
      },
    ],
    reply: {
      text: String,
      repliedAt: Date,
    },
    isVerified: { type: Boolean, default: true },
    isVisible: { type: Boolean, default: true },
    helpful: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  },
  { timestamps: true }
);

reviewSchema.post('save', async function () {
  await updatePhotographerRating(this.photographer);
});

reviewSchema.post('remove', async function () {
  await updatePhotographerRating(this.photographer);
});

async function updatePhotographerRating(photographerId) {
  const Photographer = mongoose.model('Photographer');
  const Review = mongoose.model('Review');

  const stats = await Review.aggregate([
    { $match: { photographer: photographerId, isVisible: true } },
    {
      $group: {
        _id: '$photographer',
        avgRating: { $avg: '$ratings.overall' },
        count: { $sum: 1 },
      },
    },
  ]);

  if (stats.length > 0) {
    await Photographer.findByIdAndUpdate(photographerId, {
      'ratings.average': Math.round(stats[0].avgRating * 10) / 10,
      'ratings.count': stats[0].count,
    });
  } else {
    await Photographer.findByIdAndUpdate(photographerId, {
      'ratings.average': 0,
      'ratings.count': 0,
    });
  }
}

reviewSchema.index({ photographer: 1, createdAt: -1 });
reviewSchema.index({ client: 1 });

module.exports = mongoose.model('Review', reviewSchema);
