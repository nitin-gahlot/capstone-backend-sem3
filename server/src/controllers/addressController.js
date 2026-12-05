import Address from '../models/Address.js';
import { ApiError } from '../utils/ApiError.js';

const MAX_ADDRESSES = 10;
const FIELDS = ['fullName', 'phone', 'line1', 'line2', 'city', 'state', 'postalCode', 'country'];
const pick = (body) => Object.fromEntries(FIELDS.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

const findOwn = async (id, userId) => {
  const address = await Address.findOne({ _id: id, user: userId });
  if (!address) throw new ApiError(404, 'Address not found');
  return address;
};

// GET /api/addresses
export const listAddresses = async (req, res) => {
  const addresses = await Address.find({ user: req.user._id }).sort({ isDefault: -1, createdAt: -1 });
  res.json({ success: true, data: addresses });
};

// POST /api/addresses
export const createAddress = async (req, res) => {
  const count = await Address.countDocuments({ user: req.user._id });
  if (count >= MAX_ADDRESSES) throw new ApiError(400, `You can save at most ${MAX_ADDRESSES} addresses`);

  const makeDefault = count === 0 || req.body.isDefault === true;
  if (makeDefault) await Address.updateMany({ user: req.user._id }, { isDefault: false });
  const address = await Address.create({ ...pick(req.body), user: req.user._id, isDefault: makeDefault });
  res.status(201).json({ success: true, message: 'Address saved', data: address });
};

// PUT /api/addresses/:id
export const updateAddress = async (req, res) => {
  const address = await findOwn(req.params.id, req.user._id);
  Object.assign(address, pick(req.body));
  if (req.body.isDefault === true && !address.isDefault) {
    await Address.updateMany({ user: req.user._id }, { isDefault: false });
    address.isDefault = true;
  }
  await address.save();
  res.json({ success: true, message: 'Address updated', data: address });
};

// PATCH /api/addresses/:id/default
export const setDefaultAddress = async (req, res) => {
  const address = await findOwn(req.params.id, req.user._id);
  await Address.updateMany({ user: req.user._id }, { isDefault: false });
  address.isDefault = true;
  await address.save();
  res.json({ success: true, message: 'Default address updated', data: address });
};

// DELETE /api/addresses/:id
export const deleteAddress = async (req, res) => {
  const address = await findOwn(req.params.id, req.user._id);
  await address.deleteOne();
  // Keep exactly one default if any addresses remain.
  if (address.isDefault) {
    const next = await Address.findOne({ user: req.user._id }).sort({ createdAt: -1 });
    if (next) await Address.updateOne({ _id: next._id }, { isDefault: true });
  }
  res.json({ success: true, message: 'Address deleted' });
};
