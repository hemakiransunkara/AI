const express = require('express');
const router = express.Router();
const { protect, authorize, optionalAuth } = require('../middleware/auth');
const { uploadPortfolio, uploadAvatar } = require('../config/cloudinary');
const {
  getPhotographers,
  getPhotographer,
  getMyProfile,
  updateProfile,
  addPackage,
  updatePackage,
  deletePackage,
  uploadPortfolioPhoto,
  deletePortfolioPhoto,
  updateAvailability,
  getAvailability,
  updateUserProfile,
  getFeatured,
} = require('../controllers/photographerController');

router.get('/', optionalAuth, getPhotographers);
router.get('/featured', getFeatured);
router.get('/me', protect, authorize('photographer'), getMyProfile);
router.put('/me', protect, authorize('photographer'), updateProfile);
router.put('/me/user', protect, uploadAvatar.single('avatar'), updateUserProfile);

router.post('/me/packages', protect, authorize('photographer'), addPackage);
router.put('/me/packages/:packageId', protect, authorize('photographer'), updatePackage);
router.delete('/me/packages/:packageId', protect, authorize('photographer'), deletePackage);

router.post('/me/portfolio', protect, authorize('photographer'), uploadPortfolio.single('photo'), uploadPortfolioPhoto);
router.delete('/me/portfolio/:photoId', protect, authorize('photographer'), deletePortfolioPhoto);

router.put('/me/availability', protect, authorize('photographer'), updateAvailability);

router.get('/:id', optionalAuth, getPhotographer);
router.get('/:id/availability', getAvailability);

module.exports = router;
