import { Router } from 'express';
import { body, param } from 'express-validator';
import * as c from '../controllers/adminController.js';
import { deleteReview } from '../controllers/reviewController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

// ---- /api/admin (admin only) ----
export const adminRouter = Router();
adminRouter.use(protect, authorize('admin'));
adminRouter.get('/stats', c.getStats);
adminRouter.get('/users', c.listUsers);
adminRouter.patch(
  '/users/:id/status',
  validate([
    param('id').isMongoId().withMessage('Invalid user id'),
    body('isActive').isBoolean().withMessage('isActive must be true or false').toBoolean(),
  ]),
  c.setUserStatus
);

// ---- /api/reviews (author or admin) ----
export const reviewRouter = Router();
reviewRouter.delete('/:id', protect, deleteReview);
