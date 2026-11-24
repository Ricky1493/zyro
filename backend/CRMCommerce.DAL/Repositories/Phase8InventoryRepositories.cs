#nullable disable

using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;
using Dapper;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class Phase8InventoryRepositories : IPhase8InventoryRepositories
    {
        private readonly string _connStr;

        public Phase8InventoryRepositories(string connectionString)
        {
            _connStr = connectionString;
        }

        public async Task<(int Id, string Error)> SaveWarehouseAsync(int companyId, int id, SaveWarehouseDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_code", dto.WarehouseCode);
            p.Add("p_warehouse_name", dto.WarehouseName);
            p.Add("p_contact_person", dto.ContactPerson);
            p.Add("p_mobile", dto.Mobile);
            p.Add("p_email", dto.Email);
            p.Add("p_address", dto.Address);
            p.Add("p_status", dto.Status);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Warehouse_Save", p, commandType: CommandType.StoredProcedure);
                var newId = p.Get<int?>("p_new_id") ?? 0;
                return (newId, null);
            }
            catch (MySqlException ex) when (ex.Number == 1062)
            {
                return (0, "Warehouse code or name already exists.");
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<(IEnumerable<WarehouseDto> Items, int TotalCount)> GetAllWarehousesAsync(int companyId, string search, string status, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_status", status);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Warehouse_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = multi.Read<int>().SingleOrDefault();
            var items = multi.Read<WarehouseDto>().ToList();
            return (items, totalCount);
        }

        public async Task<WarehouseDto> GetWarehouseByIdAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryFirstOrDefaultAsync<WarehouseDto>(
                "sp_Warehouse_GetById",
                new { p_company_id = companyId, p_id = id },
                commandType: CommandType.StoredProcedure);
        }

        public async Task<InventorySettingsDto> GetInventorySettingsAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var sql = "SELECT * FROM inventory_settings WHERE company_id = @CompanyId LIMIT 1";
            var settings = await connection.QueryFirstOrDefaultAsync<InventorySettingsDto>(sql, new { CompanyId = companyId });
            
            // If doesn't exist, read from commerce_config as fallback, or return defaults.
            if (settings == null)
            {
                var configSql = "SELECT inv_management, inv_negative_stock, inv_multi_warehouse, inv_stock_reservation, inv_batch_tracking, inv_serial_tracking FROM commerce_config WHERE company_id = @CompanyId LIMIT 1";
                var config = await connection.QueryFirstOrDefaultAsync<dynamic>(configSql, new { CompanyId = companyId });
                if (config != null)
                {
                    return new InventorySettingsDto
                    {
                        CompanyId = companyId,
                        InvManagement = Convert.ToBoolean(config.inv_management),
                        InvNegativeStock = Convert.ToBoolean(config.inv_negative_stock),
                        InvMultiWarehouse = Convert.ToBoolean(config.inv_multi_warehouse),
                        InvStockReservation = Convert.ToBoolean(config.inv_stock_reservation),
                        InvBatchTracking = Convert.ToBoolean(config.inv_batch_tracking),
                        InvSerialTracking = Convert.ToBoolean(config.inv_serial_tracking)
                    };
                }
                return new InventorySettingsDto { CompanyId = companyId, InvManagement = true };
            }
            return settings;
        }

        public async Task SaveOpeningStockAsync(int companyId, SaveOpeningStockDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", dto.WarehouseId);
            p.Add("p_product_id", dto.ProductId);
            p.Add("p_variant_id", dto.VariantId);
            p.Add("p_qty", dto.Quantity);
            p.Add("p_rate", dto.Rate);
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_user_id", userId);

            await connection.ExecuteAsync("sp_OpeningStock_Save", p, commandType: CommandType.StoredProcedure);
        }

        public async Task<(IEnumerable<StockLedgerDto> Items, int TotalCount)> GetOpeningStockHistoryAsync(int companyId, int warehouseId, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            using var multi = await connection.QueryMultipleAsync(
                "sp_OpeningStock_History",
                new
                {
                    p_company_id = companyId,
                    p_warehouse_id = warehouseId,
                    p_page = page,
                    p_page_size = pageSize
                },
                commandType: CommandType.StoredProcedure);

            var totalCount = multi.Read<int>().SingleOrDefault();
            var items = multi.Read<StockLedgerDto>().ToList();
            return (items, totalCount);
        }

        public async Task DeleteOpeningStockAsync(int companyId, int ledgerId)
        {
            using var connection = new MySqlConnection(_connStr);
            var sql = "SELECT * FROM stock_ledger WHERE id = @Id AND company_id = @CompanyId AND transaction_type = 'Opening Stock'";
            var ledger = await connection.QueryFirstOrDefaultAsync<dynamic>(sql, new { Id = ledgerId, CompanyId = companyId });
            if (ledger != null)
            {
                var updateStock = "UPDATE warehouse_stock SET available_qty = available_qty - @Qty WHERE company_id = @CompanyId AND warehouse_id = @WarehouseId AND product_id = @ProductId AND (variant_id = @VariantId OR (variant_id IS NULL AND @VariantId IS NULL))";
                await connection.ExecuteAsync(updateStock, new { Qty = ledger.in_qty, CompanyId = companyId, WarehouseId = ledger.warehouse_id, ProductId = ledger.product_id, VariantId = ledger.variant_id });
                await connection.ExecuteAsync("DELETE FROM stock_ledger WHERE id = @Id", new { Id = ledgerId });
            }
        }

        public async Task<string> SaveStockAdjustmentAsync(int companyId, SaveStockAdjustmentDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", dto.WarehouseId);
            p.Add("p_product_id", dto.ProductId);
            p.Add("p_variant_id", dto.VariantId);
            p.Add("p_physical_qty", dto.PhysicalQty);
            p.Add("p_reason", dto.Reason);
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_user_id", userId);
            p.Add("p_adjustment_number", dbType: DbType.String, size: 50, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_StockAdjustment_Save", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_adjustment_number");
        }

        public async Task<(int Id, string TransferNumber)> SaveStockTransferAsync(int companyId, SaveStockTransferDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            await connection.OpenAsync();
            using var transaction = await connection.BeginTransactionAsync();

            try
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_from_warehouse_id", dto.FromWarehouseId);
                p.Add("p_to_warehouse_id", dto.ToWarehouseId);
                p.Add("p_remarks", dto.Remarks);
                p.Add("p_user_id", userId);
                p.Add("p_transfer_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_transfer_number", dbType: DbType.String, size: 50, direction: ParameterDirection.Output);

                await connection.ExecuteAsync("sp_StockTransfer_Create", p, transaction, commandType: CommandType.StoredProcedure);
                var id = p.Get<int>("p_transfer_id");
                var num = p.Get<string>("p_transfer_number");

                foreach (var item in dto.Items)
                {
                    var p2 = new DynamicParameters();
                    p2.Add("p_company_id", companyId);
                    p2.Add("p_transfer_id", id);
                    p2.Add("p_product_id", item.ProductId);
                    p2.Add("p_variant_id", item.VariantId);
                    p2.Add("p_quantity", item.Quantity);
                    p2.Add("p_user_id", userId);
                    await connection.ExecuteAsync("sp_StockTransferItem_Save", p2, transaction, commandType: CommandType.StoredProcedure);
                }

                await transaction.CommitAsync();
                return (id, num);
            }
            catch
            {
                await transaction.RollbackAsync();
                throw;
            }
        }

        public async Task<(IEnumerable<StockLedgerDto> Items, int TotalCount)> GetStockLedgerAsync(int companyId, int warehouseId, int productId, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", warehouseId);
            p.Add("p_product_id", productId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_StockLedger_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = multi.Read<int>().SingleOrDefault();
            var items = multi.Read<StockLedgerDto>().ToList();
            return (items, totalCount);
        }

        public async Task<(IEnumerable<StockTransferDto> Items, int TotalCount)> GetAllStockTransfersAsync(int companyId, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var offset = (page - 1) * pageSize;
            
            var sql = @"
                SELECT SQL_CALC_FOUND_ROWS 
                    t.id AS Id,
                    t.transfer_number AS TransferNumber,
                    t.transfer_date AS TransferDate,
                    w1.warehouse_name AS FromWarehouse,
                    w2.warehouse_name AS ToWarehouse,
                    t.status AS Status,
                    t.remarks AS Remarks
                FROM stock_transfer_headers t
                LEFT JOIN warehouses w1 ON t.from_warehouse_id = w1.id
                LEFT JOIN warehouses w2 ON t.to_warehouse_id = w2.id
                WHERE t.company_id = @CompanyId
                ORDER BY t.created_at DESC
                LIMIT @PageSize OFFSET @Offset;
                SELECT FOUND_ROWS();
            ";
            
            using var multi = await connection.QueryMultipleAsync(sql, new { CompanyId = companyId, PageSize = pageSize, Offset = offset });
            var items = multi.Read<StockTransferDto>().ToList();
            var totalCount = multi.Read<int>().SingleOrDefault();
            return (items, totalCount);
        }

        public async Task DeleteStockTransferAsync(int companyId, int transferId, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            await connection.ExecuteAsync("sp_StockTransfer_Delete", new
            {
                p_company_id = companyId,
                p_transfer_id = transferId,
                p_user_id = userId
            }, commandType: CommandType.StoredProcedure);
        }
        public async Task<(IEnumerable<StockAdjustmentDto> Items, int TotalCount)> GetAllStockAdjustmentsAsync(int companyId, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var offset = (page - 1) * pageSize;
            
            var sql = @"
                SELECT SQL_CALC_FOUND_ROWS 
                    a.id AS Id,
                    a.adjustment_number AS AdjustmentNumber,
                    a.created_at AS AdjustmentDate,
                    w.warehouse_name AS WarehouseName,
                    p.product_name AS ProductName,
                    a.reason AS Reason,
                    a.physical_qty AS PhysicalQty,
                    a.system_qty AS SystemQty,
                    a.adjustment_qty AS AdjustedQty
                FROM stock_adjustments a
                LEFT JOIN warehouses w ON a.warehouse_id = w.id
                LEFT JOIN products p ON a.product_id = p.id
                WHERE a.company_id = @CompanyId
                ORDER BY a.created_at DESC
                LIMIT @PageSize OFFSET @Offset;
                SELECT FOUND_ROWS();
            ";
            
            using var multi = await connection.QueryMultipleAsync(sql, new { CompanyId = companyId, PageSize = pageSize, Offset = offset });
            var items = multi.Read<StockAdjustmentDto>().ToList();
            var totalCount = multi.Read<int>().SingleOrDefault();
            return (items, totalCount);
        }

        public async Task<IEnumerable<WarehouseProductStockDto>> GetWarehouseProductsAsync(int companyId, int warehouseId)
        {
            using var connection = new MySqlConnection(_connStr);
            var sql = @"
                SELECT 
                    ws.warehouse_id AS WarehouseId,
                    w.warehouse_name AS WarehouseName,
                    ws.product_id AS ProductId,
                    p.product_name AS ProductName,
                    p.sku AS Sku,
                    NULLIF(ws.variant_id, 0) AS VariantId,
                    ws.available_qty AS CurrentQty,
                    ws.reserved_qty AS ReservedQty,
                    (ws.available_qty - ws.reserved_qty) AS AvailableQty,
                    ws.defective_qty AS DefectiveQty,
                    ws.last_opening_rate AS Rate,
                    (ws.available_qty * ws.last_opening_rate) AS StockValue
                FROM warehouse_stock ws
                INNER JOIN warehouses w ON ws.warehouse_id = w.id
                INNER JOIN products p ON ws.product_id = p.id
                WHERE ws.company_id = @CompanyId AND ws.warehouse_id = @WarehouseId AND (ws.available_qty - ws.reserved_qty) > 0
                ORDER BY p.product_name ASC;
            ";
            return await connection.QueryAsync<WarehouseProductStockDto>(sql, new { CompanyId = companyId, WarehouseId = warehouseId });
        }

        public async Task<InventoryDashboardDto> GetInventoryDashboardAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);

            using var multi = await connection.QueryMultipleAsync("sp_Inventory_GetDashboardStats", p, commandType: CommandType.StoredProcedure);
            var dashboard = multi.Read<InventoryDashboardDto>().SingleOrDefault() ?? new InventoryDashboardDto();
            dashboard.WarehouseStockDistribution = multi.Read<CRMCommerce.MODEL.DTOs.CompanyAdmin.ChartDataPointDto>().ToList();
            dashboard.LowStockProductsList = (await GetLowStockReportAsync(companyId)).Take(5).ToList();
            return dashboard;
        }

        public async Task ReserveStockAsync(int companyId, SaveStockReserveDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            foreach (var item in dto.Items)
            {
                await connection.ExecuteAsync("sp_stock_reserve", new
                {
                    p_company_id = companyId,
                    p_order_id = dto.OrderId,
                    p_reference_number = dto.ReferenceNumber,
                    p_warehouse_id = dto.WarehouseId,
                    p_product_id = item.ProductId,
                    p_variant_id = item.VariantId,
                    p_qty = item.Quantity,
                    p_user_id = userId
                }, commandType: CommandType.StoredProcedure);
            }
        }

        public async Task ReleaseStockAsync(int companyId, SaveStockReleaseDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            foreach (var item in dto.Items)
            {
                await connection.ExecuteAsync("sp_stock_release", new
                {
                    p_company_id = companyId,
                    p_order_id = dto.OrderId,
                    p_reference_number = dto.ReferenceNumber,
                    p_warehouse_id = dto.WarehouseId,
                    p_product_id = item.ProductId,
                    p_variant_id = item.VariantId,
                    p_qty = item.Quantity,
                    p_release_status = dto.ReleaseStatus,
                    p_user_id = userId
                }, commandType: CommandType.StoredProcedure);
            }
        }

        public async Task<(IEnumerable<StockReservationDto> Items, int TotalCount)> GetStockReservationsAsync(int companyId, string status, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            using var multi = await connection.QueryMultipleAsync("sp_stock_reservation_list", new
            {
                p_company_id = companyId,
                p_status = status,
                p_page = page,
                p_page_size = pageSize
            }, commandType: CommandType.StoredProcedure);
            var totalCount = multi.Read<int>().SingleOrDefault();
            var items = multi.Read<StockReservationDto>().ToList();
            return (items, totalCount);
        }

        public async Task SaveSerialNumberAsync(int companyId, SaveSerialNumberDto dto)
        {
            using var connection = new MySqlConnection(_connStr);
            await connection.ExecuteAsync("sp_serial_number_save", new
            {
                p_company_id = companyId,
                p_warehouse_id = dto.WarehouseId,
                p_product_id = dto.ProductId,
                p_variant_id = dto.VariantId,
                p_batch_id = dto.BatchId,
                p_serial_number = dto.SerialNumber,
                p_status = dto.Status
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<SerialNumberDto>> GetSerialNumbersAsync(int companyId, string status)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryAsync<SerialNumberDto>("sp_serial_number_report", new
            {
                p_company_id = companyId,
                p_status = status
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task SaveBatchAsync(int companyId, SaveBatchDto dto)
        {
            using var connection = new MySqlConnection(_connStr);
            await connection.ExecuteAsync("sp_batch_save", new
            {
                p_company_id = companyId,
                p_warehouse_id = dto.WarehouseId,
                p_product_id = dto.ProductId,
                p_variant_id = dto.VariantId,
                p_batch_number = dto.BatchNumber,
                p_mfg_date = dto.MfgDate,
                p_exp_date = dto.ExpDate,
                p_quantity = dto.Quantity
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<BatchDto>> GetBatchesAsync(int companyId, int productId)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryAsync<BatchDto>("sp_batch_report", new
            {
                p_company_id = companyId,
                p_product_id = productId
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<StockSummaryReportDto>> GetStockSummaryReportAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryAsync<StockSummaryReportDto>("sp_stock_summary_report", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<StockMovementReportDto>> GetStockMovementReportAsync(int companyId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryAsync<StockMovementReportDto>("sp_stock_movement_report", new
            {
                p_company_id = companyId,
                p_from_date = fromDate,
                p_to_date = toDate
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<StockSummaryReportDto>> GetLowStockReportAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryAsync<StockSummaryReportDto>("sp_low_stock_report", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<InventoryValuationReportDto>> GetInventoryValuationReportAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryAsync<InventoryValuationReportDto>("sp_inventory_valuation_report", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<WarehouseProductStockDto>> GetWarehouseStockReportAsync(int companyId, int warehouseId)
        {
            using var connection = new MySqlConnection(_connStr);
            return await connection.QueryAsync<WarehouseProductStockDto>("sp_warehouse_stock_report", new
            {
                p_company_id = companyId,
                p_warehouse_id = warehouseId
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task UpdateStockLedgerAsync(int companyId, int warehouseId, int productId, int? variantId, string transactionType, string referenceNumber, decimal inQty, decimal outQty, decimal rate, string remarks, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", warehouseId);
            p.Add("p_product_id", productId);
            p.Add("p_variant_id", variantId);
            p.Add("p_transaction_type", transactionType);
            p.Add("p_reference_number", referenceNumber);
            p.Add("p_in_qty", inQty);
            p.Add("p_out_qty", outQty);
            p.Add("p_rate", rate);
            p.Add("p_remarks", remarks);
            p.Add("p_user_id", userId);

            await connection.ExecuteAsync("sp_Stock_AddLedgerAndUpdate", p, commandType: CommandType.StoredProcedure);
        }
    }
}
