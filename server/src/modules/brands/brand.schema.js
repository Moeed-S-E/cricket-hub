const { z } = require('zod');

const createBrandSchema = z.object({
  name: z.string().trim().min(2, 'Brand name must be at least 2 characters').max(100),
  slug: z.string().trim().min(2).max(120).optional(),
  description: z.string().trim().max(500).nullable().optional(),
  logoUrl: z.string().trim().url('Logo URL must be a valid URL').nullable().optional(),
});

const updateBrandSchema = createBrandSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided for update' }
);

module.exports = {
  createBrandSchema,
  updateBrandSchema,
};
