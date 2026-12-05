import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';

const readToken = (req) => {
  const header = req.headers.authorization || '';
  return header.startsWith('Bearer ') ? header.slice(7) : null;
};

async function userFromToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    throw new ApiError(401, 'Your session is invalid or has expired. Please log in again.');
  }
  const user = await User.findById(payload.id);
  if (!user) throw new ApiError(401, 'The account for this session no longer exists.');
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  if (user.passwordChangedAt && payload.iat * 1000 < user.passwordChangedAt.getTime()) {
    throw new ApiError(401, 'Password was changed recently. Please log in again.');
  }
  return user;
}

// Requires a valid JWT. Sets req.user.
export const protect = async (req, res, next) => {
  const token = readToken(req);
  if (!token) throw new ApiError(401, 'You are not logged in. Please log in to continue.');
  req.user = await userFromToken(token);
  next();
};

// Sets req.user when a valid token is present, but never blocks the request.
export const optionalAuth = async (req, res, next) => {
  const token = readToken(req);
  if (token) {
    try {
      req.user = await userFromToken(token);
    } catch {
      req.user = undefined;
    }
  }
  next();
};

// Role-based authorization, enforced on the server. Use after protect.
export const authorize =
  (...roles) =>
  (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    next();
  };
