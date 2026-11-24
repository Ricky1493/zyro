USE admin_zyro;

-- Phase 8 Inventory & Stock Management verification queries.
-- Replace @company_id, @warehouse_id, @product_id, @order_id, @dispatch_id, and
-- @return_id with IDs created during testing.

SET @company_id = 1;
SET @warehouse_id = 1;
SET @product_id = 1;
SET @order_id = 1;
SET @dispatch_id = 1;
SET @return_id = 1;

-- 1. Schema objects created by Phase 8.
SELECT table_name
FROM information_schema.tables
WHERE table_schema = DATABASE()
  AND table_name IN (
    'inventory_settings',
    'warehouses',
    'warehouse_stock',
    'stock_ledger',
    'stock_adjustments',
    'stock_transfer_headers',
    'stock_transfer_items',
    'stock_reservations',
    'batch_master',
    'serial_numbers'
  )
ORDER BY table_name;

SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = DATABASE()
  AND routine_type = 'PROCEDURE'
  AND routine_name IN (
    'sp_Warehouse_Save',
    'sp_OpeningStock_Save',
    'sp_Stock_AddLedgerAndUpdate',
    'sp_stock_reserve',
    'sp_stock_release',
    'sp_Commerce_Dispatch_Save',
    'sp_Commerce_Dispatch_Item_Save',
    'sp_Commerce_Return_UpdateStatus',
    'sp_StockTransfer_Create',
    'sp_StockAdjustment_Save',
    'sp_stock_summary_report',
    'sp_stock_movement_report',
    'sp_low_stock_report',
    'sp_inventory_valuation_report',
    'sp_serial_number_report',
    'sp_batch_report'
  )
ORDER BY routine_name;

-- 2. Pre-flight data quality check. This must return zero rows before applying
-- the generated warehouse_stock uniqueness rule.
SELECT company_id, warehouse_id, product_id, COALESCE(variant_id, 0) AS variant_key, COUNT(*) AS duplicate_rows
FROM warehouse_stock
GROUP BY company_id, warehouse_id, product_id, COALESCE(variant_id, 0)
HAVING COUNT(*) > 1;

-- 3. Inventory settings and active warehouses.
SELECT *
FROM inventory_settings
WHERE company_id = @company_id;

SELECT id, warehouse_code, warehouse_name, status
FROM warehouses
WHERE company_id = @company_id
ORDER BY id DESC;

-- 4. Opening stock should create both warehouse_stock and stock_ledger rows.
SELECT ws.*
FROM warehouse_stock ws
WHERE ws.company_id = @company_id
  AND ws.warehouse_id = @warehouse_id
  AND ws.product_id = @product_id;

SELECT id, transaction_date, transaction_type, reference_number, in_qty, out_qty, balance_qty, rate, remarks
FROM stock_ledger
WHERE company_id = @company_id
  AND warehouse_id = @warehouse_id
  AND product_id = @product_id
ORDER BY id DESC
LIMIT 20;

-- 5. Ledger balance should match warehouse_stock current quantity.
SELECT
  ws.company_id,
  ws.warehouse_id,
  ws.product_id,
  ws.variant_id,
  ws.current_qty AS stock_qty,
  COALESCE(lb.ledger_qty, 0) AS ledger_qty,
  ws.reserved_qty,
  ws.defective_qty,
  ws.current_qty - ws.reserved_qty AS available_qty
FROM warehouse_stock ws
LEFT JOIN (
  SELECT company_id, warehouse_id, product_id, COALESCE(variant_id, 0) AS variant_key,
         SUM(in_qty - out_qty) AS ledger_qty
  FROM stock_ledger
  GROUP BY company_id, warehouse_id, product_id, COALESCE(variant_id, 0)
) lb ON lb.company_id = ws.company_id
    AND lb.warehouse_id = ws.warehouse_id
    AND lb.product_id = ws.product_id
    AND lb.variant_key = COALESCE(ws.variant_id, 0)
WHERE ws.company_id = @company_id
  AND ABS(ws.current_qty - COALESCE(lb.ledger_qty, 0)) > 0.0001;

-- 6. Reservation workflow: reserved quantity should be reflected in warehouse_stock.
SELECT status, SUM(reserved_qty) AS reserved_qty, SUM(released_qty) AS released_qty
FROM stock_reservations
WHERE company_id = @company_id
  AND order_id = @order_id
GROUP BY status;

SELECT product_id, variant_id, current_qty, reserved_qty, current_qty - reserved_qty AS available_qty
FROM warehouse_stock
WHERE company_id = @company_id
  AND warehouse_id = @warehouse_id
  AND product_id = @product_id;

-- 7. Dispatch integration: each dispatch item should have a Dispatch ledger row.
SELECT
  dh.id AS dispatch_id,
  dh.dispatch_number,
  dh.warehouse_id,
  di.product_id,
  di.variant_id,
  di.quantity_dispatched,
  sl.id AS ledger_id,
  sl.out_qty,
  sl.balance_qty
FROM dispatch_headers dh
JOIN dispatch_items di ON di.dispatch_id = dh.id
LEFT JOIN stock_ledger sl ON sl.company_id = dh.company_id
  AND sl.reference_number = dh.dispatch_number
  AND sl.transaction_type = 'Dispatch'
  AND sl.product_id = di.product_id
  AND COALESCE(sl.variant_id, 0) = COALESCE(di.variant_id, 0)
WHERE dh.company_id = @company_id
  AND dh.id = @dispatch_id;

-- 8. Return approval integration: approved saleable returns should add stock;
-- defective/damaged returns should increase defective quantity instead.
SELECT
  r.id AS return_id,
  r.return_number,
  r.status,
  r.warehouse_id,
  ri.product_id,
  ri.variant_id,
  ri.quantity_returned,
  ri.condition,
  sl.id AS ledger_id,
  sl.in_qty,
  sl.remarks
FROM returns r
JOIN return_items ri ON ri.return_id = r.id
LEFT JOIN stock_ledger sl ON sl.company_id = r.company_id
  AND sl.reference_number = r.return_number
  AND sl.transaction_type = 'Return'
  AND sl.product_id = ri.product_id
  AND COALESCE(sl.variant_id, 0) = COALESCE(ri.variant_id, 0)
WHERE r.company_id = @company_id
  AND r.id = @return_id;

-- 9. Transfer and adjustment audit trails.
SELECT *
FROM stock_transfer_headers
WHERE company_id = @company_id
ORDER BY id DESC
LIMIT 10;

SELECT *
FROM stock_transfer_items
WHERE transfer_id IN (
  SELECT id FROM stock_transfer_headers WHERE company_id = @company_id
)
ORDER BY id DESC
LIMIT 20;

SELECT *
FROM stock_adjustments
WHERE company_id = @company_id
ORDER BY id DESC
LIMIT 20;

-- 10. Serial and batch reports.
CALL sp_serial_number_report(@company_id, '');
CALL sp_batch_report(@company_id, 0);

-- 11. Inventory reports used by the UI.
CALL sp_stock_summary_report(@company_id);
CALL sp_stock_movement_report(@company_id, NULL, NULL);
CALL sp_low_stock_report(@company_id);
CALL sp_inventory_valuation_report(@company_id);
CALL sp_warehouse_stock_report(@company_id, 0);
