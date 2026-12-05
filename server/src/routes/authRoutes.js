import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import * as c from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();

// Slows down password guessing on login / reset endpoints.
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 50,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { success: false, message: 'Too many attempts. Please try again in a few minutes.' },
});

const email = body('email').trim().notEmpty().withMessage('Email is required').bail().isEmail().withMessage('Enter a valid email');
const strongPassword = (field) =>
  body(field)
    .isString()
    .isLength({ min: 6, max: 64 })
    .withMessage('Password must be 6–64 characters')
    .bail()
    .matches(/[A-Za-z]/)
    .withMessage('Password must contain a letter')
    .matches(/\d/)
    .withMessage('Password must contain a number');

router.post(
  '/register',
  authLimiter,
  validate([
    body('name').trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),
    email,
    strongPassword('password'),
  ]),
  c.register
);
router.post(
  '/login',
  authLimiter,
  validate([email, body('password').notEmpty().withMessage('Password is required')]),
  c.login
);
router.post('/logout', protect, c.logout);
router.get('/me', protect, c.getMe);
router.put(
  '/me',
  protect,
  validate([
    body('name').optional().trim().isLength({ min: 2, max: 50 }).withMessage('Name must be 2–50 characters'),
    body('phone')
      .optional({ values: 'falsy' })
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage('Phone must be a valid 10-digit mobile number'),
    body('avatar').optional({ values: 'falsy' }).trim().isURL().withMessage('Avatar must be a valid URL'),
  ]),
  c.updateMe
);
router.put(
  '/change-password',
  protect,
  validate([body('currentPassword').notEmpty().withMessage('Current password is required'), strongPassword('newPassword')]),
  c.changePassword
);
router.post('/forgot-password', authLimiter, validate([email]), c.forgotPassword);
router.post('/reset-password/:token', authLimiter, validate([strongPassword('password')]), c.resetPassword);

export default router;
