const express = require('express');
const { body } = require('express-validator');
const {
  createReview,
  getReviews,
  getReview,
  updateReview,
  deleteReview,
} = require('../controllers/reviewController');
const { protect } = require('../middleware/auth');
const router = express.Router();

router
  .route('/')
  .post(
    protect,
    [
      body('language', 'Language is required').not().isEmpty(),
      body('title', 'Title is required').not().isEmpty(),
      body('sourceCode', 'Source code is required').not().isEmpty(),
      body('aiReview', 'AI review is required').not().isEmpty(),
      body('score', 'Score is required').isNumeric(),
    ],
    createReview
  )
  .get(protect, getReviews);

router
  .route('/:id')
  .get(protect, getReview)
  .put(protect, updateReview)
  .delete(protect, deleteReview);

module.exports = router;
