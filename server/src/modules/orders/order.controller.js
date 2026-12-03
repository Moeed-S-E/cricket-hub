const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const orderService = require('./order.service');

const placeOrder = asyncHandler(async (req, res) => {
  const order = await orderService.placeOrder(req.user.id, req.validated.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Order placed successfully',
    data: { order },
  });
});

const listMyOrders = asyncHandler(async (req, res) => {
  const result = await orderService.listMyOrders(req.user.id, req.validated.query);
  return sendSuccess(res, {
    data: { orders: result.orders },
    meta: result.meta,
  });
});

const getOrderDetails = asyncHandler(async (req, res) => {
  const order = await orderService.getOrderDetails(req.user, req.params.id);
  return sendSuccess(res, {
    data: { order },
  });
});

const cancelMyOrder = asyncHandler(async (req, res) => {
  const reason = req.validated?.body?.reason;
  const order = await orderService.cancelMyOrder(req.user.id, req.params.id, reason);
  return sendSuccess(res, {
    message: 'Order cancelled and stock restored',
    data: { order },
  });
});

module.exports = {
  placeOrder,
  listMyOrders,
  getOrderDetails,
  cancelMyOrder,
};
