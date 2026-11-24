#nullable disable

using System;
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs
{
    // ========================================================================
    // ORDER ITEMS
    // ========================================================================
    public class OrderItemDto
    {
        public int Id { get; set; }
        public int OrderId { get; set; }
        public int ProductId { get; set; }
        public int? VariantId { get; set; }
        public int Quantity { get; set; }
        public decimal Rate { get; set; }
        public decimal Discount { get; set; }
        public decimal Tax { get; set; }
        public decimal Amount { get; set; }
        public decimal NetAmount { get; set; }
        
        // Joined details
        public string ProductName { get; set; }
        public string Sku { get; set; }
        public string VariantName { get; set; }
        public string ProductImage { get; set; }
        public string PrimaryImageUrl { get => ProductImage; set => ProductImage = value; }
        public string ImageUrl { get => ProductImage; set => ProductImage = value; }
        public string Image { get => ProductImage; set => ProductImage = value; }
    }

    public class SaveOrderItemDto
    {
        public int ProductId { get; set; }
        public int? VariantId { get; set; }
        public int Quantity { get; set; }
        public decimal Rate { get; set; }
        public decimal Discount { get; set; }
        public decimal Tax { get; set; }
        public decimal Amount { get; set; }
        public decimal NetAmount { get; set; }
    }

    // ========================================================================
    // ORDER ADDRESSES
    // ========================================================================
    public class OrderAddressDto
    {
        public int Id { get; set; }
        public int OrderId { get; set; }
        public string AddressType { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AddressLine1 { get; set; }
        public string AddressLine2 { get; set; }
        public string Landmark { get; set; }
        public string City { get; set; }
        public string State { get; set; }
        public string Country { get; set; }
        public string Pincode { get; set; }
    }

    public class SaveOrderAddressDto
    {
        public string AddressType { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AddressLine1 { get; set; }
        public string AddressLine2 { get; set; }
        public string Landmark { get; set; }
        public string City { get; set; }
        public string State { get; set; }
        public string Country { get; set; }
        public string Pincode { get; set; }
    }

    // ========================================================================
    // ORDER STATUS HISTORY
    // ========================================================================
    public class OrderStatusHistoryDto
    {
        public int Id { get; set; }
        public int OrderId { get; set; }
        public string OldStatus { get; set; }
        public string NewStatus { get; set; }
        public int? ChangedBy { get; set; }
        public string ChangedByName { get; set; }
        public DateTime ChangedAt { get; set; }
        public string Remarks { get; set; }
    }

    // ========================================================================
    // ORDERS
    // ========================================================================
    public class OrderDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string OrderNumber { get; set; }
        public DateTime OrderDate { get; set; }
        public string OrderSource { get; set; }
        public string OrderType { get; set; }
        public int? WarehouseId { get; set; }
        public int? CustomerId { get; set; }
        public int? DealerId { get; set; }
        public int? SalesExecutiveId { get; set; }
        public string PaymentMode { get; set; }
        public string OrderStatus { get; set; }
        public string Remarks { get; set; }
        public int TotalQty { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal TaxAmount { get; set; }
        public decimal ShippingCharge { get; set; }
        public decimal NetAmount { get; set; }
        public int? CreatedByEmployee { get; set; }
        public string CreatedOnBehalfOf { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime UpdatedAt { get; set; }
        public int? UpdatedBy { get; set; }

        // Joined Details
        public string CustomerName { get; set; }
        public string CustomerCode { get; set; }
        public string CustomerMobile { get; set; }
        public string CustomerEmail { get; set; }
        
        public string DealerName { get; set; }
        public string DealerCode { get; set; }
        public string DealerMobile { get; set; }
        public string DealerEmail { get; set; }

        public string SalesExecutiveName { get; set; }

        // Child Collections
        public List<OrderItemDto> Items { get; set; } = new List<OrderItemDto>();
        public List<OrderAddressDto> Addresses { get; set; } = new List<OrderAddressDto>();
        public List<OrderStatusHistoryDto> StatusHistory { get; set; } = new List<OrderStatusHistoryDto>();
        public List<DispatchHeaderDto> Dispatches { get; set; } = new List<DispatchHeaderDto>();
    }

    public class SaveOrderDto
    {
        public string OrderNumber { get; set; }
        public DateTime? OrderDate { get; set; }
        public string OrderSource { get; set; }
        public string OrderType { get; set; }
        public int? WarehouseId { get; set; }
        public int? CustomerId { get; set; }
        public int? DealerId { get; set; }
        public int? SalesExecutiveId { get; set; }
        public string PaymentMode { get; set; }
        public string OrderStatus { get; set; }
        public string Remarks { get; set; }
        public int TotalQty { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal TaxAmount { get; set; }
        public decimal ShippingCharge { get; set; }
        public decimal NetAmount { get; set; }
        public int? CreatedByEmployee { get; set; }
        public string CreatedOnBehalfOf { get; set; }

        public List<SaveOrderItemDto> Items { get; set; } = new List<SaveOrderItemDto>();
        public List<SaveOrderAddressDto> Addresses { get; set; } = new List<SaveOrderAddressDto>();
    }

    // ========================================================================
    // DISPATCH ITEMS
    // ========================================================================
    public class DispatchItemDto
    {
        public int Id { get; set; }
        public int DispatchId { get; set; }
        public int ProductId { get; set; }
        public int? VariantId { get; set; }
        public int QuantityDispatched { get; set; }

        // Joined details
        public string ProductName { get; set; }
        public string Sku { get; set; }
        public string VariantName { get; set; }
        public string ProductImage { get; set; }
        public string PrimaryImageUrl { get => ProductImage; set => ProductImage = value; }
        public string ImageUrl { get => ProductImage; set => ProductImage = value; }
        public string Image { get => ProductImage; set => ProductImage = value; }
    }

    public class SaveDispatchItemDto
    {
        public int ProductId { get; set; }
        public int? VariantId { get; set; }
        public int QuantityDispatched { get; set; }
    }

    // ========================================================================
    // DISPATCHES
    // ========================================================================
    public class DispatchHeaderDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string DispatchNumber { get; set; }
        public int OrderId { get; set; }
        public int? WarehouseId { get; set; }
        public string WarehouseName { get; set; }
        public DateTime DispatchDate { get; set; }
        public string CourierName { get; set; }
        public string TrackingNumber { get; set; }
        public string Remarks { get; set; }
        public string Status { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? CreatedBy { get; set; }
        public string CreatedByName { get; set; }
        public DateTime UpdatedAt { get; set; }
        public int? UpdatedBy { get; set; }

        // Joined Details
        public string OrderNumber { get; set; }
        public string OrderType { get; set; }
        public DateTime OrderDate { get; set; }
        public string CustomerName { get; set; }
        public string DealerName { get; set; }

        public List<DispatchItemDto> Items { get; set; } = new List<DispatchItemDto>();
    }

    public class SaveDispatchDto
    {
        public string DispatchNumber { get; set; }
        public int OrderId { get; set; }
        public int? WarehouseId { get; set; }
        public DateTime? DispatchDate { get; set; }
        public string CourierName { get; set; }
        public string TrackingNumber { get; set; }
        public string Remarks { get; set; }
        public string Status { get; set; }

        public List<SaveDispatchItemDto> Items { get; set; } = new List<SaveDispatchItemDto>();
    }

    // ========================================================================
    // RETURNS
    // ========================================================================
    public class ReturnItemDto
    {
        public int Id { get; set; }
        public int ReturnId { get; set; }
        public int ProductId { get; set; }
        public int? VariantId { get; set; }
        public int QuantityReturned { get; set; }
        public string Condition { get; set; }
        public string Remarks { get; set; }

        public string ProductName { get; set; }
        public string Sku { get; set; }
        public string VariantName { get; set; }
    }

    public class SaveReturnItemDto
    {
        public int ProductId { get; set; }
        public int? VariantId { get; set; }
        public int QuantityReturned { get; set; }
        public string Condition { get; set; }
        public string Remarks { get; set; }
    }

    public class ReturnDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string ReturnNumber { get; set; }
        public int OrderId { get; set; }
        public int? WarehouseId { get; set; }
        public string WarehouseName { get; set; }
        public DateTime ReturnDate { get; set; }
        public string Reason { get; set; }
        public int TotalQty { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime UpdatedAt { get; set; }
        public int? UpdatedBy { get; set; }

        public string OrderNumber { get; set; }
        public string OrderType { get; set; }
        public DateTime OrderDate { get; set; }
        public string CustomerName { get; set; }
        public string DealerName { get; set; }

        public List<ReturnItemDto> Items { get; set; } = new List<ReturnItemDto>();
    }

    public class SaveReturnDto
    {
        public string ReturnNumber { get; set; }
        public int OrderId { get; set; }
        public int? WarehouseId { get; set; }
        public string Reason { get; set; }
        public int TotalQty { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }

        public List<SaveReturnItemDto> Items { get; set; } = new List<SaveReturnItemDto>();
    }

    // ========================================================================
    // REPORTS & DASHBOARD
    // ========================================================================
    public class OrderReportItemDto
    {
        public int Id { get; set; }
        public string OrderNumber { get; set; }
        public DateTime OrderDate { get; set; }
        public string OrderSource { get; set; }
        public string OrderType { get; set; }
        public string OrderStatus { get; set; }
        public string PaymentMode { get; set; }
        public int TotalQty { get; set; }
        public decimal TotalAmount { get; set; }
        public decimal NetAmount { get; set; }
        public string CustomerName { get; set; }
        public string CustomerCode { get; set; }
        public string DealerName { get; set; }
        public string DealerCode { get; set; }
    }

    public class DispatchReportItemDto
    {
        public int Id { get; set; }
        public string DispatchNumber { get; set; }
        public DateTime DispatchDate { get; set; }
        public string Status { get; set; }
        public string CourierName { get; set; }
        public string TrackingNumber { get; set; }
        public string OrderNumber { get; set; }
        public string OrderType { get; set; }
        public string CustomerName { get; set; }
        public string DealerName { get; set; }
    }

    public class RevenueReportItemDto
    {
        public string Date { get; set; }
        public decimal Revenue { get; set; }
        public int OrderCount { get; set; }
    }

    public class DashboardKpiSummaryDto
    {
        public decimal TotalRevenue { get; set; }
        public int TotalOrders { get; set; }
        public int PendingApprovals { get; set; }
        public int ApprovedOrders { get; set; }
        public int ProcessingOrders { get; set; }
        public int DispatchedOrders { get; set; }
        public int DeliveredOrders { get; set; }
    }

    public class DashboardOrderStatusCountDto
    {
        public string Status { get; set; }
        public int Count { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class OrderDashboardDto
    {
        public DashboardKpiSummaryDto Summary { get; set; }
        public List<OrderReportItemDto> RecentOrders { get; set; } = new List<OrderReportItemDto>();
        public List<DashboardOrderStatusCountDto> StatusCounts { get; set; } = new List<DashboardOrderStatusCountDto>();
    }
}
