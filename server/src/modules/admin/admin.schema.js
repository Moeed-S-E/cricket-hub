const { z } = require('zod');

const adminDashboardQuerySchema = z.object({
  days: z.coerce.number().int().min(1).max(365).optional().default(30),
  lowStockThreshold: z.coerce.number().int().min(0).max(1000).optional(),
});

const adminOrdersQuerySchema = z.object({
  search: z.string().trim().optional(),
  status: z.enum(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']).optional(),
  paymentMethod: z.enum(['COD', 'CARD']).optional(),
  paymentStatus: z.enum(['Pending', 'Paid', 'Failed', 'Refunded']).optional(),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  sort: z.enum(['newest', 'oldest', 'total_desc', 'total_asc']).optional().default('newest'),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(15),
});

const updateOrderStatusSchema = z.object({
  status: z.enum(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']),
  note: z.string().trim().max(300).optional(),
});

const adminUsersQuerySchema = z.object({
  search: z.string().trim().optional(),
  role: z.enum(['customer', 'admin']).optional(),
  isBlocked: z.enum(['true', 'false']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

const updateUserAdminSchema = z
  .object({
    isBlocked: z.boolean().optional(),
    role: z.enum(['customer', 'admin']).optional(),
  })
  .refine((data) => data.isBlocked !== undefined || data.role !== undefined, {
    message: 'Provide isBlocked or role to update',
  });

const lowStockQuerySchema = z.object({
  threshold: z.coerce.number().int().min(0).max(1000).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

const adminReviewsQuerySchema = z.object({
  search: z.string().trim().optional(),
  productId: z.string().uuid().optional(),
  rating: z.coerce.number().int().min(1).max(5).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(20),
});

module.exports = {
  adminDashboardQuerySchema,
  adminOrdersQuerySchema,
  updateOrderStatusSchema,
  adminUsersQuerySchema,
  updateUserAdminSchema,
  lowStockQuerySchema,
  adminReviewsQuerySchema,
};
