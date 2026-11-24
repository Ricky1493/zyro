using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Interfaces
{
    public interface IPhase8InventoryServices
    {
        Task<(int Id, string Error)> SaveWarehouseAsync(int companyId, int id, SaveWarehouseDto dto, int userId);
        Task<(IEnumerable<WarehouseDto> Items, int TotalCount)> GetAllWarehousesAsync(int companyId, string search, string status, int page, int pageSize);
        Task<WarehouseDto> GetWarehouseByIdAsync(int companyId, int id);
        Task SaveOpeningStockAsync(int companyId, SaveOpeningStockDto dto, int userId);
        Task<(IEnumerable<StockLedgerDto> Items, int TotalCount)> GetOpeningStockHistoryAsync(int companyId, int warehouseId, int page, int pageSize);
        Task DeleteOpeningStockAsync(int companyId, int ledgerId);
        Task<string> SaveStockAdjustmentAsync(int companyId, SaveStockAdjustmentDto dto, int userId);
        Task<(int Id, string TransferNumber)> SaveStockTransferAsync(int companyId, SaveStockTransferDto dto, int userId);
        Task<(IEnumerable<StockLedgerDto> Items, int TotalCount)> GetStockLedgerAsync(int companyId, int warehouseId, int productId, DateTime? fromDate, DateTime? toDate, int page, int pageSize);
        Task<InventoryDashboardDto> GetInventoryDashboardAsync(int companyId);
        Task<(IEnumerable<StockTransferDto> Items, int TotalCount)> GetAllStockTransfersAsync(int companyId, int page, int pageSize);
        Task DeleteStockTransferAsync(int companyId, int transferId, int userId);
        Task<(IEnumerable<StockAdjustmentDto> Items, int TotalCount)> GetAllStockAdjustmentsAsync(int companyId, int page, int pageSize);
        Task<IEnumerable<WarehouseProductStockDto>> GetWarehouseProductsAsync(int companyId, int warehouseId);
        Task ReserveStockAsync(int companyId, SaveStockReserveDto dto, int userId);
        Task ReleaseStockAsync(int companyId, SaveStockReleaseDto dto, int userId);
        Task<(IEnumerable<StockReservationDto> Items, int TotalCount)> GetStockReservationsAsync(int companyId, string status, int page, int pageSize);
        Task SaveSerialNumberAsync(int companyId, SaveSerialNumberDto dto);
        Task<IEnumerable<SerialNumberDto>> GetSerialNumbersAsync(int companyId, string status);
        Task SaveBatchAsync(int companyId, SaveBatchDto dto);
        Task<IEnumerable<BatchDto>> GetBatchesAsync(int companyId, int productId);
        Task<IEnumerable<StockSummaryReportDto>> GetStockSummaryReportAsync(int companyId);
        Task<IEnumerable<StockMovementReportDto>> GetStockMovementReportAsync(int companyId, DateTime? fromDate, DateTime? toDate);
        Task<IEnumerable<StockSummaryReportDto>> GetLowStockReportAsync(int companyId);
        Task<IEnumerable<InventoryValuationReportDto>> GetInventoryValuationReportAsync(int companyId);
        Task<IEnumerable<WarehouseProductStockDto>> GetWarehouseStockReportAsync(int companyId, int warehouseId);
        
        // Stock operations
        Task ValidateAndReserveStockAsync(int companyId, SaveOrderDto orderDto, int userId);
        Task ReserveOrderStockAsync(int companyId, int orderId, string orderNumber, IEnumerable<SaveOrderItemDto> items, int? warehouseId, int userId);
        Task DispatchStockAsync(int companyId, SaveDispatchDto dispatchDto, int userId);
    }
}
