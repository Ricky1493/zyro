import api from './api';

const basePath = (companyId) => `/companies/${companyId}`;

export const inventoryService = {
  getDashboard: (companyId) => api.get(`${basePath(companyId)}/inventory/dashboard`),

  getWarehouses: (companyId, params) => api.get(`${basePath(companyId)}/warehouses`, { params }),
  getWarehouseById: (companyId, id) => api.get(`${basePath(companyId)}/warehouses/${id}`),
  saveWarehouse: (companyId, data, id = 0) =>
    id ? api.put(`${basePath(companyId)}/warehouses/${id}`, data) : api.post(`${basePath(companyId)}/warehouses`, data),
  getWarehouseStock: (companyId, id) => api.get(`${basePath(companyId)}/warehouses/${id}/stock`),

  saveOpeningStock: (companyId, data) => api.post(`${basePath(companyId)}/inventory/opening-stock`, data),
  getOpeningStockHistory: (companyId, params) => api.get(`${basePath(companyId)}/inventory/opening-stock/history`, { params }),

  getLedger: (companyId, params) => api.get(`${basePath(companyId)}/inventory/ledger`, { params }),

  getReservations: (companyId, params) => api.get(`${basePath(companyId)}/inventory/reservations`, { params }),
  reserveStock: (companyId, data) => api.post(`${basePath(companyId)}/inventory/reserve`, data),
  releaseStock: (companyId, data) => api.post(`${basePath(companyId)}/inventory/release`, data),

  getTransfers: (companyId, params) => api.get(`${basePath(companyId)}/inventory/transfers`, { params }),
  saveTransfer: (companyId, data) => api.post(`${basePath(companyId)}/inventory/transfer`, data),

  getAdjustments: (companyId, params) => api.get(`${basePath(companyId)}/inventory/adjustments`, { params }),
  saveAdjustment: (companyId, data) => api.post(`${basePath(companyId)}/inventory/adjustment`, data),

  getSerialNumbers: (companyId, params) => api.get(`${basePath(companyId)}/inventory/serial-numbers`, { params }),
  saveSerialNumber: (companyId, data) => api.post(`${basePath(companyId)}/inventory/serial-numbers`, data),

  getBatches: (companyId, params) => api.get(`${basePath(companyId)}/inventory/batches`, { params }),
  saveBatch: (companyId, data) => api.post(`${basePath(companyId)}/inventory/batches`, data),

  getStockSummaryReport: (companyId) => api.get(`${basePath(companyId)}/reports/stock-summary`),
  getStockLedgerReport: (companyId, params) => api.get(`${basePath(companyId)}/reports/stock-ledger`, { params }),
  getStockMovementReport: (companyId, params) => api.get(`${basePath(companyId)}/reports/stock-movement`, { params }),
  getLowStockReport: (companyId) => api.get(`${basePath(companyId)}/reports/low-stock`),
  getInventoryValuationReport: (companyId) => api.get(`${basePath(companyId)}/reports/inventory-valuation`),
  getWarehouseStockReport: (companyId, params) => api.get(`${basePath(companyId)}/reports/warehouse-stock`, { params }),
  getSerialNumberReport: (companyId, params) => api.get(`${basePath(companyId)}/reports/serial-numbers`, { params }),
  getBatchReport: (companyId, params) => api.get(`${basePath(companyId)}/reports/batches`, { params }),
};
