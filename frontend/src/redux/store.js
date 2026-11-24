import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import dashboardReducer from './slices/dashboardSlice';
import companyReducer from './slices/companySlice';
import caAuthReducer from './slices/caAuthSlice';
import caDashboardReducer from './slices/caDashboardSlice';
import employeeReducer from './slices/employeeSlice';
import roleReducer from './slices/roleSlice';
import caSettingsReducer from './slices/caSettingsSlice';
import auditLogReducer from './slices/auditLogSlice';
import crmReducer from './slices/crmSlice';
import catalogReducer from './slices/catalogSlice';
import commerceCustomerReducer from './slices/commerceCustomerSlice';
import commerceDealerReducer from './slices/commerceDealerSlice';
import commercePricingReducer from './slices/commercePricingSlice';
import commerceCreditReducer from './slices/commerceCreditSlice';
import commerceReportsReducer from './slices/commerceReportsSlice';
import commerceCustomerAddressReducer from './slices/commerceCustomerAddressSlice';
import commerceDealerAddressReducer from './slices/commerceDealerAddressSlice';
import commerceDashboardReducer from './slices/commerceDashboardSlice';
import commerceOrderReducer from './slices/commerceOrderSlice';
import commerceDispatchReducer from './slices/commerceDispatchSlice';
import commerceOrderReportReducer from './slices/commerceOrderReportSlice';
import commerceOrderDashboardReducer from './slices/commerceOrderDashboardSlice';
import commerceReturnReducer from './slices/commerceReturnSlice';
import visitReducer from './slices/visitSlice';
import beatPlanReducer from './slices/beatPlanSlice';
import visitRouteReducer from './slices/visitRouteSlice';
import visitCustomerReducer from './slices/visitCustomerSlice';
import warehouseReducer from './slices/warehouseSlice';
import inventoryReducer from './slices/inventorySlice';
import stockLedgerReducer from './slices/stockLedgerSlice';
import stockReservationReducer from './slices/stockReservationSlice';
import stockTransferReducer from './slices/stockTransferSlice';
import stockAdjustmentReducer from './slices/stockAdjustmentSlice';
import inventoryReportReducer from './slices/inventoryReportSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    dashboard: dashboardReducer,
    company: companyReducer,
    caAuth: caAuthReducer,
    caDashboard: caDashboardReducer,
    employees: employeeReducer,
    roles: roleReducer,
    caSettings: caSettingsReducer,
    auditLogs: auditLogReducer,
    crm: crmReducer,
    catalog: catalogReducer,
    commerceCustomer: commerceCustomerReducer,
    commerceDealer: commerceDealerReducer,
    commercePricing: commercePricingReducer,
    commerceCredit: commerceCreditReducer,
    commerceReports: commerceReportsReducer,
    commerceCustomerAddress: commerceCustomerAddressReducer,
    commerceDealerAddress: commerceDealerAddressReducer,
    commerceDashboard: commerceDashboardReducer,
    commerceOrder: commerceOrderReducer,
    commerceDispatch: commerceDispatchReducer,
    commerceOrderReport: commerceOrderReportReducer,
    commerceOrderDashboard: commerceOrderDashboardReducer,
    commerceReturns: commerceReturnReducer,
    visits: visitReducer,
    beatPlans: beatPlanReducer,
    visitRoutes: visitRouteReducer,
    visitCustomers: visitCustomerReducer,
    warehouses: warehouseReducer,
    inventory: inventoryReducer,
    stockLedger: stockLedgerReducer,
    stockReservations: stockReservationReducer,
    stockTransfers: stockTransferReducer,
    stockAdjustments: stockAdjustmentReducer,
    inventoryReports: inventoryReportReducer,
  },
  devTools: import.meta.env.MODE !== 'production',
});

export default store;
