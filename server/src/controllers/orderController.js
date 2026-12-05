import crypto from 'crypto';
import mongoose from 'mongoose';
import Order, { ALLOWED_TRANSITIONS } from '../models/Order.js';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import Address from '../models/Address.js';
import { ApiError } from '../utils/ApiError.js';
import { calculateTotals } from '../utils/pricing.js';
import { escapeRegex, paginationMeta, parsePagination } from '../utils/helpers.js';

const CUSTOMER_CANCELLABLE = ['Placed', 'Confirmed'];

const newOrderNumber = () =>
  `SN-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

// Adds stock back for every item (used when an order is cancelled or creation fails).
const restock = (items) =>
  Promise.all(items.map((i) => Product.updateOne({ _id: i.product }, { $inc: { stock: i.quantity } })));

// Loads an order the current user may see: the owner, or any admin.
async function findVisibleOrder(id, user) {
  if (!mongoose.isValidObjectId(id)) throw new ApiError(404, 'Order not found');
  const order = await Order.findById(id).populate('user', 'name email');
  if (!order) throw new ApiError(404, 'Order not found');
  if (user.role !== 'admin' && String(order.user._id) !== String(user._id)) {
    // Same response as "missing", so customers can't probe other people's order ids.
    throw new ApiError(404, 'Order not found');
  }
  return order;
}

// POST /api/orders  (customer)  { addressId, paymentMethod: 'MOCK_ONLINE' | 'COD' }
// Turns the cart into an order: validates the address and stock, snapshots items and address,
// reserves stock atomically, computes totals on the server and clears the cart.
export const createOrder = async (req, res) => {
  const { addressId, paymentMethod } = req.body;

  const address = await Address.findOne({ _id: addressId, user: req.user._id });
  if (!address) throw new ApiError(400, 'Please select a valid delivery address');

  const cart = await Cart.findOne({ user: req.user._id }).populate('items.product');
  if (!cart || cart.items.length === 0) throw new ApiError(400, 'Your cart is empty');

  const items = [];
  for (const ci of cart.items) {
    const p = ci.product;
    if (!p || p.status !== 'active') throw new ApiError(409, 'An item in your cart is no longer available. Please review your cart.');
    if (p.stock < ci.quantity) throw new ApiError(409, `Only ${p.stock} of "${p.name}" left in stock. Please update your cart.`);
    items.push({ product: p._id, name: p.name, image: p.images[0], price: p.price, quantity: ci.quantity, options: ci.options || {} });
  }

  // Reserve stock. The conditional update fails if someone else bought the last units meanwhile.
  const reserved = [];
  try {
    for (const item of items) {
      const r = await Product.updateOne(
        { _id: item.product, status: 'active', stock: { $gte: item.quantity } },
        { $inc: { stock: -item.quantity } }
      );
      if (r.modifiedCount !== 1) throw new ApiError(409, `"${item.name}" just went out of stock. Please update your cart.`);
      reserved.push(item);
    }

    const { fullName, phone, line1, line2, city, state, postalCode, country } = address;
    const order = await Order.create({
      orderNumber: newOrderNumber(),
      user: req.user._id,
      items,
      shippingAddress: { fullName, phone, line1, line2, city, state, postalCode, country },
      paymentMethod,
      paymentStatus: 'Pending',
      ...calculateTotals(items),
      orderStatus: 'Placed',
      statusHistory: [
        { status: 'Placed', note: paymentMethod === 'COD' ? 'Cash on delivery' : 'Awaiting payment', by: req.user._id },
      ],
    });

    cart.items = [];
    await cart.save();
    res.status(201).json({ success: true, message: 'Order placed', data: order });
  } catch (err) {
    await restock(reserved);
    throw err;
  }
};

// POST /api/orders/:id/pay  (owner)  { outcome: 'success' | 'failure' }
// MOCK payment gateway for the demo. No card data is collected or stored.
export const payOrder = async (req, res) => {
  const order = await findVisibleOrder(req.params.id, req.user);
  if (String(order.user._id) !== String(req.user._id)) throw new ApiError(403, 'Only the customer can pay for this order');
  if (order.paymentMethod !== 'MOCK_ONLINE') throw new ApiError(400, 'This order is Cash on Delivery');
  if (order.orderStatus === 'Cancelled') throw new ApiError(400, 'This order was cancelled');
  if (order.paymentStatus === 'Paid') throw new ApiError(400, 'This order is already paid');

  order.paymentResult.attempts = (order.paymentResult.attempts || 0) + 1;
  if (req.body.outcome === 'success') {
    order.paymentStatus = 'Paid';
    order.paymentResult.transactionId = `MOCKTXN-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;
    order.paymentResult.paidAt = new Date();
    order.statusHistory.push({ status: 'Placed', note: 'Payment received (test mode)', by: req.user._id });
  } else {
    order.paymentStatus = 'Failed';
    order.statusHistory.push({ status: 'Placed', note: 'Payment failed (test mode)', by: req.user._id });
  }
  await order.save();

  const ok = order.paymentStatus === 'Paid';
  res.status(ok ? 200 : 402).json({
    success: ok,
    message: ok ? 'Payment successful' : 'Payment failed. You can retry from the order page.',
    data: order,
  });
};

