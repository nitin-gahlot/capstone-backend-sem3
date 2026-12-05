import { Router } from 'express';
import { body, param } from 'express-validator';
import * as c from '../controllers/productController.js';
import * as r from '../controllers/reviewController.js';
import { protect, authorize, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const adminOnly = [protect, authorize('admin')];
const id = param('id').isMongoId().withMessage('Invalid product id');

const productFields = (optional) => {
  const f = (name) => (optional ? body(name).optional() : body(name));
  return [
    f('name').trim().isLength({ min: 3, max: 120 }).withMessage('Product name must be 3–120 characters'),
    f('description').trim().isLength({ min: 10, max: 3000 }).withMessage('Description must be 10–3000 characters'),
    f('price').isFloat({ min: 1 }).withMessage('Price must be at least 1').toFloat(),
    body('mrp').optional({ values: 'null' }).isFloat({ min: 0 }).withMessage('MRP must be a positive number').toFloat(),
    f('stock').isInt({ min: 0 }).withMessage('Stock must be a whole number, 0 or more').toInt(),
    f('category').isMongoId().withMessage('Please choose a category'),
    f('images').isArray({ min: 1, max: 6 }).withMessage('Add 1–6 image URLs'),
    body('images.*').trim().isURL().withMessage('Each image must be a valid URL'),
    body('brand').optional().trim().isLength({ max: 60 }).withMessage('Brand must be under 60 characters'),
    body('status').optional().isIn(['active', 'draft']).withMessage('Status must be active or draft'),
    body('featured').optional().isBoolean().withMessage('Featured must be true or false'),
    body('variants').optional().isArray({ max: 3 }).withMessage('At most 3 variant types'),
    body('variants.*.name').trim().notEmpty().withMessage('Variant name is required'),
    body('variants.*.options').isArray({ min: 1 }).withMessage('Each variant needs at least one option'),
    body('mrp').custom((mrp, { req }) => {
      if (mrp && req.body.price && Number(mrp) < Number(req.body.price)) throw new Error('MRP cannot be lower than the price');
      return true;
    }),
  ];
};

router.get('/', c.listProducts);
router.get('/admin/all', ...adminOnly, c.listAllProducts);
router.get('/:id', optionalAuth, validate([id]), c.getProduct);
router.post('/', ...adminOnly, validate(productFields(false)), c.createProduct);
router.put('/:id', ...adminOnly, validate([id, ...productFields(true)]), c.updateProduct);
router.delete('/:id', ...adminOnly, validate([id]), c.deleteProduct);

// Reviews nested under a product
router.get('/:id/reviews', validate([id]), r.listReviews);
router.get('/:id/reviews/eligibility', protect, authorize('customer'), validate([id]), r.reviewEligibility);
router.post(
  '/:id/reviews',
  protect,
  authorize('customer'),
  validate([
    id,
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5').toInt(),
    body('comment').optional().trim().isLength({ max: 1000 }).withMessage('Review must be under 1000 characters'),
  ]),
  r.upsertReview
);

export default router;
