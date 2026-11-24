import api from './api';

const basePath = (companyId) => `/companies/${companyId}`;

export const commerceService = {
  // ── CUSTOMERS ────────────────────────────────────────────────────────

  getCustomers: (companyId, params) => 
    api.get(`${basePath(companyId)}/customers`, { params }),

  getCustomerById: (companyId, id) => 
    api.get(`${basePath(companyId)}/customers/${id}`),

  saveCustomer: (companyId, data, id = 0) => 
    id === 0 
      ? api.post(`${basePath(companyId)}/customers`, data)
      : api.put(`${basePath(companyId)}/customers/${id}`, data),

  updateCustomerStatus: (companyId, id, status) => 
    api.put(`${basePath(companyId)}/customers/${id}/status`, { status }),

  deleteCustomer: (companyId, id) => 
    api.delete(`${basePath(companyId)}/customers/${id}`),

  bulkUploadCustomers: (companyId, data) =>
    api.post(`${basePath(companyId)}/customers/bulk-upload`, data),

  // ── CUSTOMER ADDRESSES ───────────────────────────────────────────────

  getCustomerAddresses: (companyId, customerId) =>
    api.get(`${basePath(companyId)}/customers/${customerId}/addresses`),

  getCustomerAddressById: (companyId, customerId, addressId) =>
    api.get(`${basePath(companyId)}/customers/${customerId}/addresses/${addressId}`),

  saveCustomerAddress: (companyId, customerId, data, addressId = 0) =>
    addressId === 0
      ? api.post(`${basePath(companyId)}/customers/${customerId}/addresses`, data)
      : api.put(`${basePath(companyId)}/customers/${customerId}/addresses/${addressId}`, data),

  deleteCustomerAddress: (companyId, customerId, addressId) =>
    api.delete(`${basePath(companyId)}/customers/${customerId}/addresses/${addressId}`),

  setCustomerAddressDefaultBilling: (companyId, customerId, addressId) =>
    api.put(`${basePath(companyId)}/customers/${customerId}/addresses/${addressId}/set-default-billing`),

  setCustomerAddressDefaultShipping: (companyId, customerId, addressId) =>
    api.put(`${basePath(companyId)}/customers/${customerId}/addresses/${addressId}/set-default-shipping`),

  // ── DEALERS ──────────────────────────────────────────────────────────

  getDealers: (companyId, params) => 
    api.get(`${basePath(companyId)}/dealers`, { params }),

  getDealerById: (companyId, id) => 
    api.get(`${basePath(companyId)}/dealers/${id}`),

  saveDealer: (companyId, data, id = 0) => 
    id === 0 
      ? api.post(`${basePath(companyId)}/dealers`, data)
      : api.put(`${basePath(companyId)}/dealers/${id}`, data),

  updateDealerStatus: (companyId, id, status) => 
    api.put(`${basePath(companyId)}/dealers/${id}/status`, { status }),

  deleteDealer: (companyId, id) => 
    api.delete(`${basePath(companyId)}/dealers/${id}`),

  bulkUploadDealers: (companyId, data) =>
    api.post(`${basePath(companyId)}/dealers/bulk-upload`, data),

  // ── DEALER ADDRESSES ─────────────────────────────────────────────────

  getDealerAddresses: (companyId, dealerId) =>
    api.get(`${basePath(companyId)}/dealers/${dealerId}/addresses`),

  getDealerAddressById: (companyId, dealerId, addressId) =>
    api.get(`${basePath(companyId)}/dealers/${dealerId}/addresses/${addressId}`),

  saveDealerAddress: (companyId, dealerId, data, addressId = 0) =>
    addressId === 0
      ? api.post(`${basePath(companyId)}/dealers/${dealerId}/addresses`, data)
      : api.put(`${basePath(companyId)}/dealers/${dealerId}/addresses/${addressId}`, data),

  deleteDealerAddress: (companyId, dealerId, addressId) =>
    api.delete(`${basePath(companyId)}/dealers/${dealerId}/addresses/${addressId}`),

  setDealerAddressDefaultBilling: (companyId, dealerId, addressId) =>
    api.put(`${basePath(companyId)}/dealers/${dealerId}/addresses/${addressId}/set-default-billing`),

  setDealerAddressDefaultShipping: (companyId, dealerId, addressId) =>
    api.put(`${basePath(companyId)}/dealers/${dealerId}/addresses/${addressId}/set-default-shipping`),

  // ── DEALER PRICING ───────────────────────────────────────────────────

  getDealerPricing: (companyId, dealerId) =>
    api.get(`${basePath(companyId)}/dealers/${dealerId}/pricing`),

  saveDealerPricing: (companyId, dealerId, data) =>
    api.post(`${basePath(companyId)}/dealers/${dealerId}/pricing`, data),

  getDealerPricingHistory: (companyId, dealerId) =>
    api.get(`${basePath(companyId)}/dealers/${dealerId}/pricing-history`),

  // ── DEALER CREDIT & LEDGER ───────────────────────────────────────────

  getDealerCreditSummary: (companyId, dealerId) =>
    api.get(`${basePath(companyId)}/dealers/${dealerId}/credit-summary`),

  updateDealerCreditLimit: (companyId, dealerId, creditLimit) =>
    api.put(`${basePath(companyId)}/dealers/${dealerId}/credit-limit`, { creditLimit }),

  getDealerCreditHistory: (companyId, dealerId) =>
    api.get(`${basePath(companyId)}/dealers/${dealerId}/credit-history`),

  addDealerLedgerEntry: (companyId, dealerId, data) =>
    api.post(`${basePath(companyId)}/dealers/${dealerId}/ledger`, data),

  getDealerLedger: (companyId, dealerId) =>
    api.get(`${basePath(companyId)}/dealers/${dealerId}/ledger`),

  getDealerLedgerSummary: (companyId, dealerId) =>
    api.get(`${basePath(companyId)}/dealers/${dealerId}/ledger-summary`),

  // ── OUTSTANDING TRACKING ─────────────────────────────────────────────

  getOutstandingReport: (companyId) =>
    api.get(`${basePath(companyId)}/dealers/outstanding`),

  getDealerOutstandingDetail: (companyId, dealerId) =>
    api.get(`${basePath(companyId)}/dealers/outstanding/${dealerId}`),

  // ── DASHBOARDS & REPORTS ─────────────────────────────────────────────

  getCustomerDealerDashboard: (companyId) =>
    api.get(`${basePath(companyId)}/dashboard/customer-dealer`),

  getCustomerReport: (companyId, params) =>
    api.get(`${basePath(companyId)}/reports/customers`, { params }),

  getDealerReport: (companyId, params) =>
    api.get(`${basePath(companyId)}/reports/dealers`, { params }),

  getOutstandingCommerceReport: (companyId, params) =>
    api.get(`${basePath(companyId)}/reports/outstanding`, { params }),

  getDealerPricingReport: (companyId, params) =>
    api.get(`${basePath(companyId)}/reports/dealer-pricing`, { params }),

  // ── PHASE 5: ORDERS & DISPATCH MANAGEMENT ────────────────────────────

  getOrders: (companyId, params) => 
    api.get(`${basePath(companyId)}/orders`, { params }),

  getOrderById: (companyId, id) => 
    api.get(`${basePath(companyId)}/orders/${id}`),

  saveOrder: (companyId, data, id = 0) => 
    id === 0 
      ? api.post(`${basePath(companyId)}/orders`, data)
      : api.put(`${basePath(companyId)}/orders/${id}`, data),

  updateOrderStatus: (companyId, id, status, remarks = '') => 
    api.put(`${basePath(companyId)}/orders/${id}/status`, { status }, { 
      headers: { 'X-Status-Remarks': remarks } 
    }),

  getDispatches: (companyId, params) => api.get(`${basePath(companyId)}/dispatch`, { params }),
  getDispatchById: (companyId, id) => api.get(`${basePath(companyId)}/dispatch/${id}`),
  saveDispatch: (companyId, data) => api.post(`${basePath(companyId)}/dispatch`, data),
  deleteDispatch: (companyId, id) => api.delete(`${basePath(companyId)}/dispatch/${id}`),

  // ── RETURNS ──────────────────────────────────────────────────────────

  getReturns: (companyId, params) => 
    api.get(`${basePath(companyId)}/returns`, { params }),

  getReturnById: (companyId, id) => 
    api.get(`${basePath(companyId)}/returns/${id}`),

  saveReturn: (companyId, data) => 
    api.post(`${basePath(companyId)}/returns`, data),

  updateReturnStatus: (companyId, id, status, remarks = '') => 
    api.put(`${basePath(companyId)}/returns/${id}/status`, { status, remarks }),

  getOrderReport: (companyId, params) => 
    api.get(`${basePath(companyId)}/reports/orders`, { params }),

  getDispatchReport: (companyId, params) => 
    api.get(`${basePath(companyId)}/reports/dispatch`, { params }),

  getRevenueReport: (companyId, params) => 
    api.get(`${basePath(companyId)}/reports/revenue`, { params }),

  getOrderDashboard: (companyId) => 
    api.get(`${basePath(companyId)}/reports/dashboard`)
};
