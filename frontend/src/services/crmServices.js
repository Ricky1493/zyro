import api from './api';

export const crmService = {
  getDashboardMetrics: (companyId, employeeId = 0) => api.get(`/crm/${companyId}/dashboard`, { params: { employeeId } }),
  
  getAllLeads: (companyId, params) => api.get(`/crm/${companyId}/leads`, { params }),
  getLeadById: (companyId, id) => api.get(`/crm/${companyId}/leads/${id}`),
  saveLead: (companyId, id, data) => id === 0 || !id 
    ? api.post(`/crm/${companyId}/leads`, data) 
    : api.put(`/crm/${companyId}/leads/${id}`, data),
    
  updateLeadStatus: (companyId, id, status) => api.patch(`/crm/${companyId}/leads/${id}/status`, `"${status}"`, { headers: { 'Content-Type': 'application/json' } }),
  assignLead: (companyId, id, employeeId) => api.patch(`/crm/${companyId}/leads/${id}/assign`, employeeId, { headers: { 'Content-Type': 'application/json' } }),
  bulkAssignLeads: (companyId, data) => api.patch(`/crm/${companyId}/leads/bulk-assign`, data),
  
  saveFollowUp: async (companyId, leadId, data) => {
    const response = await api.post(`/crm/${companyId}/leads/${leadId}/followups`, data);
    return response.data;
  },
  scheduleFollowUp: (companyId, data) => api.post(`/crm/${companyId}/leads/${data.leadId}/followups`, data),

  importLeads: async (companyId, formData) => {
    const response = await api.post(`/crm/${companyId}/leads/import`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  importLeadsJson: (companyId, rows) => api.post(`/crm/${companyId}/leads/import-json`, rows),

  deleteLead: (companyId, id) => api.delete(`/crm/${companyId}/leads/${id}`),

  // Notes
  addLeadNote: (companyId, leadId, data) =>
    api.post(`/crm/${companyId}/leads/${leadId}/notes`, data),
  deleteLeadNote: (companyId, leadId, noteId) =>
    api.delete(`/crm/${companyId}/leads/${leadId}/notes/${noteId}`),

  // Documents
  uploadLeadDocument: (companyId, leadId, formData) =>
    api.post(`/crm/${companyId}/leads/${leadId}/documents`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    }),
  deleteLeadDocument: (companyId, leadId, docId) =>
    api.delete(`/crm/${companyId}/leads/${leadId}/documents/${docId}`),

  getLeadReport: (companyId) => api.get(`/crm/${companyId}/reports/leads`),
  getEmployeeReport: (companyId) => api.get(`/crm/${companyId}/reports/employees`),
  getLeadSourceReport: (companyId) => api.get(`/crm/${companyId}/reports/sources`),
  getConversionReport: (companyId) => api.get(`/crm/${companyId}/reports/conversions`),

  // Masters: States & Cities
  getStates: (companyId) => api.get(`/crm/${companyId}/states`),
  saveState: (companyId, data) => data.id ? api.put(`/crm/${companyId}/states/${data.id}`, data) : api.post(`/crm/${companyId}/states`, data),
  deleteState: (companyId, stateId) => api.delete(`/crm/${companyId}/states/${stateId}`),

  getCities: (companyId, stateId) => api.get(`/crm/${companyId}/cities`, { params: { stateId } }),
  saveCity: (companyId, data) => data.id ? api.put(`/crm/${companyId}/cities/${data.id}`, data) : api.post(`/crm/${companyId}/cities`, data),
  deleteCity: (companyId, cityId) => api.delete(`/crm/${companyId}/cities/${cityId}`),

  getEmployeePerformance: (companyId, employeeId) => api.get(`/crm/${companyId}/employees/${employeeId}/performance`),
  getEmployeeFollowups: (companyId, employeeId, params) => api.get(`/crm/${companyId}/employees/${employeeId}/followups`, { params }),

  // Borg Sales CRM 7 Modules
  getFollowUpWorkspace: (companyId, params) => api.get(`/crm/${companyId}/followups`, { params }),
  updateFollowUpOutcome: (companyId, id, data) => {
    const payload = {
      ...data,
      nextFollowUpDate: (data?.scheduleNext && data?.nextFollowUpDate) ? data.nextFollowUpDate : null,
      nextRemarks: data?.scheduleNext ? (data?.nextRemarks || null) : null,
      nextFollowUpType: data?.scheduleNext ? (data?.nextFollowUpType || 'Call') : null
    };
    return api.put(`/crm/${companyId}/followups/${id}/outcome`, payload);
  },
  getLeadAgingSummary: (companyId) => api.get(`/crm/${companyId}/leads/aging`),
  getSalesTargets: (companyId, periodKey) => api.get(`/crm/${companyId}/targets`, { params: { periodKey } }),
  saveSalesTarget: (companyId, data) => api.post(`/crm/${companyId}/targets`, data),
  getPerformanceTrackingSummary: (companyId, periodKey) => api.get(`/crm/${companyId}/performance`, { params: { periodKey } }),
  convertProformaToTaxInvoice: (companyId, id) => api.post(`/crm/${companyId}/invoices/${id}/convert-to-tax`),
  getProformaInvoices: (companyId, params) => api.get(`/billing/${companyId}/sales`, { params: { ...params, invoiceType: 'Proforma Invoice' } }),
  getTaxInvoices: (companyId, params) => api.get(`/billing/${companyId}/sales`, { params: { ...params, invoiceType: 'Tax Invoice' } }),
  createInvoice: (companyId, data) => api.post(`/billing/${companyId}/sales`, data),

  // Deals & Multi-Pipeline Engine
  getPipelines: (companyId) => api.get(`/crm/${companyId}/pipelines`),
  getPipelineById: (companyId, id) => api.get(`/crm/${companyId}/pipelines/${id}`),
  savePipeline: (companyId, data, id = 0) => id === 0 || !id ? api.post(`/crm/${companyId}/pipelines`, data) : api.put(`/crm/${companyId}/pipelines/${id}`, data),
  deletePipeline: (companyId, id) => api.delete(`/crm/${companyId}/pipelines/${id}`),

  getKanbanBoard: (companyId, pipelineId, params) => api.get(`/crm/${companyId}/deals/kanban/${pipelineId}`, { params }),
  getDealsList: (companyId, params) => api.get(`/crm/${companyId}/deals`, { params }),
  getDealById: (companyId, id) => api.get(`/crm/${companyId}/deals/${id}`),
  createDeal: (companyId, data) => api.post(`/crm/${companyId}/deals`, data),
  updateDeal: (companyId, id, data) => api.put(`/crm/${companyId}/deals/${id}`, data),
  moveDealStage: (companyId, id, data) => api.patch(`/crm/${companyId}/deals/${id}/move-stage`, data),
  deleteDeal: (companyId, id) => api.delete(`/crm/${companyId}/deals/${id}`),

  convertLeadToDeal: (companyId, leadId, data) => api.post(`/crm/${companyId}/leads/${leadId}/convert`, data),
  getDealForecast: (companyId, params) => api.get(`/crm/${companyId}/deals/forecast`, { params }),

  getAccountContacts: (companyId, customerId) => api.get(`/crm/${companyId}/customers/${customerId}/contacts`),
  saveAccountContact: (companyId, customerId, data, contactId = 0) => contactId === 0 || !contactId 
    ? api.post(`/crm/${companyId}/customers/${customerId}/contacts`, data)
    : api.put(`/crm/${companyId}/customers/${customerId}/contacts/${contactId}`, data),
  deleteAccountContact: (companyId, customerId, contactId) => api.delete(`/crm/${companyId}/customers/${customerId}/contacts/${contactId}`),

  // CPQ Quotations Engine
  getQuotations: (companyId, params) => api.get(`/crm/${companyId}/quotes`, { params }),
  getQuotationById: (companyId, id) => api.get(`/crm/${companyId}/quotes/${id}`),
  createQuotation: (companyId, data) => api.post(`/crm/${companyId}/quotes`, data),
  reviseQuotation: (companyId, id, data) => api.post(`/crm/${companyId}/quotes/${id}/revise`, data),
  getQuotationRevisions: (companyId, id) => api.get(`/crm/${companyId}/quotes/${id}/revisions`),
  updateQuotationStatus: (companyId, id, data) => api.patch(`/crm/${companyId}/quotes/${id}/status`, data),
  getPublicQuotation: (publicToken) => api.get(`/public/quotes/${publicToken}`),
  acceptPublicQuotation: (publicToken, data) => api.post(`/public/quotes/${publicToken}/accept`, data),
};
