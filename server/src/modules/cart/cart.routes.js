const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const {
  addCartItemSchema,
  updateCartItemSchema,
  syncCartSchema,
  itemIdParamSchema,
} = require('./cart.schema');
const cartController = require('./cart.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', cartController.getCart);
router.delete('/', cartController.clearCart);
router.post('/sync', validate({ body: syncCartSchema }), cartController.syncCart);
router.post('/items', validate({ body: addCartItemSchema }), cartController.addItem);
router.patch(
  '/items/:itemId',
  validate({ params: itemIdParamSchema, body: updateCartItemSchema }),
  cartController.updateItem
);
router.delete('/items/:itemId', validate({ params: itemIdParamSchema }), cartController.removeItem);

module.exports = router;
