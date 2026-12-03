const { z } = require('zod');

const shippingAddressSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(120),
  phone: z.string().trim().min(7, 'Phone number is required').max(30),
  street: z.string().trim().min(4, 'Street address is required').max(255),
  city: z.string().trim().min(2, 'City is required').max(100),
  state: z.string().trim().min(2, 'State/Province is required').max(100),
  postalCode: z.string().trim().min(3, 'Postal code is required').max(30),
  country: z.string().trim().min(2).max(100).optional().default('Pakistan'),
});

const cardDetailsSchema = z.object({
  cardHolderName: z.string().trim().min(2, 'Card holder name is required'),
  cardNumber: z
    .string()
    .trim()
    .regex(/^\d{13,19}$/, 'Card number must be 13 to 19 digits'),
  expiryMonth: z.coerce.number().int().min(1).max(12),
  expiryYear: z.coerce.number().int().min(2025).max(2050),
  cvv: z
    .string()
    .trim()
    .regex(/^\d{3,4}$/, 'CVV must be 3 or 4 digits'),
});

const checkoutSchema = z
  .object({
    addressId: z.string().uuid('Invalid addressId').optional(),
    shippingAddress: shippingAddressSchema.optional(),
    saveAddress: z.boolean().optional().default(false),
    addressLabel: z.string().trim().max(60).optional(),
    paymentMethod: z.enum(['COD', 'CARD']),
    cardDetails: cardDetailsSchema.optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .superRefine((data, ctx) => {
    if (!data.addressId && !data.shippingAddress) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['shippingAddress'],
        message: 'Provide either a saved addressId or shippingAddress details',
      });
    }
    if (data.paymentMethod === 'CARD' && !data.cardDetails) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['cardDetails'],
        message: 'Card details are required for card payments',
      });
    }
  });

const listMyOrdersQuerySchema = z.object({
  status: z.enum(['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled']).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(10),
});

const cancelOrderSchema = z.object({
  reason: z.string().trim().max(300).optional(),
});

module.exports = {
  shippingAddressSchema,
  checkoutSchema,
  listMyOrdersQuerySchema,
  cancelOrderSchema,
};
