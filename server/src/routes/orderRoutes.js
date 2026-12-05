import { Router } from 'express';
import { body, param } from 'express-validator';
import * as c from '../controllers/orderController.js';
import { ORDER_STATUSES, PAYMENT_METHODS } from '../models/Order.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect);

const id = param('id').isMongoId().withMessage('Invalid order id');

// Customer
router.post(
  '/',
  authorize('customer'),
  validate([
    body('addressId').isMongoId().withMessage('Please select a delivery address'),
    body('paymentMethod').isIn(PAYMENT_METHODS).withMessage('Please choose a payment method'),
  ]),
  c.createOrder
);
router.get('/my', authorize('customer'), c.myOrders);
router.post(
  '/:id/pay',
  authorize('customer'),
  validate([id, body('outcome').isIn(['success', 'failure']).withMessage('outcome must be success or failure')]),
  c.payOrder
);
router.patch(
  '/:id/cancel',
  authorize('customer'),
  validate([id, body('reason').optional().trim().isLength({ max: 200 }).withMessage('Reason is too long')]),
  c.cancelMyOrder
);

// Admin
router.get('/', authorize('admin'), c.listOrders);
router.patch(
  '/:id/status',
  authorize('admin'),
  validate([
    id,
    body('status').isIn(ORDER_STATUSES).withMessage('Invalid order status'),
    body('note').optional().trim().isLength({ max: 200 }).withMessage('Note is too long'),
  ]),
  c.updateOrderStatus
);

// Owner or admin (checked inside the controller)
router.get('/:id', validate([id]), c.getOrder);

export default router;
