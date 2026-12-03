const express = require('express');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const { createTaxonomyService, idParamSchema } = require('../../utils/taxonomyService');
const { authenticate, requireRole } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const { createBrandSchema, updateBrandSchema } = require('./brand.schema');

const brandService = createTaxonomyService({
  modelName: 'brand',
  label: 'Brand',
  imageField: 'logoUrl',
});

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (_req, res) => {
    const brands = await brandService.list();
    return sendSuccess(res, { data: { brands } });
  })
);

router.get(
  '/:idOrSlug',
  asyncHandler(async (req, res) => {
    const brand = await brandService.getByIdOrSlug(req.params.idOrSlug);
    return sendSuccess(res, { data: { brand } });
  })
);

router.post(
  '/',
  authenticate,
  requireRole('admin'),
  validate({ body: createBrandSchema }),
  asyncHandler(async (req, res) => {
    const brand = await brandService.create(req.validated.body);
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Brand created successfully',
      data: { brand },
    });
  })
);

router.patch(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema, body: updateBrandSchema }),
  asyncHandler(async (req, res) => {
    const brand = await brandService.update(req.validated.params.id, req.validated.body);
    return sendSuccess(res, {
      message: 'Brand updated successfully',
      data: { brand },
    });
  })
);

router.delete(
  '/:id',
  authenticate,
  requireRole('admin'),
  validate({ params: idParamSchema }),
  asyncHandler(async (req, res) => {
    const deleted = await brandService.remove(req.validated.params.id);
    return sendSuccess(res, {
      message: 'Brand deleted successfully',
      data: deleted,
    });
  })
);

module.exports = router;
