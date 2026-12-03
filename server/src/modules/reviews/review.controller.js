const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const reviewService = require('./review.service');

const listProductReviews = asyncHandler(async (req, res) => {
  const result = await reviewService.listProductReviews(
    req.validated.params.productId,
    req.validated.query
  );
  return sendSuccess(res, {
    data: {
      reviews: result.reviews,
      ratingSummary: result.ratingSummary,
    },
    meta: result.meta,
  });
});

const createReview = asyncHandler(async (req, res) => {
  const result = await reviewService.createReview(
    req.user.id,
    req.validated.params.productId,
    req.validated.body
  );
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Review submitted successfully',
    data: result,
  });
});

const updateReview = asyncHandler(async (req, res) => {
  const result = await reviewService.updateReview(
    req.user.id,
    req.validated.params.reviewId,
    req.validated.body
  );
  return sendSuccess(res, {
    message: 'Review updated successfully',
    data: result,
  });
});

const deleteReview = asyncHandler(async (req, res) => {
  const result = await reviewService.deleteReview(req.user, req.validated.params.reviewId);
  return sendSuccess(res, {
    message: 'Review deleted successfully',
    data: result,
  });
});

module.exports = {
  listProductReviews,
  createReview,
  updateReview,
  deleteReview,
};
