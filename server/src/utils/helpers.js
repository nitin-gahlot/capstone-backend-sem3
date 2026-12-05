import jwt from 'jsonwebtoken';

export const signToken = (user) =>
  jwt.sign({ id: user._id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  });

export const slugify = (text) =>
  String(text)
    .toLowerCase()
    .trim()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

// Escape user input before putting it inside a RegExp (prevents ReDoS / regex injection).
export const escapeRegex = (text) => String(text).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const parsePagination = (query, defaultLimit = 12, maxLimit = 50) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  return { page, limit, skip: (page - 1) * limit };
};

export const paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.max(1, Math.ceil(total / limit)),
});

// Builds a stable key for a set of chosen variant options, e.g. { Size: 'M', Color: 'Red' } -> "Color:Red|Size:M".
export const variantKeyOf = (options = {}) =>
  Object.keys(options)
    .sort()
    .map((k) => `${k}:${options[k]}`)
    .join('|');

export const round2 = (n) => Math.round(n * 100) / 100;
