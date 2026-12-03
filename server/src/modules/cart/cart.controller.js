const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const cartService = require('./cart.service');

const getCart = asyncHandler(async (req, res) => {
  const cart = await cartService.getCart(req.user.id);
  return sendSuccess(res, { data: { cart } });
});

const addItem = asyncHandler(async (req, res) => {
  const cart = await cartService.addItem(req.user.id, req.validated.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Item added to cart',
    data: { cart },
  });
});

const updateItem = asyncHandler(async (req, res) => {
  const cart = await cartService.updateItem(req.user.id, req.validated.params.itemId, req.validated.body);
  return sendSuccess(res, {
    message: 'Cart updated',
    data: { cart },
  });
});

const removeItem = asyncHandler(async (req, res) => {
  const cart = await cartService.removeItem(req.user.id, req.validated.params.itemId);
  return sendSuccess(res, {
    message: 'Item removed from cart',
    data: { cart },
  });
});

const clearCart = asyncHandler(async (req, res) => {
  const cart = await cartService.clearCart(req.user.id);
  return sendSuccess(res, {
    message: 'Cart cleared',
    data: { cart },
  });
});

const syncCart = asyncHandler(async (req, res) => {
  const cart = await cartService.syncCart(req.user.id, req.validated.body);
  return sendSuccess(res, {
    message: 'Cart synchronized',
    data: { cart },
  });
});

module.exports = {
  getCart,
  addItem,
  updateItem,
  removeItem,
  clearCart,
  syncCart,
};
