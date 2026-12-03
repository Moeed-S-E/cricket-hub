const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const wishlistService = require('./wishlist.service');

const getWishlist = asyncHandler(async (req, res) => {
  const items = await wishlistService.getWishlist(req.user.id);
  return sendSuccess(res, { data: { items } });
});

const addToWishlist = asyncHandler(async (req, res) => {
  const items = await wishlistService.addToWishlist(req.user.id, req.validated.body.productId);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Added to wishlist',
    data: { items },
  });
});

const removeFromWishlist = asyncHandler(async (req, res) => {
  const items = await wishlistService.removeFromWishlist(req.user.id, req.validated.params.productId);
  return sendSuccess(res, {
    message: 'Removed from wishlist',
    data: { items },
  });
});

module.exports = {
  getWishlist,
  addToWishlist,
  removeFromWishlist,
};
