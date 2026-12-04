const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const adminService = require('./admin.service');
const reviewService = require('../reviews/review.service');
const uploadService = require('./upload.service');

const uploadImage = asyncHandler(async (req, res) => {
  const image = await uploadService.uploadImage(req.body, req.headers['content-type']);
  return sendSuccess(res, { statusCode: 201, message: 'Image uploaded', data: image });
});

const getDashboard = asyncHandler(async (req, res) => {
  const dashboard = await adminService.getDashboard(req.validated.query);
  return sendSuccess(res, { data: { dashboard } });
});

const listOrders = asyncHandler(async (req, res) => {
  const result = await adminService.listOrders(req.validated.query);
  return sendSuccess(res, {
    data: { orders: result.orders },
    meta: result.meta,
  });
});

const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await adminService.updateOrderStatus(
    req.user.id,
    req.params.id,
    req.validated.body
  );
  return sendSuccess(res, {
    message: `Order status updated to ${order.status}`,
    data: { order },
  });
});

const listUsers = asyncHandler(async (req, res) => {
  const result = await adminService.listUsers(req.validated.query);
  return sendSuccess(res, {
    data: { users: result.users },
    meta: result.meta,
  });
});

const updateUser = asyncHandler(async (req, res) => {
  const user = await adminService.updateUser(
    req.user.id,
    req.validated.params.id,
    req.validated.body
  );
  return sendSuccess(res, {
    message: 'User updated successfully',
    data: { user },
  });
});

const listLowStock = asyncHandler(async (req, res) => {
  const result = await adminService.listLowStockProducts(req.validated.query);
  return sendSuccess(res, {
    data: {
      threshold: result.threshold,
      products: result.products,
    },
    meta: result.meta,
  });
});

const listReviews = asyncHandler(async (req, res) => {
  const result = await adminService.listReviewsForModeration(req.validated.query);
  return sendSuccess(res, {
    data: { reviews: result.reviews },
    meta: result.meta,
  });
});

const deleteReview = asyncHandler(async (req, res) => {
  const result = await reviewService.deleteReview(req.user, req.validated.params.reviewId);
  return sendSuccess(res, {
    message: 'Review removed by admin',
    data: result,
  });
});

module.exports = {
  uploadImage,
  getDashboard,
  listOrders,
  updateOrderStatus,
  listUsers,
  updateUser,
  listLowStock,
  listReviews,
  deleteReview,
};
