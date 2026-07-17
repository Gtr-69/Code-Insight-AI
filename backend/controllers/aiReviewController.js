const { generateAIReview } = require('../services/aiService');
const Review = require('../models/Review');
const ErrorResponse = require('../utils/errorResponse');
const { validationResult } = require('express-validator');

exports.reviewCode = async (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ success: false, errors: errors.array() });
  }

  const { language, code, title } = req.body;

  try {
    const aiReview = await generateAIReview(language, code);

    const review = await Review.create({
      userId: req.user.id,
      language,
      title: title || `Code Review - ${language}`,
      sourceCode: code,
      aiReview,
      score: aiReview.overallScore,
    });

    res.status(200).json({
      success: true,
      data: {
        review,
        aiReview,
      },
    });
  } catch (error) {
    next(error);
  }
};
