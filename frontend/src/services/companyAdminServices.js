import api from './api';

const BASE = (companyId) => `/ca/${companyId}`;

// ── Auth ──────────────────────────────────────────────────────────────
export const caAuthService = {
  login:        (data)  => api.post('/ca/auth/login', data),
  refreshToken: (token) => api.post('/ca/auth/refresh-token', { refreshToken: token }),
  logout:       (token) => api.post('/ca/auth/logout', { refreshToken: token }),
};

// ── Dashboard ──────────────────────────────────────────────────────────
export const caDashboardService = {
  getStats:  (companyId) => api.get(`${BASE(companyId)}/dashboard/stats`),
  getCharts: (companyId) => api.get(`${BASE(companyId)}/dashboard/charts`),
};

// ── Employees ──────────────────────────────────────────────────────────
export const caEmployeeService = {
  getAll:         (companyId, params) => api.get(`${BASE(companyId)}/employees`, { params }),
  getById:        (companyId, id)     => api.get(`${BASE(companyId)}/employees/${id}`),
  getManagers:    (companyId)         => api.get(`${BASE(companyId)}/employees/managers`),
  save:           (companyId, data)   => api.post(`${BASE(companyId)}/employees`, data),
  setStatus:      (companyId, id, isActive) => api.patch(`${BASE(companyId)}/employees/${id}/status`, { isActive }),
  resetPassword:  (companyId, id, data)     => api.post(`${BASE(companyId)}/employees/${id}/reset-password`, data),
  delete:         (companyId, id)           => api.delete(`${BASE(companyId)}/employees/${id}`),
};

// ── Roles ──────────────────────────────────────────────────────────────
export const caRoleService = {
  getAll:   (companyId)            => api.get(`${BASE(companyId)}/roles`),
  getById:  (companyId, id)        => api.get(`${BASE(companyId)}/roles/${id}`),
  save:     (companyId, data)      => api.post(`${BASE(companyId)}/roles`, data),
  delete:   (companyId, id)        => api.delete(`${BASE(companyId)}/roles/${id}`),
  clone:    (companyId, id, data)  => api.post(`${BASE(companyId)}/roles/${id}/clone`, data),
};

// ── Permissions ────────────────────────────────────────────────────────
export const caPermissionService = {
  get:       (companyId, roleId)       => api.get(`${BASE(companyId)}/roles/${roleId}/permissions`),
  saveAll:   (companyId, roleId, data) => api.post(`${BASE(companyId)}/roles/${roleId}/permissions`, data),
  getMenus:  (companyId, roleId)       => api.get(`${BASE(companyId)}/roles/${roleId}/menus`),
  saveMenus: (companyId, roleId, data) => api.put(`${BASE(companyId)}/roles/${roleId}/menus`, data),
};

// ── Settings ───────────────────────────────────────────────────────────
export const caSettingsService = {
  get:  (companyId)       => api.get(`${BASE(companyId)}/settings`),
  save: (companyId, data) => api.post(`${BASE(companyId)}/settings`, data),
};

// ── Audit Logs ─────────────────────────────────────────────────────────
export const caAuditLogService = {
  getAll: (companyId, params) => api.get(`${BASE(companyId)}/audit-logs`, { params }),
};
