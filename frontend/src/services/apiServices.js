import api from './api';

export const authService = {
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  refreshToken: (refreshToken) => api.post('/auth/refresh-token', { refreshToken }),
};

export const dashboardService = {
  getStats: () => api.get('/dashboard/stats'),
  getCharts: () => api.get('/dashboard/charts'),
};

export const companyService = {
  getAll: (params) => api.get('/company', { params }),
  getById: (id) => api.get(`/company/${id}`),
  save: (formData) => api.post('/company', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
  setStatus: (id, status) => api.patch(`/company/${id}/status`, { status }),

  // Company Email Settings
  getEmailSettings: (id) => api.get(`/company/${id}/email-settings`),
  saveEmailSettings: (id, data) => api.put(`/company/${id}/email-settings`, data),
};


export const moduleService = {
  get: (companyId) => api.get(`/companies/${companyId}/modules`),
  save: (companyId, data) => api.post(`/companies/${companyId}/modules`, data),
};

export const cmsService = {
  getPages: (companyId) => api.get(`/companies/${companyId}/cms/pages`),
  savePage: (companyId, pageData) => api.post(`/companies/${companyId}/cms/pages`, pageData),
  updatePage: (companyId, id, pageData) => api.put(`/companies/${companyId}/cms/pages/${id}`, pageData),
  deletePage: (companyId, id) => api.delete(`/companies/${companyId}/cms/pages/${id}`),

  getMenus: (companyId) => api.get(`/companies/${companyId}/cms/menus`),
  saveMenus: (companyId, menus) => api.post(`/companies/${companyId}/cms/menus`, menus),

  getFooterSettings: (companyId) => api.get(`/companies/${companyId}/cms/footer`),
  saveFooterSettings: (companyId, data) => api.post(`/companies/${companyId}/cms/footer`, data),
};

export const planService = {
  getAll: () => api.get('/plans'),
  getById: (id) => api.get(`/plans/${id}`),
  save: (data) => api.post('/plans', data),
};

export const subscriptionService = {
  get: (companyId) => api.get(`/companies/${companyId}/subscription`),
  assign: (companyId, data) => api.post(`/companies/${companyId}/subscription/assign`, data),
  renew: (companyId, data) => api.post(`/companies/${companyId}/subscription/renew`, data),
};

export const hierarchyService = {
  get: (companyId) => api.get(`/catalog/${companyId}/hierarchy-levels`),
  save: (companyId, data) => api.post(`/catalog/${companyId}/hierarchy-levels`, data),
  delete: (companyId, id) => api.delete(`/catalog/${companyId}/hierarchy-levels/${id}`),
};

export const crmConfigService = {
  get: (companyId) => api.get(`/companies/${companyId}/crm-config`),
  save: (companyId, data) => api.post(`/companies/${companyId}/crm-config`, data),
};

export const commerceConfigService = {
  get: (companyId) => api.get(`/companies/${companyId}/commerce-config`),
  save: (companyId, data) => api.post(`/companies/${companyId}/commerce-config`, data),
  getTrendingSearches: (companyId) => api.get(`/public/settings/trending-searches?companyId=${companyId}`),
  saveTrendingSearches: (companyId, keywords) => api.post(`/public/settings/trending-searches`, { companyId, keywords }),
};

export const brandingService = {
  get: (companyId) => api.get(`/companies/${companyId}/branding`),
  save: (companyId, formData) => api.post(`/companies/${companyId}/branding`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  }),
};

export const reportsService = {
  getCompanyReport: (params) => api.get('/reports/companies', { params }),
  getSubscriptionReport: () => api.get('/reports/subscriptions'),
  getUsageReport: () => api.get('/reports/usage'),
};

export const companyAdminUserService = {
  getStatus: (companyId) => api.get(`/company/${companyId}/admin-user/status`),
  getAdminUser: (companyId) => api.get(`/company/${companyId}/admin-user`),
  createFirstAdmin: (companyId, data) => api.post(`/company/${companyId}/admin-user`, data),
  updateAdmin: (companyId, userId, data) => api.put(`/company/${companyId}/admin-user/${userId}`, data),
  impersonate: (companyId) => api.post(`/company/${companyId}/admin-user/impersonate`),
};

