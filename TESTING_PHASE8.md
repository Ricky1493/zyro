# Phase 8: Inventory & Stock Management Testing Guide

## 1. Prerequisites
- Apply `database/27_phase8_inventory_tables.sql`, then `database/28_phase8_inventory_sp.sql`.
- Make sure `inventory_settings.inv_management = 1` for the test company.
- Enable `inv_stock_reservation`, `inv_multi_warehouse`, `inv_batch_tracking`, and `inv_serial_tracking` when testing those flows.
- Use existing Phase 3 products and existing Phase 5 order/dispatch/return screens. Phase 8 is designed to extend those modules, not replace them.
- Before applying Phase 8 to a populated database, run the duplicate `warehouse_stock` check from `database/29_phase8_verification_queries.sql`.

## 2. Backend/API Test Flow

### Step 1: Authenticate
1. `POST /api/ca/auth/login`.
2. Save `data.accessToken` and `data.companyId`.
3. Send `Authorization: Bearer <token>` on all Phase 8 calls.

### Step 2: Warehouse Management
1. Create a warehouse with `POST /api/companies/{companyId}/warehouses`.
2. List warehouses with `GET /api/companies/{companyId}/warehouses`.
3. Update/deactivate a warehouse with `PUT /api/companies/{companyId}/warehouses/{id}`.
4. Expected: create/update responses return success and the warehouse appears in the list.

### Step 3: Opening Stock and Ledger
1. Add opening stock with `POST /api/companies/{companyId}/inventory/opening-stock`.
2. Check `GET /api/companies/{companyId}/inventory/opening-stock/history`.
3. Check `GET /api/companies/{companyId}/inventory/ledger`.
4. Expected: `warehouse_stock.current_qty` increases and a stock ledger `Opening Stock` row is created.

### Step 4: Stock Reservation
1. Create an order with `warehouseId` and items through `POST /api/companies/{companyId}/orders`, or reserve manually with `POST /api/companies/{companyId}/inventory/reserve`.
2. Check `GET /api/companies/{companyId}/inventory/reservations`.
3. Check `GET /api/companies/{companyId}/reports/warehouse-stock`.
4. Expected: reserved quantity increases and available quantity decreases.

### Step 5: Dispatch Deduction
1. Create dispatch with `POST /api/companies/{companyId}/dispatch` and include `warehouseId`.
2. Check stock ledger and warehouse stock.
3. Expected: a `Dispatch` ledger row is added, stock decreases, and matching reservations are released.

### Step 6: Return Restock
1. Create a return with `POST /api/companies/{companyId}/returns`.
2. Approve it with `PUT /api/companies/{companyId}/returns/{id}/status`.
3. Use `condition = Saleable` for saleable stock and `Damaged` or `Defective` for non-saleable stock.
4. Expected: saleable returns increase stock and ledger; non-saleable returns increase defective quantity.

### Step 7: Transfers and Adjustments
1. Create a transfer with `POST /api/companies/{companyId}/inventory/transfer`.
2. Create an adjustment with `POST /api/companies/{companyId}/inventory/adjustment`.
3. Expected: transfer produces outgoing and incoming ledger rows; adjustment aligns system quantity to physical quantity.

### Step 8: Serial and Batch Tracking
1. Save a batch with `POST /api/companies/{companyId}/inventory/batches`.
2. Save a serial number with `POST /api/companies/{companyId}/inventory/serial-numbers`.
3. Validate reports through `GET /reports/batches` and `GET /reports/serial-numbers`.

### Step 9: Reports
Validate these endpoints return current data:
- `GET /api/companies/{companyId}/inventory/dashboard`
- `GET /api/companies/{companyId}/reports/stock-summary`
- `GET /api/companies/{companyId}/reports/stock-ledger`
- `GET /api/companies/{companyId}/reports/stock-movement`
- `GET /api/companies/{companyId}/reports/low-stock`
- `GET /api/companies/{companyId}/reports/inventory-valuation`
- `GET /api/companies/{companyId}/reports/warehouse-stock`
- `GET /api/companies/{companyId}/reports/serial-numbers`
- `GET /api/companies/{companyId}/reports/batches`

## 3. Frontend Manual Test Flow
1. Log in as Company Admin.
2. Go to Inventory -> Warehouses and create/update/deactivate a warehouse.
3. Go to Inventory -> Opening Stock, add stock manually, then import a CSV using columns `warehouseId,productId,variantId,quantity,rate,remarks`.
4. Open Inventory Dashboard and verify KPIs, value, warehouse distribution, and low-stock list.
5. Go to Inventory -> Stock Ledger and confirm the opening-stock row exists.
6. Go to Orders and create an order with the source warehouse selected.
7. Dispatch the order and confirm stock is deducted from the selected warehouse.
8. Create and approve a return and confirm stock or defective quantity updates.
9. Use Inventory -> Stock Reservation, Stock Transfers, Stock Adjustments, Serial Numbers, Batch Tracking, and Reports.

## 4. SQL Verification
Run:

```sql
SOURCE database/29_phase8_verification_queries.sql;
```

Expected:
- All Phase 8 tables and procedures are listed.
- Duplicate `warehouse_stock` query returns zero rows.
- Ledger balance mismatches return zero rows.
- Dispatch and return rows show matching ledger rows.

## 5. Validation Checklist
- [ ] Database scripts applied to target DB.
- [ ] Backend builds successfully in a healthy .NET SDK environment.
- [ ] Warehouse CRUD tested.
- [ ] Opening stock creates ledger and stock rows.
- [ ] Order reservation tested with inventory reservation enabled.
- [ ] Dispatch deducts stock from selected warehouse.
- [ ] Return approval restocks saleable items and tracks defective items.
- [ ] Transfer and adjustment ledger entries verified.
- [ ] Serial and batch save/list/report tested.
- [ ] Dashboard and all reports load from real API data.
- [ ] Frontend production build passes.
