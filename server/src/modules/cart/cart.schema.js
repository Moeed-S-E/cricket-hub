const { z } = require('zod');

const addCartItemSchema = z.object({
  productId: z.string().uuid('Valid productId is required'),
  size: z.string().trim().max(50).optional().default(''),
  quantity: z.coerce.number().int().min(1, 'Quantity must be at least 1').max(99),
});

const updateCartItemSchema = z.object({
  quantity: z.coerce.number().int().min(0, 'Quantity cannot be negative').max(99),
});

const syncCartSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        size: z.string().trim().max(50).optional().default(''),
        quantity: z.coerce.number().int().min(1).max(99),
      })
    )
    .max(50),
});

const itemIdParamSchema = z.object({
  itemId: z.string().uuid('Invalid cart item ID'),
});

module.exports = {
  addCartItemSchema,
  updateCartItemSchema,
  syncCartSchema,
  itemIdParamSchema,
};
