import crypto from 'crypto';
import User from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { signToken } from '../utils/helpers.js';

const sendAuth = (res, status, user, message) =>
  res.status(status).json({ success: true, message, data: { token: signToken(user), user } });

// POST /api/auth/register  (public) — always creates a customer; admins cannot self-register.
export const register = async (req, res) => {
  const { name, email, password } = req.body;
  if (await User.exists({ email: email.toLowerCase() })) {
    throw new ApiError(409, 'An account with this email already exists');
  }
  const user = await User.create({ name, email, password, role: 'customer' });
  sendAuth(res, 201, user, 'Account created successfully');
};

// POST /api/auth/login  (public)
export const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user || !(await user.matchPassword(password))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (!user.isActive) throw new ApiError(403, 'Your account has been deactivated. Contact support.');
  sendAuth(res, 200, user, `Welcome back, ${user.name.split(' ')[0]}!`);
};

// POST /api/auth/logout  (private) — JWT is stateless; the client discards the token.
export const logout = async (req, res) => {
  res.json({ success: true, message: 'Logged out successfully' });
};

// GET /api/auth/me  (private)
export const getMe = async (req, res) => {
  res.json({ success: true, data: req.user });
};

// PUT /api/auth/me  (private) — update own profile (not email/role).
export const updateMe = async (req, res) => {
  const { name, phone, avatar } = req.body;
  if (name !== undefined) req.user.name = name;
  if (phone !== undefined) req.user.phone = phone;
  if (avatar !== undefined) req.user.avatar = avatar;
  await req.user.save();
  res.json({ success: true, message: 'Profile updated', data: req.user });
};

// PUT /api/auth/change-password  (private)
export const changePassword = async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.matchPassword(currentPassword))) {
    throw new ApiError(400, 'Current password is incorrect');
  }
  if (currentPassword === newPassword) {
    throw new ApiError(400, 'New password must be different from the current password');
  }
  user.password = newPassword;
  await user.save();
  sendAuth(res, 200, user, 'Password changed successfully');
};

// POST /api/auth/forgot-password  (public)
// No email service is configured for this project, so outside production the reset link is
// returned in the response (and logged) so the flow can be demonstrated.
export const forgotPassword = async (req, res) => {
  const genericMessage = 'If an account exists for this email, a password reset link has been generated.';
  const user = await User.findOne({ email: req.body.email.toLowerCase() });
  if (!user) return res.json({ success: true, message: genericMessage });

  const rawToken = crypto.randomBytes(32).toString('hex');
  user.resetPasswordToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  user.resetPasswordExpires = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  await user.save({ validateBeforeSave: false });

  const clientUrl = (process.env.CLIENT_URL || 'http://localhost:5173').split(',')[0].trim().replace(/\/+$/, '');
  const resetUrl = `${clientUrl}/reset-password/${rawToken}`;
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) console.log(`[demo] Password reset link for ${user.email}: ${resetUrl}`);

  res.json({ success: true, message: genericMessage, ...(!isProd && { data: { resetUrl } }) });
};

// POST /api/auth/reset-password/:token  (public)
export const resetPassword = async (req, res) => {
  const hashed = crypto.createHash('sha256').update(req.params.token).digest('hex');
  const user = await User.findOne({
    resetPasswordToken: hashed,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires');
  if (!user) throw new ApiError(400, 'Reset link is invalid or has expired');

  user.password = req.body.password;
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  await user.save();
  sendAuth(res, 200, user, 'Password reset successful. You are now logged in.');
};
