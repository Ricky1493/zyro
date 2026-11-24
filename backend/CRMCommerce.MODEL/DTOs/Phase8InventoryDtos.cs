namespace CRMCommerce.MODEL.DTOs;

public class InventorySettingsDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public bool InvManagement { get; set; }
    public bool InvNegativeStock { get; set; }
    public bool InvMultiWarehouse { get; set; }
    public bool InvStockReservation { get; set; }
    public bool InvBatchTracking { get; set; }
    public bool InvSerialTracking { get; set; }
}

public class WarehouseDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public string WarehouseCode { get; set; } = string.Empty;
    public string WarehouseName { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Mobile { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
}

public class SaveWarehouseDto
{
    public int Id { get; set; }
    public string WarehouseCode { get; set; } = string.Empty;
    public string WarehouseName { get; set; } = string.Empty;
    public string ContactPerson { get; set; } = string.Empty;
    public string Mobile { get; set; } = string.Empty;
    public string Email { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
    public string Status { get; set; } = "Active";
}

public class SaveOpeningStockDto
{
    public int WarehouseId { get; set; }
    public int ProductId { get; set; }
    public int? VariantId { get; set; }
    public decimal Quantity { get; set; }
    public decimal Rate { get; set; }
    public string Remarks { get; set; } = string.Empty;
}

public class StockLedgerDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public DateTime TransactionDate { get; set; }
    public int WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public int? VariantId { get; set; }
    public string TransactionType { get; set; } = string.Empty;
    public string ReferenceNumber { get; set; } = string.Empty;
    public decimal InQty { get; set; }
    public decimal OutQty { get; set; }
    public decimal BalanceQty { get; set; }
    public decimal Rate { get; set; }
    public string Remarks { get; set; } = string.Empty;
}

public class WarehouseProductStockDto
{
    public int WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public int? VariantId { get; set; }
    public decimal CurrentQty { get; set; }
    public decimal ReservedQty { get; set; }
    public decimal AvailableQty { get; set; }
    public decimal DefectiveQty { get; set; }
    public decimal Rate { get; set; }
    public decimal StockValue { get; set; }
}

public class SaveStockAdjustmentDto
{
    public int WarehouseId { get; set; }
    public int ProductId { get; set; }
    public int? VariantId { get; set; }
    public decimal PhysicalQty { get; set; }
    public string Reason { get; set; } = string.Empty;
    public string Remarks { get; set; } = string.Empty;
}

public class StockTransferItemDto
{
    public int ProductId { get; set; }
    public int? VariantId { get; set; }
    public decimal Quantity { get; set; }
}

public class SaveStockTransferDto
{
    public int FromWarehouseId { get; set; }
    public int ToWarehouseId { get; set; }
    public string Remarks { get; set; } = string.Empty;
    public List<StockTransferItemDto> Items { get; set; } = new();
}

public class InventoryDashboardDto
{
    public int TotalProducts { get; set; }
    public int InStockProducts { get; set; }
    public int OutOfStockProducts { get; set; }
    public int LowStockProducts { get; set; }
    public decimal InventoryValue { get; set; }
    public List<CRMCommerce.MODEL.DTOs.CompanyAdmin.ChartDataPointDto> WarehouseStockDistribution { get; set; } = new();
    public List<CRMCommerce.MODEL.DTOs.CompanyAdmin.ChartDataPointDto> TopMovingProducts { get; set; } = new();
    public List<StockSummaryReportDto> LowStockProductsList { get; set; } = new();
}

public class StockTransferDto
{
    public int Id { get; set; }
    public string TransferNumber { get; set; } = string.Empty;
    public DateTime TransferDate { get; set; }
    public string FromWarehouse { get; set; } = string.Empty;
    public string ToWarehouse { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public string Remarks { get; set; } = string.Empty;
}

public class StockAdjustmentDto
{
    public int Id { get; set; }
    public string AdjustmentNumber { get; set; } = string.Empty;
    public DateTime AdjustmentDate { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public string ProductName { get; set; } = string.Empty;
    public string Reason { get; set; } = string.Empty;
    public decimal PhysicalQty { get; set; }
    public decimal SystemQty { get; set; }
    public decimal AdjustedQty { get; set; }
}

public class StockReservationLineDto
{
    public int ProductId { get; set; }
    public int? VariantId { get; set; }
    public decimal Quantity { get; set; }
}

public class SaveStockReserveDto
{
    public int OrderId { get; set; }
    public string ReferenceNumber { get; set; } = string.Empty;
    public int WarehouseId { get; set; }
    public List<StockReservationLineDto> Items { get; set; } = new();
}

public class SaveStockReleaseDto
{
    public int OrderId { get; set; }
    public string ReferenceNumber { get; set; } = string.Empty;
    public int WarehouseId { get; set; }
    public string ReleaseStatus { get; set; } = "Released";
    public List<StockReservationLineDto> Items { get; set; } = new();
}

public class StockReservationDto
{
    public int Id { get; set; }
    public int OrderId { get; set; }
    public string OrderNumber { get; set; } = string.Empty;
    public string ReferenceNumber { get; set; } = string.Empty;
    public int WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public int? VariantId { get; set; }
    public decimal ReservedQty { get; set; }
    public decimal ReleasedQty { get; set; }
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
    // Real-time stock levels from warehouse_stock
    public decimal TotalStock { get; set; }
    public decimal TotalReserved { get; set; }
    public decimal AvailableStock { get; set; }
}

public class SaveSerialNumberDto
{
    public int WarehouseId { get; set; }
    public int ProductId { get; set; }
    public int? VariantId { get; set; }
    public int? BatchId { get; set; }
    public string SerialNumber { get; set; } = string.Empty;
    public string Status { get; set; } = "Available";
}

public class SerialNumberDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public int WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public int? VariantId { get; set; }
    public int? BatchId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public string SerialNumber { get; set; } = string.Empty;
    public string Status { get; set; } = string.Empty;
    public DateTime CreatedAt { get; set; }
}

public class SaveBatchDto
{
    public int WarehouseId { get; set; }
    public int ProductId { get; set; }
    public int? VariantId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public DateTime? MfgDate { get; set; }
    public DateTime? ExpDate { get; set; }
    public decimal Quantity { get; set; }
}

public class BatchDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public int? WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public int? VariantId { get; set; }
    public string BatchNumber { get; set; } = string.Empty;
    public DateTime? MfgDate { get; set; }
    public DateTime? ExpDate { get; set; }
    public decimal InitialQty { get; set; }
    public decimal AvailableQty { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class StockSummaryReportDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public decimal CurrentQty { get; set; }
    public decimal ReservedQty { get; set; }
    public decimal AvailableQty { get; set; }
    public decimal LowStockThreshold { get; set; }
    public decimal StockValue { get; set; }
}

public class StockMovementReportDto
{
    public DateTime MovementDate { get; set; }
    public string TransactionType { get; set; } = string.Empty;
    public decimal InQty { get; set; }
    public decimal OutQty { get; set; }
    public int MovementCount { get; set; }
}

public class InventoryValuationReportDto
{
    public int ProductId { get; set; }
    public string ProductName { get; set; } = string.Empty;
    public string Sku { get; set; } = string.Empty;
    public int WarehouseId { get; set; }
    public string WarehouseName { get; set; } = string.Empty;
    public decimal CurrentQty { get; set; }
    public decimal Rate { get; set; }
    public decimal StockValue { get; set; }
}
