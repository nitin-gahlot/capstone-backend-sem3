import { Router } from 'express';
import { body, param } from 'express-validator';
import * as c from '../controllers/addressController.js';
import { protect, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';

const router = Router();
router.use(protect, authorize('customer'));

const id = param('id').isMongoId().withMessage('Invalid address id');
const rules = (optional) => {
  const f = (name) => (optional ? body(name).optional() : body(name));
  return [
    f('fullName').trim().isLength({ min: 2, max: 60 }).withMessage('Full name must be 2–60 characters'),
    f('phone').trim().matches(/^[6-9]\d{9}$/).withMessage('Phone must be a valid 10-digit mobile number'),
    f('line1').trim().isLength({ min: 3, max: 120 }).withMessage('Address line 1 must be 3–120 characters'),
    body('line2').optional().trim().isLength({ max: 120 }).withMessage('Address line 2 is too long'),
    f('city').trim().isLength({ min: 2, max: 60 }).withMessage('City is required'),
    f('state').trim().isLength({ min: 2, max: 60 }).withMessage('State is required'),
    f('postalCode').trim().matches(/^\d{6}$/).withMessage('PIN code must be 6 digits'),
    body('isDefault').optional().isBoolean().withMessage('isDefault must be true or false'),
  ];
};

router.get('/', c.listAddresses);
router.post('/', validate(rules(false)), c.createAddress);
router.put('/:id', validate([id, ...rules(true)]), c.updateAddress);
router.patch('/:id/default', validate([id]), c.setDefaultAddress);
router.delete('/:id', validate([id]), c.deleteAddress);

export default router;
