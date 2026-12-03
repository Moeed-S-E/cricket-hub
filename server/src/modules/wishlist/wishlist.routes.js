const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const { addWishlistSchema, productIdParamSchema } = require('./wishlist.schema');
const wishlistController = require('./wishlist.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', wishlistController.getWishlist);
router.post('/', validate({ body: addWishlistSchema }), wishlistController.addToWishlist);
router.delete(
  '/:productId',
  validate({ params: productIdParamSchema }),
  wishlistController.removeFromWishlist
);

module.exports = router;
