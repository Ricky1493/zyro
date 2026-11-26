import api from './api';

const basePath = (companyId) => `/companies/${companyId}`;

export const fieldSalesService = {
  // ── ROUTE MASTER ────────────────────────────────────────────────────────
  getRoutes: (companyId, params) =>
    api.get(`${basePath(companyId)}/routes`, { params }),

  getRouteById: (companyId, id) =>
    api.get(`${basePath(companyId)}/routes/${id}`),

  createRoute: (companyId, data) =>
    api.post(`${basePath(companyId)}/routes`, data),

  updateRoute: (companyId, id, data) =>
    api.put(`${basePath(companyId)}/routes/${id}`, data),

  deleteRoute: (companyId, id) =>
    api.delete(`${basePath(companyId)}/routes/${id}`),

  // ── VISIT CUSTOMERS ─────────────────────────────────────────────────────
  getTeamEmployees: (companyId) =>
    api.get(`${basePath(companyId)}/visit-customers/team-employees`),

  getVisitCustomers: (companyId, params) =>
    api.get(`${basePath(companyId)}/visit-customers`, { params }),

  getVisitCustomerById: (companyId, id) =>
    api.get(`${basePath(companyId)}/visit-customers/${id}`),

  createVisitCustomer: (companyId, data) =>
    api.post(`${basePath(companyId)}/visit-customers`, data),

  updateVisitCustomer: (companyId, id, data) =>
    api.put(`${basePath(companyId)}/visit-customers/${id}`, data),

  deleteVisitCustomer: (companyId, id) =>
    api.delete(`${basePath(companyId)}/visit-customers/${id}`),

  // ── VISITS ─────────────────────────────────────────────────────────────
  getVisits: (companyId, params) => 
    api.get(`${basePath(companyId)}/visits`, { params }),

  getVisitById: (companyId, id) => 
    api.get(`${basePath(companyId)}/visits/${id}`),

  createVisit: (companyId, data) => 
    api.post(`${basePath(companyId)}/visits`, data),

  updateVisit: (companyId, id, data) => 
    api.put(`${basePath(companyId)}/visits/${id}`, data),

  cancelVisit: (companyId, id) => 
    api.post(`${basePath(companyId)}/visits/${id}/cancel`),

  bulkCreateVisits: (companyId, data) =>
    api.post(`${basePath(companyId)}/visits/bulk`, data),

  // ── VISIT ACTIONS ──────────────────────────────────────────────────────
  checkInVisit: (companyId, id, data) => 
    api.post(`${basePath(companyId)}/visits/${id}/checkin`, data),

  checkOutVisit: (companyId, id, data) => 
    api.post(`${basePath(companyId)}/visits/${id}/checkout`, data),

  saveVisitNotes: (companyId, id, data) => 
    api.post(`${basePath(companyId)}/visits/${id}/notes`, data),

  saveVisitOutcome: (companyId, id, data) => 
    api.post(`${basePath(companyId)}/visits/${id}/outcomes`, data),

  saveVisitPhoto: (companyId, visitId, photoType, photoUrl, description) =>
    api.post(`${basePath(companyId)}/visits/${visitId}/photos`, { photoType, photoUrl, description }),

  // ── BEAT PLANS ─────────────────────────────────────────────────────────
  getBeatPlans: (companyId, params) => 
    api.get(`${basePath(companyId)}/beatplans`, { params }),

  getBeatPlanById: (companyId, id) => 
    api.get(`${basePath(companyId)}/beatplans/${id}`),

  createBeatPlan: (companyId, data) => 
    api.post(`${basePath(companyId)}/beatplans`, data),

  updateBeatPlan: (companyId, id, data) => 
    api.put(`${basePath(companyId)}/beatplans/${id}`, data),

  deleteBeatPlan: (companyId, id) =>
    api.delete(`${basePath(companyId)}/beatplans/${id}`),

  // ── REVAMPED DASHBOARD V2 ──────────────────────────────────────────────
  getVisitDashboardV2: (companyId, params) =>
    api.get(`${basePath(companyId)}/visits/dashboard-v2`, { params }),

  // ── FSO SHIFT ATTENDANCE, COLLECTIONS & TELEMETRY ──────────────────────
  getManagerTelemetry: (companyId, params) =>
    api.get(`${basePath(companyId)}/telemetry/manager`, { params }),

  getEodSummary: (companyId, params) =>
    api.get(`${basePath(companyId)}/reports/eod-summary`, { params }),

  getAttendanceHistory: (companyId, params) =>
    api.get(`${basePath(companyId)}/attendance/history`, { params }),

  getFieldPayments: (companyId, params) =>
    api.get(`${basePath(companyId)}/collections`, { params }),

  approveFieldOrder: (companyId, orderId, data) =>
    api.post(`${basePath(companyId)}/field-orders/${orderId}/approve`, data),
};
