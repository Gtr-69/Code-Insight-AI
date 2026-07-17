const Review = require('../models/Review');

exports.getDashboardStats = async (req, res, next) => {
  try {
    const userId = req.user.id;

    const totalReviews = await Review.countDocuments({ userId });

    const avgScoreResult = await Review.aggregate([
      { $match: { userId } },
      { $group: { _id: null, averageScore: { $avg: '$score' } } },
    ]);
    const averageScore = avgScoreResult.length > 0 ? Math.round(avgScoreResult[0].averageScore) : 0;

    const languagesUsed = await Review.distinct('language', { userId });

    const latestReviews = await Review.find({ userId })
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({
      success: true,
      data: {
        totalReviews,
        averageScore,
        languagesUsed,
        latestReviews,
      },
    });
  } catch (error) {
    next(error);
  }
};
