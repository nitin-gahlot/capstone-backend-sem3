import mongoose from 'mongoose';
import Cart from '../models/Cart.js';
import Product from '../models/Product.js';
import { ApiError } from '../utils/ApiError.js';
import { variantKeyOf } from '../utils/helpers.js';
import { calculateTotals } from '../utils/pricing.js';

export const MAX_QTY_PER_ITEM = 10;

const getOrCreateCart = async (userId) =>
  (await Cart.findOne({ user: userId })) || Cart.create({ user: userId, items: [] });

// Checks the chosen options against the product's variants. Every variant must be chosen.
function normaliseOptions(product, options = {}) {
  const clean = {};
  for (const variant of product.variants) {
    const chosen = options[variant.name];
    if (!chosen) throw new ApiError(400, `Please select a ${variant.name.toLowerCase()}`);
    if (!variant.options.includes(chosen)) throw new ApiError(400, `"${chosen}" is not a valid ${variant.name}`);
    clean[variant.name] = chosen;
  }
  return clean;
}

// Turns the stored cart into the response shape: live product data, stock warnings and server-side totals.
// Items whose product was deleted or unpublished are removed.
export async function buildCartView(cart) {
  await cart.populate('items.product', 'name price mrp images stock status variants');
  const removed = cart.items.filter((i) => !i.product || i.product.status !== 'active');
  if (removed.length) {
    cart.items = cart.items.filter((i) => i.product && i.product.status === 'active');
    await cart.save();
  }

  const items = cart.items.map((i) => ({
    _id: i._id,
    product: {
      _id: i.product._id,
      name: i.product.name,
      price: i.product.price,
      mrp: i.product.mrp,
      image: i.product.images[0],
      stock: i.product.stock,
    },
    quantity: i.quantity,
    options: i.options || {},
    lineTotal: i.product.price * i.quantity,
    inStock: i.product.stock >= i.quantity,
  }));

  return {
    _id: cart._id,
    items,
    itemCount: items.reduce((n, i) => n + i.quantity, 0),
    totals: calculateTotals(items.map((i) => ({ price: i.product.price, quantity: i.quantity }))),
    hasStockIssues: items.some((i) => !i.inStock),
    removedCount: removed.length,
  };
}

// GET /api/cart
export const getCart = async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  res.json({ success: true, data: await buildCartView(cart) });
};

// POST /api/cart/items  { productId, quantity, options }
export const addToCart = async (req, res) => {
  const { productId, quantity = 1, options } = req.body;
  if (!mongoose.isValidObjectId(productId)) throw new ApiError(400, 'Invalid product');
  const product = await Product.findById(productId);
  if (!product || product.status !== 'active') throw new ApiError(404, 'Product not found');
  if (product.stock < 1) throw new ApiError(400, 'This product is out of stock');

  const cleanOptions = normaliseOptions(product, options);
  const variantKey = variantKeyOf(cleanOptions);
  const cart = await getOrCreateCart(req.user._id);
  const existing = cart.items.find((i) => String(i.product) === String(product._id) && i.variantKey === variantKey);

  const newQty = (existing?.quantity || 0) + quantity;
  if (newQty > MAX_QTY_PER_ITEM) throw new ApiError(400, `You can buy at most ${MAX_QTY_PER_ITEM} of this item`);
  if (newQty > product.stock) throw new ApiError(400, `Only ${product.stock} left in stock`);

  if (existing) existing.quantity = newQty;
  else cart.items.push({ product: product._id, quantity, options: cleanOptions, variantKey });
  await cart.save();

  res.status(201).json({ success: true, message: 'Added to cart', data: await buildCartView(cart) });
};

// PATCH /api/cart/items/:itemId  { quantity }
export const updateCartItem = async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Cart item not found');

  const product = await Product.findById(item.product);
  if (!product || product.status !== 'active') throw new ApiError(404, 'Product is no longer available');
  const { quantity } = req.body;
  if (quantity > product.stock) throw new ApiError(400, `Only ${product.stock} left in stock`);

  item.quantity = quantity;
  await cart.save();
  res.json({ success: true, message: 'Cart updated', data: await buildCartView(cart) });
};

// DELETE /api/cart/items/:itemId
export const removeCartItem = async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  const item = cart.items.id(req.params.itemId);
  if (!item) throw new ApiError(404, 'Cart item not found');
  item.deleteOne();
  await cart.save();
  res.json({ success: true, message: 'Item removed', data: await buildCartView(cart) });
};

// DELETE /api/cart
export const clearCart = async (req, res) => {
  const cart = await getOrCreateCart(req.user._id);
  cart.items = [];
  await cart.save();
  res.json({ success: true, message: 'Cart cleared', data: await buildCartView(cart) });
};
