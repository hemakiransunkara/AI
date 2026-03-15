import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 30000,
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;
      const refreshToken = localStorage.getItem('refreshToken');

      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh-token`, { refreshToken });
          localStorage.setItem('token', data.token);
          originalRequest.headers.Authorization = `Bearer ${data.token}`;
          return api(originalRequest);
        } catch {
          localStorage.removeItem('token');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        }
      }
    }

    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: (refreshToken) => api.post('/auth/logout', { refreshToken }),
  refreshToken: (token) => api.post('/auth/refresh-token', { refreshToken: token }),
  verifyEmail: (token) => api.get(`/auth/verify-email/${token}`),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.put(`/auth/reset-password/${token}`, { password }),
  getMe: () => api.get('/auth/me'),
  updatePassword: (data) => api.put('/auth/update-password', data),
};

// Photographer API
export const photographerAPI = {
  getAll: (params) => api.get('/photographers', { params }),
  getFeatured: () => api.get('/photographers/featured'),
  getById: (id) => api.get(`/photographers/${id}`),
  getMyProfile: () => api.get('/photographers/me'),
  updateProfile: (data) => api.put('/photographers/me', data),
  updateUserProfile: (formData) => api.put('/photographers/me/user', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  addPackage: (data) => api.post('/photographers/me/packages', data),
  updatePackage: (id, data) => api.put(`/photographers/me/packages/${id}`, data),
  deletePackage: (id) => api.delete(`/photographers/me/packages/${id}`),
  uploadPortfolio: (formData) => api.post('/photographers/me/portfolio', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  deletePortfolio: (photoId) => api.delete(`/photographers/me/portfolio/${photoId}`),
  updateAvailability: (data) => api.put('/photographers/me/availability', data),
  getAvailability: (id) => api.get(`/photographers/${id}/availability`),
};

// Booking API
export const bookingAPI = {
  create: (data) => api.post('/bookings', data),
  getAll: (params) => api.get('/bookings', { params }),
  getById: (id) => api.get(`/bookings/${id}`),
  updateStatus: (id, data) => api.put(`/bookings/${id}/status`, data),
  cancel: (id, data) => api.put(`/bookings/${id}/cancel`, data),
  addDelivery: (id, data) => api.post(`/bookings/${id}/delivery`, data),
};

// Payment API
export const paymentAPI = {
  createIntent: (bookingId) => api.post('/payments/create-intent', { bookingId }),
  confirm: (paymentIntentId) => api.post('/payments/confirm', { paymentIntentId }),
  requestRefund: (bookingId) => api.post(`/payments/refund/${bookingId}`),
};

// Review API
export const reviewAPI = {
  create: (data) => api.post('/reviews', data),
  getPhotographerReviews: (photographerId, params) =>
    api.get(`/reviews/photographer/${photographerId}`, { params }),
  reply: (id, text) => api.put(`/reviews/${id}/reply`, { text }),
  markHelpful: (id) => api.put(`/reviews/${id}/helpful`),
  delete: (id) => api.delete(`/reviews/${id}`),
};

// Message API
export const messageAPI = {
  getConversations: () => api.get('/messages/conversations'),
  getOrCreate: (data) => api.post('/messages/conversations', data),
  getMessages: (conversationId, params) =>
    api.get(`/messages/conversations/${conversationId}/messages`, { params }),
  send: (conversationId, data) =>
    api.post(`/messages/conversations/${conversationId}/messages`, data),
};

// Admin API
export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  toggleUserActive: (id) => api.put(`/admin/users/${id}/toggle-active`),
  getPhotographers: (params) => api.get('/admin/photographers', { params }),
  verifyPhotographer: (id, isVerified) => api.put(`/admin/photographers/${id}/verify`, { isVerified }),
  featurePhotographer: (id, featuredOrder) => api.put(`/admin/photographers/${id}/feature`, { featuredOrder }),
  getBookings: (params) => api.get('/admin/bookings', { params }),
  toggleReviewVisibility: (id, isVisible) => api.put(`/admin/reviews/${id}/visibility`, { isVisible }),
};

export default api;
