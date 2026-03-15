const asyncHandler = require('express-async-handler');
const Photographer = require('../models/Photographer');
const User = require('../models/User');
const APIFeatures = require('../utils/apiFeatures');
const { cloudinary } = require('../config/cloudinary');

exports.getPhotographers = asyncHandler(async (req, res) => {
  const { city, specialization, minPrice, maxPrice, minRating, lat, lng, radius, sort, page, limit } = req.query;

  let filter = { isAvailable: true };

  if (city) filter['location.city'] = { $regex: city, $options: 'i' };
  if (specialization) filter.specializations = specialization;
  if (minRating) filter['ratings.average'] = { $gte: parseFloat(minRating) };

  if (minPrice || maxPrice) {
    filter['packages.price'] = {};
    if (minPrice) filter['packages.price'].$gte = parseFloat(minPrice);
    if (maxPrice) filter['packages.price'].$lte = parseFloat(maxPrice);
  }

  if (lat && lng && radius) {
    filter['location.coordinates'] = {
      $near: {
        $geometry: { type: 'Point', coordinates: [parseFloat(lng), parseFloat(lat)] },
        $maxDistance: parseFloat(radius) * 1000,
      },
    };
  }

  let sortOption = {};
  switch (sort) {
    case 'rating': sortOption = { 'ratings.average': -1, 'ratings.count': -1 }; break;
    case 'price_asc': sortOption = { 'packages.0.price': 1 }; break;
    case 'price_desc': sortOption = { 'packages.0.price': -1 }; break;
    case 'experience': sortOption = { experience: -1 }; break;
    default: sortOption = { featuredOrder: -1, searchBoost: -1, 'ratings.average': -1 };
  }

  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 12;
  const skip = (pageNum - 1) * limitNum;

  const total = await Photographer.countDocuments(filter);
  const photographers = await Photographer.find(filter)
    .populate('user', 'name avatar')
    .sort(sortOption)
    .skip(skip)
    .limit(limitNum)
    .select('-blockedDates -availability -stripeAccountId');

  res.json({
    success: true,
    data: photographers,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      pages: Math.ceil(total / limitNum),
    },
  });
});

exports.getPhotographer = asyncHandler(async (req, res) => {
  const photographer = await Photographer.findById(req.params.id)
    .populate('user', 'name email avatar phone createdAt');

  if (!photographer) {
    res.status(404);
    throw new Error('Photographer not found');
  }

  res.json({ success: true, data: photographer });
});

exports.getMyProfile = asyncHandler(async (req, res) => {
  const photographer = await Photographer.findOne({ user: req.user.id })
    .populate('user', 'name email avatar phone');

  if (!photographer) {
    res.status(404);
    throw new Error('Photographer profile not found');
  }

  res.json({ success: true, data: photographer });
});

exports.updateProfile = asyncHandler(async (req, res) => {
  const allowedFields = [
    'bio', 'tagline', 'specializations', 'experience', 'equipment',
    'languages', 'location', 'socialLinks', 'isAvailable',
  ];

  const updateData = {};
  allowedFields.forEach((field) => {
    if (req.body[field] !== undefined) updateData[field] = req.body[field];
  });

  const photographer = await Photographer.findOneAndUpdate(
    { user: req.user.id },
    updateData,
    { new: true, runValidators: true }
  ).populate('user', 'name email avatar');

  if (!photographer) {
    res.status(404);
    throw new Error('Photographer profile not found');
  }

  res.json({ success: true, data: photographer });
});

exports.addPackage = asyncHandler(async (req, res) => {
  const photographer = await Photographer.findOne({ user: req.user.id });
  if (!photographer) {
    res.status(404);
    throw new Error('Photographer profile not found');
  }

  photographer.packages.push(req.body);
  await photographer.save();

  res.status(201).json({ success: true, data: photographer.packages });
});

exports.updatePackage = asyncHandler(async (req, res) => {
  const photographer = await Photographer.findOne({ user: req.user.id });
  if (!photographer) {
    res.status(404);
    throw new Error('Photographer profile not found');
  }

  const pkg = photographer.packages.id(req.params.packageId);
  if (!pkg) {
    res.status(404);
    throw new Error('Package not found');
  }

  Object.assign(pkg, req.body);
  await photographer.save();

  res.json({ success: true, data: photographer.packages });
});

exports.deletePackage = asyncHandler(async (req, res) => {
  const photographer = await Photographer.findOne({ user: req.user.id });
  if (!photographer) {
    res.status(404);
    throw new Error('Photographer profile not found');
  }

  photographer.packages.pull(req.params.packageId);
  await photographer.save();

  res.json({ success: true, message: 'Package removed' });
});

exports.uploadPortfolioPhoto = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Please upload an image');
  }

  const photographer = await Photographer.findOne({ user: req.user.id });
  if (!photographer) {
    res.status(404);
    throw new Error('Photographer profile not found');
  }

  const portfolioItem = {
    url: req.file.path,
    publicId: req.file.filename,
    caption: req.body.caption || '',
    category: req.body.category || 'other',
    featured: req.body.featured === 'true',
  };

  photographer.portfolio.push(portfolioItem);
  await photographer.save();

  res.status(201).json({ success: true, data: portfolioItem });
});

exports.deletePortfolioPhoto = asyncHandler(async (req, res) => {
  const photographer = await Photographer.findOne({ user: req.user.id });
  if (!photographer) {
    res.status(404);
    throw new Error('Photographer profile not found');
  }

  const photo = photographer.portfolio.id(req.params.photoId);
  if (!photo) {
    res.status(404);
    throw new Error('Photo not found');
  }

  if (photo.publicId) {
    await cloudinary.uploader.destroy(photo.publicId);
  }

  photographer.portfolio.pull(req.params.photoId);
  await photographer.save();

  res.json({ success: true, message: 'Photo removed' });
});

exports.updateAvailability = asyncHandler(async (req, res) => {
  const photographer = await Photographer.findOneAndUpdate(
    { user: req.user.id },
    { availability: req.body.availability, blockedDates: req.body.blockedDates },
    { new: true }
  );

  if (!photographer) {
    res.status(404);
    throw new Error('Photographer profile not found');
  }

  res.json({ success: true, data: { availability: photographer.availability, blockedDates: photographer.blockedDates } });
});

exports.getAvailability = asyncHandler(async (req, res) => {
  const photographer = await Photographer.findById(req.params.id).select('availability blockedDates');

  if (!photographer) {
    res.status(404);
    throw new Error('Photographer not found');
  }

  res.json({ success: true, data: photographer });
});

exports.updateUserProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const updateData = {};
  if (name) updateData.name = name;
  if (phone) updateData.phone = phone;

  if (req.file) {
    const user = await User.findById(req.user.id);
    if (user.avatar && user.avatar.publicId) {
      await cloudinary.uploader.destroy(user.avatar.publicId);
    }
    updateData.avatar = { url: req.file.path, publicId: req.file.filename };
  }

  const user = await User.findByIdAndUpdate(req.user.id, updateData, { new: true, runValidators: true });
  res.json({ success: true, data: user });
});

exports.getFeatured = asyncHandler(async (req, res) => {
  const photographers = await Photographer.find({ isAvailable: true, isVerified: true })
    .populate('user', 'name avatar')
    .sort({ featuredOrder: -1, 'ratings.average': -1 })
    .limit(8)
    .select('bio tagline specializations ratings location packages portfolio');

  res.json({ success: true, data: photographers });
});
