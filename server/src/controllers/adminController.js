import mongoose from 'mongoose';
import User from '../models/User.js';
import Order from '../models/Order.js';
import Product from '../models/Product.js';
import Category from '../models/Category.js';
import { ApiError } from '../utils/ApiError.js';
import { escapeRegex, paginationMeta, parsePagination } from '../utils/helpers.js';

const LOW_STOCK_LIMIT = 5;

// GET /api/admin/stats  (admin) — numbers for the dashboard
export const getStats = async (req, res) => {
  // Days are counted in UTC so the keys match Mongo's $dateToString output.
  const since = new Date();
  since.setUTCHours(0, 0, 0, 0);
  since.setUTCDate(since.getUTCDate() - 6); // today + previous 6 days

  const [revenueAgg, statusAgg, customers, products, categories, lowStock, recentOrders, dailyAgg] = await Promise.all([
    Order.aggregate([
      { $match: { paymentStatus: 'Paid' } },
      { $group: { _id: null, revenue: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
    ]),
    Order.aggregate([{ $group: { _id: '$orderStatus', count: { $sum: 1 } } }]),
    User.countDocuments({ role: 'customer' }),
    Product.countDocuments(),
    Category.countDocuments(),
    Product.find({ stock: { $lte: LOW_STOCK_LIMIT } }).sort({ stock: 1 }).limit(8).select('name stock images status'),
    Order.find().sort({ createdAt: -1 }).limit(6).populate('user', 'name email'),
    Order.aggregate([
      { $match: { createdAt: { $gte: since }, orderStatus: { $ne: 'Cancelled' } } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          orders: { $sum: 1 },
          sales: { $sum: '$totalAmount' },
        },
      },
    ]),
  ]);

  const byStatus = Object.fromEntries(statusAgg.map((s) => [s._id, s.count]));
  const dailyMap = Object.fromEntries(dailyAgg.map((d) => [d._id, d]));
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(since);
    d.setUTCDate(since.getUTCDate() + i);
    const key = d.toISOString().slice(0, 10);
    return { date: key, orders: dailyMap[key]?.orders || 0, sales: dailyMap[key]?.sales || 0 };
  });

  res.json({
    success: true,
    data: {
      revenue: revenueAgg[0]?.revenue || 0,
      paidOrders: revenueAgg[0]?.count || 0,
      totalOrders: statusAgg.reduce((n, s) => n + s.count, 0),
      ordersByStatus: byStatus,
      customers,
      products,
      categories,
      lowStock,
      recentOrders,
      last7Days,
    },
  });
};

// GET /api/admin/users  (admin)  ?search=&role=&page=&limit=
export const listUsers = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15, 100);
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  if (req.query.search?.trim()) {
    const rx = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);
  res.json({ success: true, data: users, pagination: paginationMeta(page, limit, total) });
};

// PATCH /api/admin/users/:id/status  (admin)  { isActive }
export const setUserStatus = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new ApiError(404, 'User not found');
  if (String(req.params.id) === String(req.user._id)) throw new ApiError(400, 'You cannot deactivate your own account');
  const user = await User.findById(req.params.id);
  if (!user) throw new ApiError(404, 'User not found');
  user.isActive = req.body.isActive;
  await user.save();
  res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}`, data: user });
};
