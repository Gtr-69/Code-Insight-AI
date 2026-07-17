const express = require('express');
const { body } = require('express-validator');
const { reviewCode } = require('../controllers/aiReviewController');
const { protect } = require('../middleware/auth');
const router = express.Router();

router.post(
  '/review-code',
  protect,
  [
    body('language', 'Language is required').not().isEmpty(),
    body('code', 'Code is required').not().isEmpty(),
  ],
  reviewCode
);

module.exports = router;
