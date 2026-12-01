const express = require('express');
const router = express.Router();
const {
  createReview,
  getUserReviews,
  updateReview,
  deleteReview,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

// Public route to view user reviews
router.get('/user/:userId', getUserReviews);

// Protected routes
router.use(protect);

router.post('/', createReview);
router.patch('/:id', updateReview);
router.delete('/:id', deleteReview);

module.exports = router;
