const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess } = require('../../utils/apiResponse');
const profileService = require('./profile.service');

const getProfile = asyncHandler(async (req, res) => {
  const data = await profileService.getProfile(req.user.id);
  return sendSuccess(res, { data });
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await profileService.updateProfile(req.user.id, req.validated.body);
  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data: { user },
  });
});

const getDashboard = asyncHandler(async (req, res) => {
  const dashboard = await profileService.getCustomerDashboard(req.user.id);
  return sendSuccess(res, { data: { dashboard } });
});

const listAddresses = asyncHandler(async (req, res) => {
  const addresses = await profileService.listAddresses(req.user.id);
  return sendSuccess(res, { data: { addresses } });
});

const createAddress = asyncHandler(async (req, res) => {
  const address = await profileService.createAddress(req.user.id, req.validated.body);
  return sendSuccess(res, {
    statusCode: 201,
    message: 'Address saved successfully',
    data: { address },
  });
});

const updateAddress = asyncHandler(async (req, res) => {
  const address = await profileService.updateAddress(
    req.user.id,
    req.validated.params.addressId,
    req.validated.body
  );
  return sendSuccess(res, {
    message: 'Address updated successfully',
    data: { address },
  });
});

const deleteAddress = asyncHandler(async (req, res) => {
  const deleted = await profileService.deleteAddress(req.user.id, req.validated.params.addressId);
  return sendSuccess(res, {
    message: 'Address deleted successfully',
    data: deleted,
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getDashboard,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
};
