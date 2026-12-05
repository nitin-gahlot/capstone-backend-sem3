import dns from "node:dns";

dns.setServers(["8.8.8.8", "8.8.4.4"]);
import '../config/env.js';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Address from '../models/Address.js';
import Category from '../models/Category.js';
import Product from '../models/Product.js';
import Cart from '../models/Cart.js';
import Wishlist from '../models/Wishlist.js';
import Order from '../models/Order.js';
import Review from '../models/Review.js';
import { connectDB } from '../config/db.js';
import { calculateTotals } from '../utils/pricing.js';
import * as data from './data.js';

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

// Wipes the ShopNest collections and loads demo data. Used by `npm run seed` and `npm run dev:mem`.
export async function seedDatabase({ quiet = false } = {}) {
  const log = (...a) => !quiet && console.log(...a);

  await Promise.all([
    User.deleteMany({}), Address.deleteMany({}), Category.deleteMany({}), Product.deleteMany({}),
    Cart.deleteMany({}), Wishlist.deleteMany({}), Order.deleteMany({}), Review.deleteMany({}),
  ]);

  // Users are created one by one so the password-hashing hook runs.
  const users = {};
  for (const u of data.users) users[u.email] = await User.create(u);
  log(`  users:      ${data.users.length}`);

  for (const [email, list] of Object.entries(data.addresses)) {
    await Address.insertMany(list.map((a) => ({ ...a, user: users[email]._id })));
  }

  const cats = {};
  for (const c of data.categories) cats[c.name] = await Category.create(c);
  log(`  categories: ${data.categories.length}`);

  const admin = users['admin@shopnest.dev'];
  const products = {};
  for (const p of data.products) {
    products[p.name] = await Product.create({ ...p, category: cats[p.category]._id, createdBy: admin._id });
  }
  log(`  products:   ${data.products.length}`);

  // A few historical orders so the dashboards and order history are not empty.
  const aarav = users['customer@shopnest.dev'];
  const priya = users['priya@shopnest.dev'];
  const addrOf = async (user) => {
    const a = await Address.findOne({ user: user._id, isDefault: true }).lean();
    const { fullName, phone, line1, line2, city, state, postalCode, country } = a;
    return { fullName, phone, line1, line2, city, state, postalCode, country };
  };
  const line = (name, quantity, options = {}) => {
    const p = products[name];
    return { product: p._id, name: p.name, image: p.images[0], price: p.price, quantity, options };
  };
  const history = (steps, by) => steps.map(([status, note, day]) => ({ status, note, at: daysAgo(day), by }));

  let n = 1000;
  const orderNo = () => `SN-DEMO-${++n}`;
  const seedOrders = [
    {
      user: aarav, method: 'MOCK_ONLINE', payment: 'Paid', status: 'Delivered', created: 9,
      items: [line('Aurora Wireless Noise-Cancelling Headphones', 1, { Color: 'Black' }), line('Essential Cotton Crew T-Shirt', 2, { Size: 'M' })],
      steps: [['Placed', 'Payment received (test mode)', 9], ['Confirmed', '', 8], ['Shipped', 'Shipped via DemoExpress', 7], ['Delivered', '', 5]],
    },
    {
      user: aarav, method: 'COD', payment: 'Pending', status: 'Shipped', created: 3,
      items: [line('Grip Pro Yoga Mat 6mm', 1, { Color: 'Teal' })],
      steps: [['Placed', 'Cash on delivery', 3], ['Confirmed', '', 2], ['Shipped', 'Out for delivery soon', 1]],
    },
    {
      user: priya, method: 'MOCK_ONLINE', payment: 'Paid', status: 'Confirmed', created: 1,
      items: [line('Hydra Glow Face Serum 30ml', 2), line('Stoneware Coffee Mug Set (4 pcs)', 1)],
      steps: [['Placed', 'Payment received (test mode)', 1], ['Confirmed', '', 0]],
    },
    {
      user: priya, method: 'COD', payment: 'Pending', status: 'Placed', created: 0,
      items: [line('Velocity Running Sneakers', 1, { Size: 'UK 8' })],
      steps: [['Placed', 'Cash on delivery', 0]],
    },
    {
      user: priya, method: 'MOCK_ONLINE', payment: 'Refunded', status: 'Cancelled', created: 6,
      items: [line('Pulse Smart Fitness Watch', 1, { Strap: 'Pink' })],
      steps: [['Placed', 'Payment received (test mode)', 6], ['Cancelled', 'Changed my mind', 6]],
    },
  ];

  for (const o of seedOrders) {
    const createdAt = daysAgo(o.created);
    await Order.create({
      orderNumber: orderNo(),
      user: o.user._id,
      items: o.items,
      shippingAddress: await addrOf(o.user),
      paymentMethod: o.method,
      paymentStatus: o.payment,
      paymentResult: o.method === 'MOCK_ONLINE' ? { transactionId: `MOCKTXN-DEMO${n}`, paidAt: createdAt, attempts: 1 } : { attempts: 0 },
      ...calculateTotals(o.items),
      orderStatus: o.status,
      statusHistory: history(o.steps, o.user._id),
      deliveredAt: o.status === 'Delivered' ? daysAgo(5) : undefined,
      cancelledAt: o.status === 'Cancelled' ? createdAt : undefined,
      cancelReason: o.status === 'Cancelled' ? 'Changed my mind' : undefined,
      createdAt,
    });
  }
  log(`  orders:     ${seedOrders.length}`);

  // Reviews (Aarav's delivered order makes him eligible).
  const reviews = [
    { user: aarav, product: 'Aurora Wireless Noise-Cancelling Headphones', rating: 5, comment: 'Excellent noise cancellation and the battery lasts forever. Very comfortable.' },
    { user: aarav, product: 'Essential Cotton Crew T-Shirt', rating: 4, comment: 'Good fabric and fit. Slightly long, but great value.' },
    { user: priya, product: 'Aurora Wireless Noise-Cancelling Headphones', rating: 4, comment: 'Great sound. The case could be smaller.' },
  ];
  for (const r of reviews) {
    await Review.create({ user: r.user._id, product: products[r.product]._id, rating: r.rating, comment: r.comment });
  }
  for (const name of new Set(reviews.map((r) => r.product))) await Review.syncProductRating(products[name]._id);

  await Wishlist.create({
    user: aarav._id,
    products: [products['Lumen Mirrorless Camera Kit']._id, products['Amber Noir Eau de Parfum 50ml']._id],
  });

  log('Seed complete.');
}

// Run directly: `npm run seed`
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.env.NODE_ENV === 'production' && !process.argv.includes('--force')) {
    console.error('Refusing to wipe a production database. Re-run with --force if you are sure.');
    process.exit(1);
  }
  try {
    await connectDB(process.env.MONGO_URI);
    console.log('Seeding database...');
    await seedDatabase();
    console.log('\nDemo accounts:\n  admin@shopnest.dev / Admin@123\n  customer@shopnest.dev / Customer@123\n  priya@shopnest.dev / Customer@123');
  } catch (err) {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}
