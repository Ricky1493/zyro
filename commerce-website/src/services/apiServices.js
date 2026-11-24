import api from './api';

export const publicCommerceService = {
  getCompanyInit: (host, companyCode) => 
    api.get(`/public/init?host=${encodeURIComponent(host)}&companyCode=${encodeURIComponent(companyCode || '')}`),
  
  getCompanyConfig: (host, companyCode) => 
    api.get(`/public/company-config?host=${encodeURIComponent(host)}&companyCode=${encodeURIComponent(companyCode || '')}`),
  
  searchProducts: (companyId, params = {}) => {
    const q = new URLSearchParams();
    q.append('companyId', companyId);
    if (params.search) q.append('search', params.search);
    if (params.nodeIds) q.append('nodeIds', params.nodeIds);
    if (params.sortBy) q.append('sortBy', params.sortBy);
    if (params.page) q.append('page', params.page);
    if (params.pageSize) q.append('pageSize', params.pageSize);
    if (params.featured) q.append('featured', params.featured);
    if (params.minPrice != null) q.append('minPrice', params.minPrice);
    if (params.maxPrice != null) q.append('maxPrice', params.maxPrice);
    return api.get(`/public/catalog/products?${q.toString()}`);
  },

  getProductDetail: (companyId, slug) => 
    api.get(`/public/catalog/product/${encodeURIComponent(slug)}?companyId=${companyId}`),

  getRelatedProducts: (companyId, id, limit = 4) => 
    api.get(`/public/catalog/product/${id}/related?companyId=${companyId}&limit=${limit}`),

  getCatalogFilters: (companyId) => 
    api.get(`/public/catalog/filters?companyId=${companyId}`),

  saveEnquiry: (companyId, data) => 
    api.post(`/public/enquiry?companyId=${companyId}`, data),

  customerLogin: (data) => 
    api.post('/public/auth/login', data),

  customerSignup: (data) => 
    api.post('/public/auth/signup', data),

  getCustomerRecentSearches: (companyId, customerId) => 
    api.get(`/public/customer/recent-searches?companyId=${companyId}&customerId=${customerId}`),

  saveCustomerRecentSearch: (companyId, customerId, searchTerm) => 
    api.post('/public/customer/recent-searches', { companyId, customerId, searchTerm }),

  clearCustomerRecentSearches: (companyId, customerId) => 
    api.delete(`/public/customer/recent-searches?companyId=${companyId}&customerId=${customerId}`),

  getTrendingSearches: (companyId) => 
    api.get(`/public/catalog/trending-searches?companyId=${companyId}`),

  checkout: (data) => 
    api.post('/public/checkout', data),

  initiatePayment: (orderId, data = {}) => 
    api.post(`/public/checkout/${orderId}/initiate-payment`, data),

  verifyPayment: (orderId, data) => 
    api.post(`/public/checkout/${orderId}/verify-payment`, data),

  getMyOrders: () => 
    api.get('/public/orders'),

  getMyOrderDetail: (orderId) => 
    api.get(`/public/orders/${orderId}`),

  getMyAddresses: () => 
    api.get('/public/addresses'),

  saveMyAddress: (data) => 
    api.post('/public/addresses', data),

  updateMyAddress: (addressId, data) => 
    api.put(`/public/addresses/${addressId}`, data),

  deleteMyAddress: (addressId) => 
    api.delete(`/public/addresses/${addressId}`),

  setDefaultShippingAddress: (addressId) => 
    api.put(`/public/addresses/${addressId}/set-default-shipping`),

  setDefaultBillingAddress: (addressId) => 
    api.put(`/public/addresses/${addressId}/set-default-billing`),

  trackPublicOrder: (query, companyId = 1) => 
    api.get(`/public/orders/track?query=${encodeURIComponent(query)}&companyId=${companyId}`),

  getLoyaltyBalance: () => 
    api.get('/public/loyalty/balance'),

  getDealerCredit: () => 
    api.get('/public/dealer/credit'),

  getCmsPage: (companyId, slug) => 
    api.get(`/public/cms/pages/${encodeURIComponent(slug)}?companyId=${companyId}`),

  getCmsFooter: (companyId) => 
    api.get(`/public/cms/footer?companyId=${companyId}`)
};

export const shippingService = {
  getShippingGateways: (companyId, provider) => api.get(`/companies/${companyId}/shipping/gateways${provider ? `?provider=${provider}` : ''}`),
  smartDispatch: (companyId, data) => api.post(`/companies/${companyId}/shipping/smart-dispatch`, data),
  trackShipment: (companyId, awbCode) => api.get(`/companies/${companyId}/shipping/shiprocket/track/${awbCode}`),
  trackVamashipShipment: (companyId, awbCode) => api.get(`/companies/${companyId}/shipping/vamaship/track/${awbCode}`)
};

export default {
  publicCommerceService,
  shippingService
};
