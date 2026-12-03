const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const productService = require('./product.service');

const listProducts = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const result = await productService.listProducts(req.validated.query, { isAdmin });
  return sendSuccess(res, {
    data: { products: result.products },
    meta: result.meta,
  });
});

const getProduct = asyncHandler(async (req, res) => {
  const isAdmin = req.user?.role === 'admin';
  const product = await productService.getProductByIdOrSlug(req.params.idOrSlug, { isAdmin });
  return sendSuccess(res, {
    data: { product },
  });
});

const createProduct = asyncHandler(async (req, res) => {
  const product = await productService.createProduct(req.validated.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Product created successfully',
    data: { product },
  });
});

const updateProduct = asyncHandler(async (req, res) => {
  const product = await productService.updateProduct(req.validated.params.id, req.validated.body);
  return sendSuccess(res, {
    message: 'Product updated successfully',
    data: { product },
  });
});

const deleteProduct = asyncHandler(async (req, res) => {
  const deleted = await productService.deleteProduct(req.validated.params.id);
  return sendSuccess(res, {
    message: 'Product deleted successfully',
    data: deleted,
  });
});

module.exports = {
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
};
