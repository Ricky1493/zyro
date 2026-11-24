#nullable disable

using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/companies/{companyId:int}")]
    [Authorize(Roles = AppConstants.AllCompanyRoles)]
    public class Phase8InventoryControllers : ControllerBase
    {
        private readonly IPhase8InventoryServices _svc;

        public Phase8InventoryControllers(IPhase8InventoryServices svc)
        {
            _svc = svc;
        }

        private int GetUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0");

        // ── WAREHOUSE MANAGEMENT ──────────────────────────────────────────────

        [HttpGet("warehouses")]
        public async Task<IActionResult> GetAllWarehouses(int companyId, [FromQuery] string search = "", [FromQuery] string status = "", [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            var (items, totalCount) = await _svc.GetAllWarehousesAsync(companyId, search, status, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpPost("warehouses")]
        public async Task<IActionResult> SaveWarehouse(int companyId, [FromBody] SaveWarehouseDto dto)
        {
            var (newId, err) = await _svc.SaveWarehouseAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId }, "Warehouse created successfully."));
        }

        [HttpGet("warehouses/{id:int}/stock")]
        public async Task<IActionResult> GetWarehouseStock(int companyId, int id)
        {
            var items = await _svc.GetWarehouseProductsAsync(companyId, id);
            return Ok(ApiResponse<dynamic>.Ok(new { items }));
        }

        [HttpGet("warehouses/{id:int}")]
        public async Task<IActionResult> GetWarehouseById(int companyId, int id)
        {
            var item = await _svc.GetWarehouseByIdAsync(companyId, id);
            if (item == null) return NotFound(ApiResponse<string>.Fail("Warehouse not found."));
            return Ok(ApiResponse<WarehouseDto>.Ok(item));
        }

        [HttpPut("warehouses/{id:int}")]
        public async Task<IActionResult> UpdateWarehouse(int companyId, int id, [FromBody] SaveWarehouseDto dto)
        {
            var (newId, err) = await _svc.SaveWarehouseAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId }, "Warehouse updated successfully."));
        }

        // ── OPENING STOCK ───────────────────────────────────────────────────

        [HttpPost("inventory/opening-stock")]
        public async Task<IActionResult> SaveOpeningStock(int companyId, [FromBody] SaveOpeningStockDto dto)
        {
            await _svc.SaveOpeningStockAsync(companyId, dto, GetUserId());
            return Ok(ApiResponse<string>.Ok("Opening stock saved successfully."));
        }

        [HttpGet("inventory/opening-stock/history")]
        public async Task<IActionResult> GetOpeningStockHistory(int companyId, [FromQuery] int warehouseId = 0, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            var (items, totalCount) = await _svc.GetOpeningStockHistoryAsync(companyId, warehouseId, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpDelete("inventory/opening-stock/{id:int}")]
        public async Task<IActionResult> DeleteOpeningStock(int companyId, int id)
        {
            await _svc.DeleteOpeningStockAsync(companyId, id);
            return Ok(ApiResponse<string>.Ok("Opening stock deleted successfully."));
        }

        // ── STOCK LEDGER ────────────────────────────────────────────────────

        [HttpGet("inventory/ledger")]
        public async Task<IActionResult> GetStockLedger(int companyId, [FromQuery] int warehouseId = 0, [FromQuery] int productId = 0, [FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        {
            var (items, totalCount) = await _svc.GetStockLedgerAsync(companyId, warehouseId, productId, fromDate, toDate, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        // Reservations

        [HttpGet("inventory/reservations")]
        public async Task<IActionResult> GetStockReservations(int companyId, [FromQuery] string status = "", [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            var (items, totalCount) = await _svc.GetStockReservationsAsync(companyId, status, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpPost("inventory/reserve")]
        public async Task<IActionResult> ReserveStock(int companyId, [FromBody] SaveStockReserveDto dto)
        {
            await _svc.ReserveStockAsync(companyId, dto, GetUserId());
            return Ok(ApiResponse<string>.Ok("Stock reserved successfully."));
        }

        [HttpPost("inventory/release")]
        public async Task<IActionResult> ReleaseStock(int companyId, [FromBody] SaveStockReleaseDto dto)
        {
            await _svc.ReleaseStockAsync(companyId, dto, GetUserId());
            return Ok(ApiResponse<string>.Ok("Stock reservation released successfully."));
        }

        // ── STOCK ADJUSTMENT ────────────────────────────────────────────────

        [HttpGet("inventory/adjustments")]
        public async Task<IActionResult> GetStockAdjustments(int companyId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            var (items, totalCount) = await _svc.GetAllStockAdjustmentsAsync(companyId, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpPost("inventory/adjustment")]
        public async Task<IActionResult> SaveStockAdjustment(int companyId, [FromBody] SaveStockAdjustmentDto dto)
        {
            var adjustmentNo = await _svc.SaveStockAdjustmentAsync(companyId, dto, GetUserId());
            return Ok(ApiResponse<dynamic>.Ok(new { adjustmentNumber = adjustmentNo }, "Stock adjustment saved successfully."));
        }

        // ── STOCK TRANSFER ──────────────────────────────────────────────────

        [HttpGet("inventory/transfers")]
        public async Task<IActionResult> GetStockTransfers(int companyId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            var (items, totalCount) = await _svc.GetAllStockTransfersAsync(companyId, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpPost("inventory/transfer")]
        public async Task<IActionResult> SaveStockTransfer(int companyId, [FromBody] SaveStockTransferDto dto)
        {
            var (id, transferNo) = await _svc.SaveStockTransferAsync(companyId, dto, GetUserId());
            return Ok(ApiResponse<dynamic>.Ok(new { transferId = id, transferNumber = transferNo }, "Stock transfer created successfully."));
        }

        [HttpDelete("inventory/transfers/{id}")]
        public async Task<IActionResult> DeleteStockTransfer(int companyId, int id)
        {
            await _svc.DeleteStockTransferAsync(companyId, id, GetUserId());
            return Ok(ApiResponse<dynamic>.Ok(null, "Stock transfer deleted and stock reversed successfully."));
        }

        // Serial and batch tracking

        [HttpGet("inventory/serial-numbers")]
        public async Task<IActionResult> GetSerialNumbers(int companyId, [FromQuery] string status = "")
        {
            var data = await _svc.GetSerialNumbersAsync(companyId, status);
            return Ok(ApiResponse<IEnumerable<SerialNumberDto>>.Ok(data));
        }

        [HttpPost("inventory/serial-numbers")]
        public async Task<IActionResult> SaveSerialNumber(int companyId, [FromBody] SaveSerialNumberDto dto)
        {
            await _svc.SaveSerialNumberAsync(companyId, dto);
            return Ok(ApiResponse<string>.Ok("Serial number saved successfully."));
        }

        [HttpGet("inventory/batches")]
        public async Task<IActionResult> GetBatches(int companyId, [FromQuery] int productId = 0)
        {
            var data = await _svc.GetBatchesAsync(companyId, productId);
            return Ok(ApiResponse<IEnumerable<BatchDto>>.Ok(data));
        }

        [HttpPost("inventory/batches")]
        public async Task<IActionResult> SaveBatch(int companyId, [FromBody] SaveBatchDto dto)
        {
            await _svc.SaveBatchAsync(companyId, dto);
            return Ok(ApiResponse<string>.Ok("Batch saved successfully."));
        }

        // ── DASHBOARD & REPORTS ─────────────────────────────────────────────

        [HttpGet("inventory/dashboard")]
        public async Task<IActionResult> GetInventoryDashboard(int companyId)
        {
            var data = await _svc.GetInventoryDashboardAsync(companyId);
            return Ok(ApiResponse<InventoryDashboardDto>.Ok(data));
        }

        [HttpGet("reports/stock-summary")]
        public async Task<IActionResult> GetStockSummaryReport(int companyId)
        {
            var data = await _svc.GetStockSummaryReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<StockSummaryReportDto>>.Ok(data));
        }

        [HttpGet("reports/stock-ledger")]
        public async Task<IActionResult> GetStockLedgerReport(int companyId, [FromQuery] int warehouseId = 0, [FromQuery] int productId = 0, [FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null, [FromQuery] int page = 1, [FromQuery] int pageSize = 100)
        {
            var (items, totalCount) = await _svc.GetStockLedgerAsync(companyId, warehouseId, productId, fromDate, toDate, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpGet("reports/stock-movement")]
        public async Task<IActionResult> GetStockMovementReport(int companyId, [FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null)
        {
            var data = await _svc.GetStockMovementReportAsync(companyId, fromDate, toDate);
            return Ok(ApiResponse<IEnumerable<StockMovementReportDto>>.Ok(data));
        }

        [HttpGet("reports/low-stock")]
        public async Task<IActionResult> GetLowStockReport(int companyId)
        {
            var data = await _svc.GetLowStockReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<StockSummaryReportDto>>.Ok(data));
        }

        [HttpGet("reports/inventory-valuation")]
        public async Task<IActionResult> GetInventoryValuationReport(int companyId)
        {
            var data = await _svc.GetInventoryValuationReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<InventoryValuationReportDto>>.Ok(data));
        }

        [HttpGet("reports/warehouse-stock")]
        public async Task<IActionResult> GetWarehouseStockReport(int companyId, [FromQuery] int warehouseId = 0)
        {
            var data = await _svc.GetWarehouseStockReportAsync(companyId, warehouseId);
            return Ok(ApiResponse<IEnumerable<WarehouseProductStockDto>>.Ok(data));
        }

        [HttpGet("reports/serial-numbers")]
        public async Task<IActionResult> GetSerialNumberReport(int companyId, [FromQuery] string status = "")
        {
            var data = await _svc.GetSerialNumbersAsync(companyId, status);
            return Ok(ApiResponse<IEnumerable<SerialNumberDto>>.Ok(data));
        }

        [HttpGet("reports/batches")]
        public async Task<IActionResult> GetBatchReport(int companyId, [FromQuery] int productId = 0)
        {
            var data = await _svc.GetBatchesAsync(companyId, productId);
            return Ok(ApiResponse<IEnumerable<BatchDto>>.Ok(data));
        }
    }
}
