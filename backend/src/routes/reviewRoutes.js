const express = require('express');
const router = express.Router();
const { protect, authorize } = require('../middleware/auth');
const {
  createReview,
  getPhotographerReviews,
  replyToReview,
  markHelpful,
  deleteReview,
} = require('../controllers/reviewController');

router.get('/photographer/:photographerId', getPhotographerReviews);

router.use(protect);
router.post('/', authorize('client'), createReview);
router.put('/:id/reply', authorize('photographer'), replyToReview);
router.put('/:id/helpful', markHelpful);
router.delete('/:id', deleteReview);

module.exports = router;
