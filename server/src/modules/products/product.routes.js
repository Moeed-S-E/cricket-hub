const express = require('express');
const { authenticate, optionalAuth, requireRole } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const { idParamSchema } = require('../../utils/taxonomyService');
const {
  createProductSchema,
  updateProductSchema,
  listProductsQuerySchema,
} = require('./product.schema');
const productController = require('./product.controller');

const router = express.Router();

router.get(
  '/',
  optionalAuth,
  validate({ query: listProductsQuerySchema }),
  productController.listProducts
);
router.get('/:idOrSlug', optionalAuth, productController.getProduct);

router.post(
  '/',
  authenticate,
  requireRole('admin'),
  validate({ body: createProductSchema }),
  productController.createProduct
);

router.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema, body: updateProductSchema }),
  productController.updateProduct
);

router.delete(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema }),
  productController.deleteProduct
);

module.exports = router;
