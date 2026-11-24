using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class Phase8InventoryServices : IPhase8InventoryServices
    {
        private readonly IPhase8InventoryRepositories _repo;

        public Phase8InventoryServices(IPhase8InventoryRepositories repo)
        {
            _repo = repo;
        }

        public async Task<(int Id, string Error)> SaveWarehouseAsync(int companyId, int id, SaveWarehouseDto dto, int userId)
        {
            return await _repo.SaveWarehouseAsync(companyId, id, dto, userId);
        }

        public async Task<(IEnumerable<WarehouseDto> Items, int TotalCount)> GetAllWarehousesAsync(int companyId, string search, string status, int page, int pageSize)
        {
            return await _repo.GetAllWarehousesAsync(companyId, search, status, page, pageSize);
        }

        public async Task<WarehouseDto> GetWarehouseByIdAsync(int companyId, int id)
        {
            return await _repo.GetWarehouseByIdAsync(companyId, id);
        }

        public async Task SaveOpeningStockAsync(int companyId, SaveOpeningStockDto dto, int userId)
        {
            await _repo.SaveOpeningStockAsync(companyId, dto, userId);
        }

        public async Task<(IEnumerable<StockLedgerDto> Items, int TotalCount)> GetOpeningStockHistoryAsync(int companyId, int warehouseId, int page, int pageSize)
        {
            return await _repo.GetOpeningStockHistoryAsync(companyId, warehouseId, page, pageSize);
        }

        public async Task DeleteOpeningStockAsync(int companyId, int ledgerId)
        {
            await _repo.DeleteOpeningStockAsync(companyId, ledgerId);
        }

        public async Task<string> SaveStockAdjustmentAsync(int companyId, SaveStockAdjustmentDto dto, int userId)
        {
            return await _repo.SaveStockAdjustmentAsync(companyId, dto, userId);
        }

        public async Task<(int Id, string TransferNumber)> SaveStockTransferAsync(int companyId, SaveStockTransferDto dto, int userId)
        {
            return await _repo.SaveStockTransferAsync(companyId, dto, userId);
        }

        public async Task<(IEnumerable<StockLedgerDto> Items, int TotalCount)> GetStockLedgerAsync(int companyId, int warehouseId, int productId, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            return await _repo.GetStockLedgerAsync(companyId, warehouseId, productId, fromDate, toDate, page, pageSize);
        }

        public async Task<InventoryDashboardDto> GetInventoryDashboardAsync(int companyId)
        {
            return await _repo.GetInventoryDashboardAsync(companyId);
        }

        public async Task<(IEnumerable<StockTransferDto> Items, int TotalCount)> GetAllStockTransfersAsync(int companyId, int page, int pageSize)
        {
            return await _repo.GetAllStockTransfersAsync(companyId, page, pageSize);
        }

        public async Task DeleteStockTransferAsync(int companyId, int transferId, int userId)
        {
            await _repo.DeleteStockTransferAsync(companyId, transferId, userId);
        }

        public async Task<(IEnumerable<StockAdjustmentDto> Items, int TotalCount)> GetAllStockAdjustmentsAsync(int companyId, int page, int pageSize)
        {
            return await _repo.GetAllStockAdjustmentsAsync(companyId, page, pageSize);
        }

        public async Task<IEnumerable<WarehouseProductStockDto>> GetWarehouseProductsAsync(int companyId, int warehouseId)
        {
            return await _repo.GetWarehouseProductsAsync(companyId, warehouseId);
        }

        public async Task ReserveStockAsync(int companyId, SaveStockReserveDto dto, int userId)
        {
            if (dto.Items == null || dto.Items.Count == 0)
                throw new InvalidOperationException("At least one reservation item is required.");

            await _repo.ReserveStockAsync(companyId, dto, userId);
        }

        public async Task ReleaseStockAsync(int companyId, SaveStockReleaseDto dto, int userId)
        {
            if (dto.Items == null || dto.Items.Count == 0)
                throw new InvalidOperationException("At least one release item is required.");

            await _repo.ReleaseStockAsync(companyId, dto, userId);
        }

        public async Task<(IEnumerable<StockReservationDto> Items, int TotalCount)> GetStockReservationsAsync(int companyId, string status, int page, int pageSize)
        {
            return await _repo.GetStockReservationsAsync(companyId, status, page, pageSize);
        }

        public async Task SaveSerialNumberAsync(int companyId, SaveSerialNumberDto dto)
        {
            await _repo.SaveSerialNumberAsync(companyId, dto);
        }

        public async Task<IEnumerable<SerialNumberDto>> GetSerialNumbersAsync(int companyId, string status)
        {
            return await _repo.GetSerialNumbersAsync(companyId, status);
        }

        public async Task SaveBatchAsync(int companyId, SaveBatchDto dto)
        {
            await _repo.SaveBatchAsync(companyId, dto);
        }

        public async Task<IEnumerable<BatchDto>> GetBatchesAsync(int companyId, int productId)
        {
            return await _repo.GetBatchesAsync(companyId, productId);
        }

        public async Task<IEnumerable<StockSummaryReportDto>> GetStockSummaryReportAsync(int companyId)
        {
            return await _repo.GetStockSummaryReportAsync(companyId);
        }

        public async Task<IEnumerable<StockMovementReportDto>> GetStockMovementReportAsync(int companyId, DateTime? fromDate, DateTime? toDate)
        {
            return await _repo.GetStockMovementReportAsync(companyId, fromDate, toDate);
        }

        public async Task<IEnumerable<StockSummaryReportDto>> GetLowStockReportAsync(int companyId)
        {
            return await _repo.GetLowStockReportAsync(companyId);
        }

        public async Task<IEnumerable<InventoryValuationReportDto>> GetInventoryValuationReportAsync(int companyId)
        {
            return await _repo.GetInventoryValuationReportAsync(companyId);
        }

        public async Task<IEnumerable<WarehouseProductStockDto>> GetWarehouseStockReportAsync(int companyId, int warehouseId)
        {
            return await _repo.GetWarehouseStockReportAsync(companyId, warehouseId);
        }

        public async Task ValidateAndReserveStockAsync(int companyId, SaveOrderDto orderDto, int userId)
        {
            await Task.CompletedTask;
        }

        public async Task ReserveOrderStockAsync(int companyId, int orderId, string orderNumber, IEnumerable<SaveOrderItemDto> items, int? warehouseId, int userId)
        {
            var config = await _repo.GetInventorySettingsAsync(companyId);
            if (config == null || !config.InvManagement || !config.InvStockReservation) return;

            var targetWarehouseId = warehouseId.GetValueOrDefault();
            if (targetWarehouseId <= 0)
            {
                var (warehouses, _) = await _repo.GetAllWarehousesAsync(companyId, string.Empty, "Active", 1, 1);
                targetWarehouseId = warehouses.FirstOrDefault()?.Id ?? 0;
            }

            if (targetWarehouseId <= 0)
                throw new InvalidOperationException("Active warehouse is required to reserve stock.");

            if (orderId <= 0)
                throw new InvalidOperationException("Order ID is required to reserve stock.");

            var reservation = new SaveStockReserveDto
            {
                OrderId = orderId,
                ReferenceNumber = string.IsNullOrWhiteSpace(orderNumber) ? $"ORDER-{orderId}" : orderNumber,
                WarehouseId = targetWarehouseId,
                Items = items.Select(item => new StockReservationLineDto
                {
                    ProductId = item.ProductId,
                    VariantId = item.VariantId,
                    Quantity = item.Quantity
                }).ToList()
            };

            await _repo.ReserveStockAsync(companyId, reservation, userId);
        }

        public async Task DispatchStockAsync(int companyId, SaveDispatchDto dispatchDto, int userId)
        {
            await Task.CompletedTask;
        }
    }
}
