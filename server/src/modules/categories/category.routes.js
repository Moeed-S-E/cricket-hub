const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const { createTaxonomyService, idParamSchema } = require('../../utils/taxonomyService');
const { authenticate, requireRole } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const { createCategorySchema, updateCategorySchema } = require('./category.schema');

const categoryService = createTaxonomyService({
  modelName: 'category',
  label: 'Category',
  imageField: 'imageUrl',
});

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const categories = await categoryService.list();
    return sendSuccess(res, { data: { categories } });
  })
);

router.get(
  '/:idOrSlug',
  asyncHandler(async (req, res) => {
    const category = await categoryService.getByIdOrSlug(req.params.idOrSlug);
    return sendSuccess(res, { data: { category } });
  })
);

router.post(
  '/',
  authenticate,
  requireRole('admin'),
  validate({ body: createCategorySchema }),
  asyncHandler(async (req, res) => {
    const category = await categoryService.create(req.validated.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Category created successfully',
      data: { category },
    });
  })
);

router.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema, body: updateCategorySchema }),
  asyncHandler(async (req, res) => {
    const category = await categoryService.update(req.validated.params.id, req.validated.body);
    return sendSuccess(res, {
      message: 'Category updated successfully',
      data: { category },
    });
  })
);

router.delete(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const deleted = await categoryService.remove(req.validated.params.id);
    return sendSuccess(res, {
      message: 'Category deleted successfully',
      data: deleted,
    });
  })
);

module.exports = router;
