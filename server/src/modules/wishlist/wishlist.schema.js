const { z } = require('zod');

const addWishlistSchema = z.object({
  productId: z.string().uuid('Valid productId is required'),
});

const productIdParamSchema = z.object({
  productId: z.string().uuid('Valid productId is required'),
});

module.exports = {
  addWishlistSchema,
  productIdParamSchema,
};
