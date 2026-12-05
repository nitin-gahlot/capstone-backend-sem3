import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';

// GET /api/products/:id/reviews  (public)
export const listReviews = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Product not found');
  const reviews = await Review.find({ product: req.params.id }).sort({ createdAt: -1 }).populate('user', 'name avatar');
  res.json({ success: true, data: reviews });
};

// GET /api/products/:id/reviews/eligibility  (customer) — can the current user review this product?
export const reviewEligibility = async (req, res) => {
  const [purchased, existing] = await Promise.all([
    Order.exists({ user: req.user._id, orderStatus: 'Delivered', 'items.product': req.params.id }),
    Review.findOne({ user: req.user._id, product: req.params.id }),
  ]);
  res.json({ success: true, data: { canReview: Boolean(purchased), existingReview: existing } });
};

// POST /api/products/:id/reviews  (customer)  { rating, comment }
// Only customers with a delivered order for the product may review. Posting again updates the review.
export const upsertReview = async (req, res) => {
  const productId = req.params.id;
  if (!mongoose.isValidObjectId(productId) || !(await Product.exists({ _id: productId }))) {
    throw new ApiError(404, 'Product not found');
  }
  const purchased = await Order.exists({ user: req.user._id, orderStatus: 'Delivered', 'items.product': productId });
  if (!purchased) throw new ApiError(403, 'You can review a product only after it has been delivered to you');

  const { rating, comment = '' } = req.body;
  const existing = await Review.findOne({ user: req.user._id, product: productId });
  let review;
  if (existing) {
    existing.rating = rating;
    existing.comment = comment;
    review = await existing.save();
  } else {
    review = await Review.create({ user: req.user._id, product: productId, rating, comment });
  }
  await Review.syncProductRating(productId);
  res.status(existing ? 200 : 201).json({
    success: true,
    message: existing ? 'Review updated' : 'Thanks for your review!',
    data: review,
  });
};

// DELETE /api/reviews/:id  (review author or admin)
export const deleteReview = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'Review not found');
  const review = await Review.findById(req.params.id);
  if (!review) throw new ApiError(404, 'Review not found');
  if (req.user.role !== 'admin' && String(review.user) !== String(req.user._id)) {
    throw new ApiError(403, 'You can only delete your own review');
  }
  await review.deleteOne();
  await Review.syncProductRating(review.product);
  res.json({ success: true, message: 'Review deleted' });
};
