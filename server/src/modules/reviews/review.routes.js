const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const {
  createReviewSchema,
  updateReviewSchema,
  listReviewsQuerySchema,
  productReviewParamSchema,
  reviewIdParamSchema,
} = require('./review.schema');
const reviewController = require('./review.controller');

const router = express.Router();

router.get(
  '/products/:productId/reviews',
  validate({ params: productReviewParamSchema, query: listReviewsQuerySchema }),
  reviewController.listProductReviews
);

router.post(
  '/products/:productId/reviews',
  authenticate,
  validate({ params: productReviewParamSchema, body: createReviewSchema }),
  reviewController.createReview
);

router.patch(
  '/reviews/:reviewId',
  authenticate,
  validate({ params: reviewIdParamSchema, body: updateReviewSchema }),
  reviewController.updateReview
);

router.delete(
  '/reviews/:reviewId',
  authenticate,
  validate({ params: reviewIdParamSchema }),
  reviewController.deleteReview
);

module.exports = router;
