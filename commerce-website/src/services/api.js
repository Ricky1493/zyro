import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
export const ASSET_URL = API_BASE_URL.replace('/api', '');

export const getFullAssetUrl = (path) => {
  if (!path) return '';
  if (path.startsWith('http')) return path;
  return `${ASSET_URL}${path.startsWith('/') ? '' : '/'}${path}`;
};

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { 'Content-Type': 'application/json' },
});

// Add interceptor to include the JWT token
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('customerToken') 
    || localStorage.getItem('commerceToken') 
    || localStorage.getItem('accessToken');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const publicService = {
  getCompanyConfig: (host, companyCode) => {
    let url = `/public/company-config?host=${host}`;
    if (companyCode) url += `&companyCode=${companyCode}`;
    return api.get(url);
  },

  /** Get a CMS Page dynamically */
  getCmsPage: (companyId, slug) => api.get(`/public/cms/pages/${slug}?companyId=${companyId}`),

  /** Get dynamic footer settings and pages */
  getCmsFooter: (companyId) => api.get(`/public/cms/footer?companyId=${companyId}`),

  /** Product search with full filter support: featured, minPrice, maxPrice, nodeIds */
  searchProducts: (params) => api.get(`/public/catalog/products`, { params }),

  /** Hierarchy filters (levels + nodes) */
  getFilters: (companyId) => api.get(`/public/catalog/filters?companyId=${companyId}`),

  getProductDetail: (companyId, slug) => api.get(`/public/catalog/product/${slug}?companyId=${companyId}`),

  getRelatedProducts: (companyId, id) => api.get(`/public/catalog/product/${id}/related?companyId=${companyId}`),

  /** Submit enquiry — supports products[] array for multi-product cart */
  saveEnquiry: (companyId, data) => api.post(`/public/enquiry?companyId=${companyId}`, data),

  /** Login for customer and dealer */
  login: (data) => api.post(`/public/auth/login`, data),

  /** Signup for customer and dealer */
  signup: (data) => api.post(`/public/auth/signup`, data),

  /** Place an order */
  checkout: (data) => api.post(`/public/checkout`, data),

  /** Customer recent searches in DB */
  getCustomerRecentSearches: (companyId, customerId) => api.get(`/public/customer/recent-searches?companyId=${companyId}&customerId=${customerId}`),
  saveCustomerRecentSearch: (companyId, customerId, searchTerm) => api.post(`/public/customer/recent-searches`, { companyId, customerId, searchTerm }),
  clearCustomerRecentSearches: (companyId, customerId) => api.delete(`/public/customer/recent-searches?companyId=${companyId}&customerId=${customerId}`),

  /** Dynamic Trending Searches */
  getTrendingSearches: (companyId) => api.get(`/public/catalog/trending-searches?companyId=${companyId}`),

  /** Get user orders */
  getOrders: () => api.get(`/public/orders`),

  /** Get user order detail including dispatches & tracking */
  getOrderDetail: (orderId) => api.get(`/public/orders/${orderId}`),

  /** Track shipment publicly via Shiprocket */
  trackShipment: (awbCode, companyId) => api.get(`/public/shipping/track/${awbCode}?companyId=${companyId}`),

  /** Get user addresses */
  getAddresses: () => api.get(`/public/addresses`),

  /** Save a user address */
  saveAddress: (data) => api.post(`/public/addresses`, data),

  /** Initiate Payment (Supports Razorpay, PhonePe, etc.) */
  initiatePayment: (orderId, data = {}) => api.post(`/public/checkout/${orderId}/initiate-payment`, data),

  /** Verify Payment (Razorpay HMAC or PhonePe status check) */
  verifyPayment: (orderId, paymentData) => api.post(`/public/checkout/${orderId}/verify-payment`, paymentData),
};

export default api;
