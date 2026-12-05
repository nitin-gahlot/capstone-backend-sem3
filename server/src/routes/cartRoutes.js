import { Router } from 'express';
import { body, param } from 'express-validator';
import * as c from '../controllers/cartController.js';
import * as w from '../controllers/wishlistController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const quantity = (optional) =>
  (optional ? body('quantity').optional() : body('quantity'))
    .isInt({ min: 1, max: c.MAX_QTY_PER_ITEM })
    .withMessage(`Quantity must be between 1 and ${c.MAX_QTY_PER_ITEM}`)
    .toInt();

// ---- Cart: /api/cart (customers only) ----
export const cartRouter = Router();
cartRouter.use(protect, authorize('customer'));
cartRouter.get('/', c.getCart);
cartRouter.post(
  '/items',
  validate([
    body('productId').isMongoId().withMessage('Invalid product'),
    quantity(true),
    body('options').optional().isObject().withMessage('Options must be an object'),
  ]),
  c.addToCart
);
cartRouter.patch(
  '/items/:itemId',
  validate([param('itemId').isMongoId().withMessage('Invalid cart item'), quantity(false)]),
  c.updateCartItem
);
cartRouter.delete('/items/:itemId', validate([param('itemId').isMongoId().withMessage('Invalid cart item')]), c.removeCartItem);
cartRouter.delete('/', c.clearCart);

// ---- Wishlist: /api/wishlist (customers only) ----
export const wishlistRouter = Router();
wishlistRouter.use(protect, authorize('customer'));
wishlistRouter.get('/', w.getWishlist);
wishlistRouter.post('/:productId', w.addToWishlist);
wishlistRouter.delete('/:productId', w.removeFromWishlist);