// GET /api/orders/my  (customer)
export const myOrders = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 10, 50);
  const filter = { user: req.user._id };
  if (req.query.status) filter.orderStatus = req.query.status;
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, data: orders, pagination: paginationMeta(page, limit, total) });
};

// GET /api/orders/:id  (owner or admin)
export const getOrder = async (req, res) => {
  res.json({ success: true, data: await findVisibleOrder(req.params.id, req.user) });
};

// PATCH /api/orders/:id/cancel  (owner)  { reason }
export const cancelMyOrder = async (req, res) => {
  const order = await findVisibleOrder(req.params.id, req.user);
  if (String(order.user._id) !== String(req.user._id)) throw new ApiError(403, 'You can only cancel your own orders');
  if (!CUSTOMER_CANCELLABLE.includes(order.orderStatus)) {
    throw new ApiError(400, `Orders that are ${order.orderStatus.toLowerCase()} cannot be cancelled`);
  }
  await applyCancellation(order, req.body.reason || 'Cancelled by customer', req.user._id);
  res.json({ success: true, message: 'Order cancelled', data: order });
};

async function applyCancellation(order, reason, byUserId) {
  order.orderStatus = 'Cancelled';
  order.cancelReason = reason;
  order.cancelledAt = new Date();
  if (order.paymentStatus === 'Paid') order.paymentStatus = 'Refunded'; // mock refund
  order.statusHistory.push({ status: 'Cancelled', note: reason, by: byUserId });
  await order.save();
  await restock(order.items);
}

// GET /api/orders  (admin)  ?status=&paymentStatus=&search=<orderNumber>&page=&limit=
export const listOrders = async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, 15, 100);
  const filter = {};
  if (req.query.status) filter.orderStatus = req.query.status;
  if (req.query.paymentStatus) filter.paymentStatus = req.query.paymentStatus;
  if (req.query.search?.trim()) filter.orderNumber = new RegExp(escapeRegex(req.query.search.trim()), 'i');

  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).populate('user', 'name email'),
    Order.countDocuments(filter),
  ]);
  res.json({ success: true, data: orders, pagination: paginationMeta(page, limit, total) });
};

// PATCH /api/orders/:id/status  (admin)  { status, note }
export const updateOrderStatus = async (req, res) => {
  const order = await findVisibleOrder(req.params.id, req.user);
  const { status, note = '' } = req.body;
  const allowed = ALLOWED_TRANSITIONS[order.orderStatus] || [];
  if (!allowed.includes(status)) {
    throw new ApiError(
      400,
      allowed.length
        ? `Cannot move a ${order.orderStatus} order to ${status}. Allowed: ${allowed.join(', ')}`
        : `${order.orderStatus} orders cannot be changed`
    );
  }
  if (status === 'Confirmed' && order.paymentMethod === 'MOCK_ONLINE' && order.paymentStatus !== 'Paid') {
    throw new ApiError(400, 'Online orders can only be confirmed after payment is received');
  }

  if (status === 'Cancelled') {
    await applyCancellation(order, note || 'Cancelled by store', req.user._id);
  } else {
    order.orderStatus = status;
    if (status === 'Delivered') {
      order.deliveredAt = new Date();
      if (order.paymentMethod === 'COD') {
        order.paymentStatus = 'Paid';
        order.paymentResult.paidAt = new Date();
      }
    }
    order.statusHistory.push({ status, note, by: req.user._id });
    await order.save();
  }
  res.json({ success: true, message: `Order marked as ${status}`, data: order });
};
