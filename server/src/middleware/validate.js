import { validationResult } from 'express-validator';
import { ApiError } from '../utils/ApiError.js';

// Usage: router.post('/', validate(rules), controller)
// Runs the express-validator rules, then rejects with 400 + field errors if any failed.
export const validate = (rules) => [
  ...rules,
  (req, res, next) => {
    const result = validationResult(req);
    if (result.isEmpty()) return next();
    const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
    next(new ApiError(400, details[0].message, details));
  },
];
