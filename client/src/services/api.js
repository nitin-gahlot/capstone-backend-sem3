import axios from 'axios';

// Production: VITE_API_URL (set in Vercel), falling back to the Render backend.
// Development: '/api', which Vite proxies to the local Express server.
const PROD_API = 'https://capstone-backend-sem3.onrender.com/api';
const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || (import.meta.env.PROD ? PROD_API : '/api'),
  timeout: 60000, // Render's free tier can take ~50s to wake up after being idle
});

const TOKEN_KEY = 'shopnest_token';
export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

api.interceptors.request.use((config) => {
  const token = tokenStore.get();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Normalise every failure into { status, message, details } so pages can show a clear message.
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const status = err.response?.status;
    let message = err.response?.data?.message;
    if (!message) {
      if (err.code === 'ECONNABORTED') message = 'The server took too long to respond. Please try again.';
      else if (!err.response) message = 'Cannot reach the server. Check your connection or that the API is running.';
      else message = 'Something went wrong. Please try again.';
    }
    // An expired/invalid session: drop the token and let AuthContext log the user out.
    if (status === 401 && tokenStore.get()) {
      tokenStore.clear();
      window.dispatchEvent(new Event('auth:expired'));
    }
    return Promise.reject({ status, message, details: err.response?.data?.details || [] });
  }
);

const get = (url, params) => api.get(url, { params }).then((r) => r.data);
const post = (url, body) => api.post(url, body).then((r) => r.data);
const put = (url, body) => api.put(url, body).then((r) => r.data);
const patch = (url, body) => api.patch(url, body).then((r) => r.data);
const del = (url) => api.delete(url).then((r) => r.data);

export const authApi = {
  register: (body) => post('/auth/register', body),
  login: (body) => post('/auth/login', body),
  logout: () => post('/auth/logout'),
  me: () => get('/auth/me'),
  updateMe: (body) => put('/auth/me', body),
  changePassword: (body) => put('/auth/change-password', body),
  forgotPassword: (email) => post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => post(`/auth/reset-password/${token}`, { password }),
};

export const categoryApi = {
  list: () => get('/categories'),
  listAll: () => get('/categories/admin/all'),
  bySlug: (slug) => get(`/categories/${slug}`),
  create: (body) => post('/categories', body),
  update: (id, body) => put(`/categories/${id}`, body),
  remove: (id) => del(`/categories/${id}`),
};

export const productApi = {
  list: (params) => get('/products', params),
  listAll: (params) => get('/products/admin/all', params),
  get: (id) => get(`/products/${id}`),
  create: (body) => post('/products', body),
  update: (id, body) => put(`/products/${id}`, body),
  remove: (id) => del(`/products/${id}`),
  reviews: (id) => get(`/products/${id}/reviews`),
  reviewEligibility: (id) => get(`/products/${id}/reviews/eligibility`),
  submitReview: (id, body) => post(`/products/${id}/reviews`, body),
  deleteReview: (reviewId) => del(`/reviews/${reviewId}`),
};

export const cartApi = {
  get: () => get('/cart'),
  add: (body) => post('/cart/items', body),
  update: (itemId, quantity) => patch(`/cart/items/${itemId}`, { quantity }),
  remove: (itemId) => del(`/cart/items/${itemId}`),
  clear: () => del('/cart'),
};

export const wishlistApi = {
  get: () => get('/wishlist'),
  add: (productId) => post(`/wishlist/${productId}`),
  remove: (productId) => del(`/wishlist/${productId}`),
};

export const addressApi = {
  list: () => get('/addresses'),
  create: (body) => post('/addresses', body),
  update: (id, body) => put(`/addresses/${id}`, body),
  setDefault: (id) => patch(`/addresses/${id}/default`),
  remove: (id) => del(`/addresses/${id}`),
};

export const orderApi = {
  create: (body) => post('/orders', body),
  mine: (params) => get('/orders/my', params),
  get: (id) => get(`/orders/${id}`),
  pay: (id, outcome) => post(`/orders/${id}/pay`, { outcome }),
  cancel: (id, reason) => patch(`/orders/${id}/cancel`, { reason }),
  listAll: (params) => get('/orders', params),
  updateStatus: (id, body) => patch(`/orders/${id}/status`, body),
};

export const adminApi = {
  stats: () => get('/admin/stats'),
  users: (params) => get('/admin/users', params),
  setUserStatus: (id, isActive) => patch(`/admin/users/${id}/status`, { isActive }),
};

export default api;
