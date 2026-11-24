import api from './api';

export const catalogService = {
  // ── Hierarchy Levels ────────────────────────────────────────────────────
  getHierarchyLevels: (companyId) =>
    api.get(`/catalog/${companyId}/hierarchy-levels`),
  saveHierarchyLevel: (companyId, dto) =>
    api.post(`/catalog/${companyId}/hierarchy-levels`, dto),
  deleteHierarchyLevel: (companyId, id) =>
    api.delete(`/catalog/${companyId}/hierarchy-levels/${id}`),

  // ── Hierarchy Nodes ──────────────────────────────────────────────────────
  getHierarchyNodes: (companyId, levelId = 0, parentId = 0) =>
    api.get(`/catalog/${companyId}/hierarchy-nodes`, { params: { levelId, parentId } }),
  getAllHierarchyNodes: (companyId) =>
    api.get(`/catalog/${companyId}/hierarchy-nodes`),
  saveHierarchyNode: (companyId, dto) =>
    api.post(`/catalog/${companyId}/hierarchy-nodes`, dto),
  deleteHierarchyNode: (companyId, id) =>
    api.delete(`/catalog/${companyId}/hierarchy-nodes/${id}`),
  importHierarchyNodes: async (companyId, levelId, formData) => {
    const response = await api.post(`/catalog/${companyId}/hierarchy-nodes/${levelId}/import`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },

  // ── Products ─────────────────────────────────────────────────────────────
  getProducts: (companyId, params) =>
    api.get(`/catalog/${companyId}/products`, { params }),
  getAllProducts: (companyId, params) =>
    api.get(`/catalog/${companyId}/products`, { params }),
  getProductById: (companyId, id) =>
    api.get(`/catalog/${companyId}/products/${id}`),
  saveProduct: (companyId, data, id = null) =>
    id
      ? api.put(`/catalog/${companyId}/products/${id}`, data)
      : api.post(`/catalog/${companyId}/products`, data),
  updateProductStatus: (companyId, id, status) =>
    api.patch(`/catalog/${companyId}/products/${id}/status`, `"${status}"`, {
      headers: { 'Content-Type': 'application/json' }
    }),
  cloneProduct: (companyId, id) =>
    api.post(`/catalog/${companyId}/products/${id}/clone`),
  importProducts: async (companyId, formData, upsert = true) => {
    const response = await api.post(`/catalog/${companyId}/products/import?upsert=${upsert}`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
  getImportTemplate: (companyId) =>
    api.get(`/catalog/${companyId}/products/import-template`, { responseType: 'blob' }),
  uploadMedia: async (companyId, file) => {
    const formData = new FormData();
    formData.append('file', file);
    const response = await api.post(`/catalog/${companyId}/products/upload-media`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
    return response.data;
  },
  exportProducts: (companyId, params) =>
    api.get(`/catalog/${companyId}/products/export`, { params, responseType: 'blob' }),

  // ── Dashboard ────────────────────────────────────────────────────────────
  getDashboard: (companyId) =>
    api.get(`/catalog/${companyId}/dashboard`),
};
