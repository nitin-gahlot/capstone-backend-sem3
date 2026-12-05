import mongoose from 'mongoose';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex, paginationMeta, parsePagination } from '../utils/helpers.js';

const SORTS = {
  newest: { createdAt: -1 },
  price_asc: { price: 1, _id: 1 },
  price_desc: { price: -1, _id: 1 },
  rating: { rating: -1, numReviews: -1, _id: 1 },
  name: { name: 1 },
};

const EDITABLE = ['name', 'description', 'brand', 'price', 'mrp', 'images', 'category', 'stock', 'variants', 'status', 'featured'];
const pick = (body) => Object.fromEntries(EDITABLE.filter((f) => body[f] !== undefined).map((f) => [f, body[f]]));

// Builds the Mongo filter shared by the public and admin listings.
async function buildFilter(q, { publicOnly }) {
  const filter = {};

  if (publicOnly) {
    filter.status = 'active';
    const activeCats = await Category.find({ isActive: true }).distinct('_id');
    filter.category = { $in: activeCats };
  } else if (q.status === 'active' || q.status === 'draft') {
    filter.status = q.status;
  }

  if (q.category) {
    const cat = mongoose.isValidObjectId(q.category)
      ? await Category.findById(q.category)
      : await Category.findOne({ slug: q.category });
    if (!cat || (publicOnly && !cat.isActive)) return null; // unknown category -> empty result
    filter.category = cat._id;
  }

  if (q.search?.trim()) {
    const rx = new RegExp(escapeRegex(q.search.trim()), 'i');
    filter.$or = [{ name: rx }, { brand: rx }, { description: rx }];
  }

  const min = parseFloat(q.minPrice);
  const max = parseFloat(q.maxPrice);
  if (!Number.isNaN(min) || !Number.isNaN(max)) {
    filter.price = {};
    if (!Number.isNaN(min)) filter.price.$gte = min;
    if (!Number.isNaN(max)) filter.price.$lte = max;
  }

  const minRating = parseFloat(q.minRating);
  if (!Number.isNaN(minRating)) filter.rating = { $gte: minRating };
  if (q.inStock === 'true') filter.stock = { $gt: 0 };
  if (q.lowStock === 'true') filter.stock = { $lte: 5 };
  if (q.featured === 'true') filter.featured = true;

  return filter;
}

async function runListing(req, res, publicOnly) {
  const { page, limit, skip } = parsePagination(req.query, 12, 50);
  const filter = await buildFilter(req.query, { publicOnly });
  if (!filter) return res.json({ success: true, data: [], pagination: paginationMeta(page, limit, 0) });

  const sort = SORTS[req.query.sort] || SORTS.newest;
  const [items, total] = await Promise.all([
    Product.find(filter).sort(sort).skip(skip).limit(limit).populate('category', 'name slug'),
    Product.countDocuments(filter),
  ]);
  res.json({ success: true, data: items, pagination: paginationMeta(page, limit, total) });
}

// GET /api/products  (public) — search, filter, sort, paginate
// ?search=&category=<slug|id>&minPrice=&maxPrice=&minRating=&inStock=true&featured=true&sort=&page=&limit=
export const listProducts = (req, res) => runListing(req, res, true);

// GET /api/products/admin/all  (admin) — includes drafts; ?status=active|draft&lowStock=true
export const listAllProducts = (req, res) => runListing(req, res, false);

// GET /api/products/:id  (public; drafts visible to admin only)
export const getProduct = async (req, res) => {
  const product = await Product.findById(req.params.id).populate('category', 'name slug isActive');
  const isAdmin = req.user?.role === 'admin';
  if (!product || (!isAdmin && (product.status !== 'active' || !product.category?.isActive))) {
    throw new ApiError(404, 'Product not found');
  }

  const related = product.category
    ? await Product.find({ _id: { $ne: product._id }, category: product.category._id, status: 'active' })
        .limit(4)
        .select('name price mrp images rating numReviews stock')
    : [];

  res.json({ success: true, data: { ...product.toObject(), related } });
};

const ensureCategory = async (id) => {
  if (!mongoose.isValidObjectId(id) || !(await Category.exists({ _id: id }))) {
    throw new ApiError(400, 'Selected category does not exist');
  }
};

// POST /api/products  (admin)
export const createProduct = async (req, res) => {
  await ensureCategory(req.body.category);
  const product = await Product.create({ ...pick(req.body), createdBy: req.user._id });
  res.status(201).json({ success: true, message: 'Product created', data: product });
};

// PUT /api/products/:id  (admin)
export const updateProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  if (req.body.category !== undefined) await ensureCategory(req.body.category);
  Object.assign(product, pick(req.body));
  await product.save();
  res.json({ success: true, message: 'Product updated', data: product });
};

// DELETE /api/products/:id  (admin) — past orders keep their own snapshot of the product.
export const deleteProduct = async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) throw new ApiError(404, 'Product not found');
  await product.deleteOne();
  res.json({ success: true, message: 'Product deleted' });
};
