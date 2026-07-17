const axios = require('axios');

const generateAIReview = async (language, code) => {
  try {
    const review = {
      summary: "This is a sample AI review. To get real reviews, integrate with Gemini or OpenAI API.",
      syntaxIssues: ["Sample syntax issue 1", "Sample syntax issue 2"],
      optimization: ["Consider using more efficient loops", "Cache frequently accessed data"],
      security: ["Validate all input", "Use prepared statements for database queries"],
      readability: ["Add more comments", "Break down large functions"],
      overallScore: Math.floor(Math.random() * 40) + 60,
    };
    return review;
  } catch (error) {
    throw new Error('Failed to generate AI review');
  }
};

module.exports = { generateAIReview };
