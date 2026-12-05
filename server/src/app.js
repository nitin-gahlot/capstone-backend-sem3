import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import authRoutes from './routes/authRoutes.js';
import addressRoutes from './routes/addressRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import productRoutes from './routes/productRoutes.js';
import orderRoutes from './routes/orderRoutes.js';
import { cartRouter, wishlistRouter } from './routes/cartRoutes.js';
import { adminRouter, reviewRouter } from './routes/adminRoutes.js';
import { notFound, errorHandler } from './middleware/error.js';

const app = express();

// CLIENT_URL: comma-separated frontend URLs. A "*" matches one sub-domain part, so
// https://shopnest-*.vercel.app also allows Vercel's per-deployment preview URLs.
const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((o) => o.trim().replace(/\/+$/, ''))
  .filter(Boolean);
const originPatterns = allowedOrigins.map(
  (o) => new RegExp('^' + o.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[a-z0-9-]+') + '$', 'i')
);
const isAllowedOrigin = (origin) => originPatterns.some((rx) => rx.test(origin));
console.log('CORS allowed origins:', allowedOrigins.join(', '));

app.use(helmet());
app.use(
  cors({
    origin(origin, cb) {
      // Allow tools like Postman (no Origin header) and the configured frontend(s).
      if (!origin || isAllowedOrigin(origin)) return cb(null, true);
      console.warn(`CORS blocked request from ${origin}. Add it to CLIENT_URL to allow it.`);
      cb(null, false); // no CORS headers -> the browser blocks it (instead of a 500 error)
    },
  })
);
app.use(express.json({ limit: '1mb' }));
if (process.env.NODE_ENV !== 'test') app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

app.get('/api/health', (req, res) => res.json({ success: true, message: 'ShopNest API is running', time: new Date() }));

app.use('/api/auth', authRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/products', productRoutes);
app.use('/api/cart', cartRouter);
app.use('/api/wishlist', wishlistRouter);
app.use('/api/orders', orderRoutes);
app.use('/api/reviews', reviewRouter);
app.use('/api/admin', adminRouter);

app.use(notFound);
app.use(errorHandler);

export default app;
