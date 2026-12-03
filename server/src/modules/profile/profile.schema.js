const { z } = require('zod');

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(120).optional(),
    phone: z.string().trim().min(7).max(30).optional(),
    currentPassword: z.string().min(1).optional(),
    newPassword: z.string().min(8, 'New password must be at least 8 characters').max(128).optional(),
  })
  .superRefine((data, ctx) => {
    if (Object.keys(data).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'At least one field must be provided for update',
      });
    }
    if (data.newPassword && !data.currentPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['currentPassword'],
        message: 'Current password is required to set a new password',
      });
    }
  });

const createAddressSchema = z.object({
  label: z.string().trim().max(60).nullable().optional(),
  fullName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  street: z.string().trim().min(4).max(255),
  city: z.string().trim().min(2).max(100),
  state: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(30),
  country: z.string().trim().min(2).max(100).optional().default('Pakistan'),
  isDefault: z.boolean().optional().default(false),
});

const updateAddressSchema = createAddressSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field must be provided to update address' }
);

const addressIdParamSchema = z.object({
  addressId: z.string().uuid('Invalid address ID'),
});

module.exports = {
  updateProfileSchema,
  createAddressSchema,
  updateAddressSchema,
  addressIdParamSchema,
};
