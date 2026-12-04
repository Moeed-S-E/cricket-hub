const { z } = require('zod');

const productImageInputSchema = z.object({
  url: z.string().trim().url('Product image URL must be valid'),
  altText: z.string().trim().max(255).nullable().optional(),
  isPrimary: z.boolean().optional().default(false),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2, 'Product name must be at least 2 characters').max(200),
  slug: z.string().trim().min(2).max(220).optional(),
  description: z.string().trim().min(10, 'Description must be at least 10 characters'),
  price: z.coerce.number().positive('Price must be greater than 0'),
  discount: z.coerce.number().min(0).max(100).optional().default(0),
  stock: z.coerce.number().int().min(0, 'Stock cannot be negative'),
  sizes: z.array(z.string().trim().min(1).max(50)).optional().default([]),
  specs: z.record(z.string(), z.any()).optional().default({}),
  isActive: z.boolean().optional().default(true),
  categoryId: z.string().uuid('Valid categoryId is required'),
  brandId: z.string().uuid('Valid brandId is required'),
  images: z.array(productImageInputSchema).optional().default([]),
});

const updateProductSchema = createProductSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

const listProductsQuerySchema = z.object({
  search: z.string().trim().optional(),
  q: z.string().trim().optional(),
  category: z.string().trim().optional(),
  brand: z.string().trim().optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  size: z.string().trim().optional(),
  minRating: z.coerce.number().min(0).max(5).optional(),
  inStock: z.enum(['true', 'false']).optional(),
  includeInactive: z.enum(['true', 'false']).optional(),
  sort: z
    .enum(['price_asc', 'price_desc', 'newest', 'top_rated', 'rating', 'popular', 'popularity'])
    .optional()
    .default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(12),
});

module.exports = {
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema,
};
