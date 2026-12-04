const express = require('express');
const { authenticate, requireRole } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const { idParamSchema } = require('../../utils/taxonomyService');
const { reviewIdParamSchema } = require('../reviews/review.schema');
const {
  adminDashboardQuerySchema,
  adminOrdersQuerySchema,
  updateOrderStatusSchema,
  adminUsersQuerySchema,
  updateUserAdminSchema,
  lowStockQuerySchema,
  adminReviewsQuerySchema,
} = require('./admin.schema');
const adminController = require('./admin.controller');

const router = express.Router();

router.use(authenticate, requireRole('admin'));

// Raw image body (one file per request); expects Content-Type: image/*
router.post('/uploads', express.raw({ type: 'image/*', limit: '10mb' }), adminController.uploadImage);

router.get(
  '/dashboard',
  validate({ query: adminDashboardQuerySchema }),
  adminController.getDashboard
);

router.get(
  '/orders',
  validate({ query: adminOrdersQuerySchema }),
  adminController.listOrders
);
router.patch(
  '/orders/:id/status',
  validate({ body: updateOrderStatusSchema }),
  adminController.updateOrderStatus
);

router.get(
  '/users',
  validate({ query: adminUsersQuerySchema }),
  adminController.listUsers
);
router.patch(
  '/users/:id',
  validate({ params: idParamSchema, body: updateUserAdminSchema }),
  adminController.updateUser
);

router.get(
  '/low-stock',
  validate({ query: lowStockQuerySchema }),
  adminController.listLowStock
);

router.get(
  '/reviews',
  validate({ query: adminReviewsQuerySchema }),
  adminController.listReviews
);
router.delete(
  '/reviews/:reviewId',
  validate({ params: reviewIdParamSchema }),
  adminController.deleteReview
);

module.exports = router;