export const phase7WebsiteService = {
  getPaymentGateways: (companyId) => api.get(`/companies/${companyId}/website/gateways`),
  createPaymentGateway: (companyId, data) => api.post(`/companies/${companyId}/website/gateways`, data),
  updatePaymentGateway: (companyId, id, data) => api.put(`/companies/${companyId}/website/gateways/${id}`, data),
  deletePaymentGateway: (companyId, id) => api.delete(`/companies/${companyId}/website/gateways/${id}`),

  getEmailSettings: (companyId) => api.get(`/companies/${companyId}/website/email-settings`),
  updateEmailSettings: (companyId, data) => api.put(`/companies/${companyId}/website/email-settings`, data),
  sendTestEmail: (companyId, data) => api.post(`/companies/${companyId}/website/email-settings/test`, data),

  getSocialMediaLinks: (companyId) => api.get(`/companies/${companyId}/website/social-media`),
  createSocialMediaLink: (companyId, data) => api.post(`/companies/${companyId}/website/social-media`, data),
  updateSocialMediaLink: (companyId, id, data) => api.put(`/companies/${companyId}/website/social-media/${id}`, data),
  deleteSocialMediaLink: (companyId, id) => api.delete(`/companies/${companyId}/website/social-media/${id}`),
};

export const shippingService = {
  getShippingGateways: (companyId, provider) => api.get(`/companies/${companyId}/shipping/gateways${provider ? `?provider=${provider}` : ''}`),
  getShippingGateway: (companyId, provider = 'Shiprocket') => api.get(`/companies/${companyId}/shipping/gateways?provider=${provider}`),
  saveShippingGateway: (companyId, data) => api.post(`/companies/${companyId}/shipping/gateways`, data),
  updateGatewayPriorities: (companyId, data) => api.post(`/companies/${companyId}/shipping/gateways/priority`, data),
  smartDispatch: (companyId, data) => api.post(`/companies/${companyId}/shipping/smart-dispatch`, data),

  // Shiprocket
  testConnection: (companyId) => api.post(`/companies/${companyId}/shipping/shiprocket/test`),
  checkServiceability: (companyId, data) => api.post(`/companies/${companyId}/shipping/shiprocket/check-serviceability`, data),
  createShipment: (companyId, data) => api.post(`/companies/${companyId}/shipping/shiprocket/create-shipment`, data),
  generateLabel: (companyId, shipmentId) => api.post(`/companies/${companyId}/shipping/shiprocket/generate-label?shipmentId=${shipmentId}`),
  generateManifest: (companyId, shipmentId) => api.post(`/companies/${companyId}/shipping/shiprocket/generate-manifest?shipmentId=${shipmentId}`),
  trackShipment: (companyId, awbCode) => api.get(`/companies/${companyId}/shipping/shiprocket/track/${awbCode}`),

  // Vamaship
  testVamashipConnection: (companyId) => api.post(`/companies/${companyId}/shipping/vamaship/test`),
  checkVamashipRates: (companyId, data) => api.post(`/companies/${companyId}/shipping/vamaship/check-rates`, data),
  createVamashipShipment: (companyId, data) => api.post(`/companies/${companyId}/shipping/vamaship/create-shipment`, data),
  generateVamashipLabel: (companyId, shipmentId) => api.post(`/companies/${companyId}/shipping/vamaship/generate-label?shipmentId=${shipmentId}`),
  generateVamashipManifest: (companyId, shipmentId) => api.post(`/companies/${companyId}/shipping/vamaship/generate-manifest?shipmentId=${shipmentId}`),
  trackVamashipShipment: (companyId, awbCode) => api.get(`/companies/${companyId}/shipping/vamaship/track/${awbCode}`)
};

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

  getCmsPage: (companyId, slug) => 
    api.get(`/public/cms/pages/${encodeURIComponent(slug)}?companyId=${companyId}`),

  getCmsFooter: (companyId) => 
    api.get(`/public/cms/footer?companyId=${companyId}`)
};