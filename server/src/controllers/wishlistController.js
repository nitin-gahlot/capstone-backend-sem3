import mongoose from 'mongoose';
import Wishlist from '../models/Wishlist.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';

const view = async (userId) => {
  const wishlist = await Wishlist.findOne({ user: userId }).populate({
    path: 'products',
    match: { status: 'active' },
    select: 'name price mrp images stock rating numReviews',
  });
  return wishlist ? wishlist.products.filter(Boolean) : [];
};

// GET /api/wishlist
export const getWishlist = async (req, res) => {
  res.json({ success: true, data: await view(req.user._id) });
};

// POST /api/wishlist/:productId
export const addToWishlist = async (req, res) => {
  const { productId } = req.params;
  if (!mongoose.isValidObjectId(productId) || !(await Product.exists({ _id: productId, status: 'active' }))) {
    throw new ApiError(404, 'Product not found');
  }
  await Wishlist.updateOne({ user: req.user._id }, { $addToSet: { products: productId } }, { upsert: true });
  res.status(201).json({ success: true, message: 'Saved to wishlist', data: await view(req.user._id) });
};

// DELETE /api/wishlist/:productId
export const removeFromWishlist = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.productId)) throw new ApiError(400, 'Invalid product');
  await Wishlist.updateOne({ user: req.user._id }, { $pull: { products: req.params.productId } });
  res.json({ success: true, message: 'Removed from wishlist', data: await view(req.user._id) });
};
