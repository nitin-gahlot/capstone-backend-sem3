import { Router } from 'express';
import { body, param } from 'express-validator';
import * as c from '../controllers/categoryController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
const adminOnly = [protect, authorize('admin')];
const id = param('id').isMongoId().withMessage('Invalid category id');
const fields = (optional) => [
  (optional ? body('name').optional() : body('name'))
    .trim()
    .isLength({ min: 2, max: 40 })
    .withMessage('Category name must be 2–40 characters'),
  body('description').optional().trim().isLength({ max: 300 }).withMessage('Description must be under 300 characters'),
  body('image').optional({ values: 'falsy' }).trim().isURL().withMessage('Image must be a valid URL'),
  body('isActive').optional().isBoolean().withMessage('isActive must be true or false'),
];

router.get('/', c.listCategories);
router.get('/admin/all', ...adminOnly, c.listAllCategories);
router.get('/:slug', c.getCategoryBySlug);
router.post('/', ...adminOnly, validate(fields(false)), c.createCategory);
router.put('/:id', ...adminOnly, validate([id, ...fields(true)]), c.updateCategory);
router.delete('/:id', ...adminOnly, validate([id]), c.deleteCategory);

export default router;
