const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const {
  checkoutSchema,
  listMyOrdersQuerySchema,
  cancelOrderSchema,
} = require('./order.schema');
const orderController = require('./order.controller');

const router = express.Router();

router.use(authenticate);

router.post('/', validate({ body: checkoutSchema }), orderController.placeOrder);
router.get('/', validate({ query: listMyOrdersQuerySchema }), orderController.listMyOrders);
router.get('/:id', orderController.getOrderDetails);
router.post('/:id/cancel', validate({ body: cancelOrderSchema }), orderController.cancelMyOrder);

module.exports = router;
