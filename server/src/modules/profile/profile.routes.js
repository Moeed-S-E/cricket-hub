const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validate } = require('../../middlewares/validate.middleware');
const {
  updateProfileSchema,
  createAddressSchema,
  updateAddressSchema,
  addressIdParamSchema,
} = require('./profile.schema');
const profileController = require('./profile.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', profileController.getProfile);
router.patch('/', validate({ body: updateProfileSchema }), profileController.updateProfile);
router.get('/dashboard', profileController.getDashboard);

router.get('/addresses', profileController.listAddresses);
router.post('/addresses', validate({ body: createAddressSchema }), profileController.createAddress);
router.patch(
  '/addresses/:addressId',
  validate({ params: addressIdParamSchema, body: updateAddressSchema }),
  profileController.updateAddress
);
router.delete(
  '/addresses/:addressId',
  validate({ params: addressIdParamSchema }),
  profileController.deleteAddress
);

module.exports = router;
