const mongoose = require('mongoose');
const Review = require('../models/Review');
const User = require('../models/User');
const Product = require('../models/Product');
const { createNotification } = require('../services/notificationService');
const { NOTIFICATION_TYPES, REFERENCE_TYPES } = require('../utils/notificationTypes');
const { createAuditLog } = require('../services/auditService');

/**
 * Helper to recalculate average rating for a user
 */
const recalculateUserRating = async (userId) => {
  try {
    const reviews = await Review.find({ reviewee: userId });
    if (!reviews || reviews.length === 0) {
      await User.findByIdAndUpdate(userId, { averageRating: 0 });
      return 0;
    }
    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const avg = Number((sum / reviews.length).toFixed(1));
    await User.findByIdAndUpdate(userId, { averageRating: Math.min(5, Math.max(0, avg)) });
    return avg;
  } catch (err) {
    console.error('Error recalculating user average rating:', err.message);
  }
};

/**
 * @desc    Submit a review for a user / product
 * @route   POST /api/reviews
 * @access  Private (Authenticated User)
 */
const createReview = async (req, res) => {
  try {
    const { revieweeId, productId, transactionId, rating, comment } = req.body;

    let targetRevieweeId = revieweeId || req.body.reviewee;
    let targetProductId = productId || req.body.product;
    let targetTransactionId = transactionId || req.body.transaction;

    const currentUserId = req.user._id.toString();

    // If revieweeId is omitted, try resolving from Transaction
    if ((!targetRevieweeId || !mongoose.Types.ObjectId.isValid(targetRevieweeId)) && targetTransactionId && mongoose.Types.ObjectId.isValid(targetTransactionId)) {
      const Transaction = require('../models/Transaction');
      const transaction = await Transaction.findById(targetTransactionId);
      if (transaction) {
        if (transaction.buyer.toString() === currentUserId) {
          targetRevieweeId = transaction.seller;
        } else if (transaction.seller.toString() === currentUserId) {
          targetRevieweeId = transaction.buyer;
        }
        if (!targetProductId) {
          targetProductId = transaction.product;
        }
      }
    }

    if (!targetRevieweeId || !mongoose.Types.ObjectId.isValid(targetRevieweeId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid Reviewee User ID is required',
      });
    }

    const numRating = Number(rating);
    if (!numRating || numRating < 1 || numRating > 5) {
      return res.status(400).json({
        success: false,
        message: 'Rating score must be a number between 1 and 5 stars',
      });
    }

    if (currentUserId === targetRevieweeId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot submit a review for yourself',
      });
    }

    const revieweeUser = await User.findById(targetRevieweeId);
    if (!revieweeUser) {
      return res.status(404).json({
        success: false,
        message: 'User being reviewed was not found',
      });
    }

    // Create Review
    const review = await Review.create({
      reviewer: req.user._id,
      reviewee: targetRevieweeId,
      transaction: targetTransactionId && mongoose.Types.ObjectId.isValid(targetTransactionId) ? targetTransactionId : null,
      product: targetProductId && mongoose.Types.ObjectId.isValid(targetProductId) ? targetProductId : null,
      rating: numRating,
      comment: comment ? comment.trim() : '',
    });

    // Recalculate Average Rating
    await recalculateUserRating(targetRevieweeId);

    await createAuditLog({
      action: 'REVIEW_CREATED',
      entityType: 'Review',
      entityId: review._id,
      description: `Rating of ${numRating} stars submitted for user ${revieweeUser.name}`,
      metadata: { rating: numRating, revieweeId: targetRevieweeId },
      req,
    });

    // Notify reviewee
    await createNotification({
      recipient: targetRevieweeId,
      type: NOTIFICATION_TYPES.REVIEW_RECEIVED,
      title: 'New Review Received',
      message: `You received a ${numRating}-star review from ${req.user.name}.`,
      referenceType: REFERENCE_TYPES.REVIEW,
      referenceId: review._id,
    });

    const populated = await Review.findById(review._id)
      .populate('reviewer', 'name trustScore isVerified')
      .populate('reviewee', 'name trustScore isVerified averageRating')
      .populate('product', 'title category images price');

    return res.status(201).json({
      success: true,
      message: 'Review submitted successfully',
      review: populated,
    });
  } catch (error) {
    console.error('Create review error:', error);
    return res.status(500).json({
      success: false,
      message: error.message || 'Server error submitting review',
    });
  }
};

/**
 * @desc    Get all reviews received by a user
 * @route   GET /api/reviews/user/:userId
 * @access  Public / Authenticated
 */
const getUserReviews = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: 'Valid User ID is required',
      });
    }

    const reviews = await Review.find({ reviewee: userId })
      .populate('reviewer', 'name trustScore isVerified createdAt')
      .populate('product', 'title category images price')
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: reviews.length,
      reviews,
    });
  } catch (error) {
    console.error('Get user reviews error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error retrieving reviews',
    });
  }
};

/**
 * @desc    Update an existing review
 * @route   PATCH /api/reviews/:id
 * @access  Private (Reviewer only)
 */
const updateReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    if (review.reviewer.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to edit this review',
      });
    }

    const { rating, comment } = req.body;

    if (rating !== undefined) {
      const numRating = Number(rating);
      if (numRating < 1 || numRating > 5) {
        return res.status(400).json({
          success: false,
          message: 'Rating score must be between 1 and 5 stars',
        });
      }
      review.rating = numRating;
    }

    if (comment !== undefined) {
      review.comment = comment.trim();
    }

    await review.save();
    await recalculateUserRating(review.reviewee);

    return res.status(200).json({
      success: true,
      message: 'Review updated successfully',
      review,
    });
  } catch (error) {
    console.error('Update review error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error updating review',
    });
  }
};

/**
 * @desc    Delete a review
 * @route   DELETE /api/reviews/:id
 * @access  Private (Reviewer or Admin)
 */
const deleteReview = async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    if (review.reviewer.toString() !== req.user._id.toString() && req.user.role !== 'ADMIN') {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to delete this review',
      });
    }

    const revieweeId = review.reviewee;
    await Review.findByIdAndDelete(req.params.id);
    await recalculateUserRating(revieweeId);

    return res.status(200).json({
      success: true,
      message: 'Review deleted successfully',
    });
  } catch (error) {
    console.error('Delete review error:', error);
    return res.status(500).json({
      success: false,
      message: 'Server error deleting review',
    });
  }
};

module.exports = {
  createReview,
  getUserReviews,
  updateReview,
  deleteReview,
};
