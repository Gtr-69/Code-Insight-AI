const express = require('express');
const {
  getAllUsers,
  getAllReviews,
  deleteUser,
  deleteReview,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/auth');
const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/users', getAllUsers);
router.get('/reviews', getAllReviews);
router.delete('/user/:id', deleteUser);
router.delete('/review/:id', deleteReview);

module.exports = router;
