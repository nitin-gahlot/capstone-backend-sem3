import Category from '../models/Category.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';

const withCounts = async (categories, activeOnly) => {
  const match = activeOnly ? { status: 'active' } : {};
  const counts = await Product.aggregate([{ $match: match }, { $group: { _id: '$category', count: { $sum: 1 } } }]);
  const map = Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
  return categories.map((c) => ({ ...c.toObject(), productCount: map[String(c._id)] || 0 }));
};

// GET /api/categories  (public) — active categories only
export const listCategories = async (req, res) => {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });
  res.json({ success: true, data: await withCounts(categories, true) });
};

// GET /api/categories/admin/all  (admin) — includes inactive
export const listAllCategories = async (req, res) => {
  const categories = await Category.find().sort({ name: 1 });
  res.json({ success: true, data: await withCounts(categories, false) });
};

// GET /api/categories/:slug  (public)
export const getCategoryBySlug = async (req, res) => {
  const category = await Category.findOne({ slug: req.params.slug, isActive: true });
  if (!category) throw new ApiError(404, 'Category not found');
  res.json({ success: true, data: category });
};

// POST /api/categories  (admin)
export const createCategory = async (req, res) => {
  const { name, description, image, isActive } = req.body;
  const category = await Category.create({ name, description, image, isActive });
  res.status(201).json({ success: true, message: 'Category created', data: category });
};

// PUT /api/categories/:id  (admin)
export const updateCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  for (const f of ['name', 'description', 'image', 'isActive']) {
    if (req.body[f] !== undefined) category[f] = req.body[f];
  }
  await category.save();
  res.json({ success: true, message: 'Category updated', data: category });
};

// DELETE /api/categories/:id  (admin) — refuses if products still use it.
export const deleteCategory = async (req, res) => {
  const category = await Category.findById(req.params.id);
  if (!category) throw new ApiError(404, 'Category not found');
  const inUse = await Product.countDocuments({ category: category._id });
  if (inUse > 0) {
    throw new ApiError(409, `Cannot delete: ${inUse} product(s) are in this category. Move or delete them first.`);
  }
  await category.deleteOne();
  res.json({ success: true, message: 'Category deleted' });
};
