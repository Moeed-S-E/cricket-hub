const { z } = require('zod');

const createReviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'Rating must be between 1 and 5').max(5),
  title: z.string().trim().max(150).nullable().optional(),
  comment: z.string().trim().min(5, 'Review comment must be at least 5 characters').max(2000),
});

const updateReviewSchema = createReviewSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update review' }
);

const listReviewsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

const productReviewParamSchema = z.object({
  productId: z.string().uuid('Valid productId is required'),
});

const reviewIdParamSchema = z.object({
  reviewId: z.string().uuid('Valid reviewId is required'),
});

module.exports = {
  createReviewSchema,
  updateReviewSchema,
  listReviewsQuerySchema,
  productReviewParamSchema,
  reviewIdParamSchema,
};
