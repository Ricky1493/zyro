import api from './api';

const basePath = (companyId) => `/companies/${companyId}/billing`;

export const billingService = {
  // ── Executive Dashboard ───────────────────────────────────────────────────
  getDashboard: (companyId, params) => api.get(`${basePath(companyId)}/dashboard`, { params }),

  // ── Sales Invoices & POS Counter ──────────────────────────────────────────
  getSalesInvoices: (companyId, params) => api.get(`${basePath(companyId)}/sales`, { params }),
  getSalesInvoiceById: (companyId, id) => api.get(`${basePath(companyId)}/sales/${id}`),
  createSalesInvoice: (companyId, data) => api.post(`${basePath(companyId)}/sales`, data),
  updateSalesInvoice: (companyId, id, data) => api.put(`${basePath(companyId)}/sales/${id}`, data),
  sendInvoice: (companyId, id, data) => api.post(`${basePath(companyId)}/sales/${id}/send`, data),
  cancelInvoice: (companyId, id, data) => api.post(`${basePath(companyId)}/sales/${id}/cancel`, data),
  deleteSalesInvoice: (companyId, id) => api.delete(`${basePath(companyId)}/sales/${id}`),
  getInvoiceLogs: (companyId, id) => api.get(`${basePath(companyId)}/sales/${id}/logs`),
  createPosSale: (companyId, data) => api.post(`${basePath(companyId)}/pos/sale`, data),
  getCrmDealInvoices: (companyId, params) => api.get(`${basePath(companyId)}/crm-invoices`, { params }),
  settleInvoicePayment: (companyId, id, data) => api.post(`${basePath(companyId)}/sales/${id}/settle`, data),
  validateInvoice: (companyId, id, data) => api.patch(`${basePath(companyId)}/sales/${id}/validate`, data),
  getPublicInvoice: (publicToken) => api.get(`/public/invoices/${publicToken}`),
  submitPublicInvoicePayment: (publicToken, data) => api.post(`/public/invoices/${publicToken}/pay`, data),

  // ── Purchase Bills ────────────────────────────────────────────────────────
  getPurchaseBills: (companyId, params) => api.get(`${basePath(companyId)}/purchases`, { params }),
  getPurchaseBillById: (companyId, id) => api.get(`${basePath(companyId)}/purchases/${id}`),
  createPurchaseBill: (companyId, data) => api.post(`${basePath(companyId)}/purchases`, data),

  // ── Parties (Customers & Suppliers) ───────────────────────────────────────
  getCustomers: (companyId, params) => api.get(`${basePath(companyId)}/customers`, { params }),
  saveCustomer: (companyId, data) => api.post(`${basePath(companyId)}/customers`, data),
  getSuppliers: (companyId, params) => api.get(`${basePath(companyId)}/suppliers`, { params }),
  saveSupplier: (companyId, data) => api.post(`${basePath(companyId)}/suppliers`, data),
  getPartyLedger: (companyId, params) => api.get(`${basePath(companyId)}/parties/ledger`, { params }),

  // ── Double-Entry Accounting ───────────────────────────────────────────────
  getVouchers: (companyId, params) => api.get(`${basePath(companyId)}/vouchers`, { params }),
  getVoucherById: (companyId, id) => api.get(`${basePath(companyId)}/vouchers/${id}`),
  createJournalVoucher: (companyId, data) => api.post(`${basePath(companyId)}/vouchers`, data),
  getChartOfAccounts: (companyId) => api.get(`${basePath(companyId)}/chart-of-accounts`),
  getTrialBalance: (companyId) => api.get(`${basePath(companyId)}/trial-balance`),

  // ── GST Reports ───────────────────────────────────────────────────────────
  getGstSummary: (companyId, params) => api.get(`${basePath(companyId)}/gst/summary`, { params }),

  // ── Stock Balances & Movements ────────────────────────────────────────────
  getStockSummary: (companyId, params) => api.get(`${basePath(companyId)}/stock`, { params }),
  getStockMovements: (companyId, params) => api.get(`${basePath(companyId)}/stock/movements`, { params }),

  // ── Helpers (Products & Warehouses) ───────────────────────────────────────
  getProducts: (companyId, params) => api.get(`/catalog/${companyId}/products`, { params }),
  getWarehouses: (companyId) => api.get(`/companies/${companyId}/warehouses`)
};

export default billingService;
