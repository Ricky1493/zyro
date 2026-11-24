using System;
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs
{
    // ── Shipping Gateway Configuration DTOs ─────────────────────────────────────
    public class ShippingGatewayDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string ProviderName { get; set; } = "Shiprocket";
        public string Environment { get; set; } = "sandbox";
        public string ApiEmail { get; set; } = string.Empty;
        public string? ApiPassword { get; set; }
        public string? ApiKey { get; set; }
        public string PickupLocation { get; set; } = "Primary";
        public decimal DefaultLengthCm { get; set; } = 10.0m;
        public decimal DefaultBreadthCm { get; set; } = 10.0m;
        public decimal DefaultHeightCm { get; set; } = 10.0m;
        public decimal DefaultWeightKg { get; set; } = 0.5m;
        public bool AutoCreateOrder { get; set; }
        public bool IsActive { get; set; } = true;
        public int PriorityOrder { get; set; } = 1;
        public bool EnableFailover { get; set; } = true;
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    public class SaveShippingGatewayDto
    {
        public string ProviderName { get; set; } = "Shiprocket";
        public string Environment { get; set; } = "sandbox";
        public string ApiEmail { get; set; } = string.Empty;
        public string ApiPassword { get; set; } = string.Empty;
        public string? ApiKey { get; set; }
        public string PickupLocation { get; set; } = "Primary";
        public decimal DefaultLengthCm { get; set; } = 10.0m;
        public decimal DefaultBreadthCm { get; set; } = 10.0m;
        public decimal DefaultHeightCm { get; set; } = 10.0m;
        public decimal DefaultWeightKg { get; set; } = 0.5m;
        public bool AutoCreateOrder { get; set; }
        public bool IsActive { get; set; } = true;
        public int PriorityOrder { get; set; } = 1;
        public bool EnableFailover { get; set; } = true;
    }

    public class GatewayPriorityUpdateDto
    {
        public string ProviderName { get; set; } = string.Empty;
        public int PriorityOrder { get; set; }
        public bool EnableFailover { get; set; }
    }

    // ── Shiprocket Serviceability & Rate Selection DTOs ───────────────────────────
    public class ShiprocketServiceabilityRequestDto
    {
        public string? PickupPostcode { get; set; }
        public string DeliveryPostcode { get; set; } = string.Empty;
        public decimal WeightKg { get; set; } = 0.5m;
        public bool IsCod { get; set; } = false;
        public decimal DeclaredValue { get; set; }
    }

    public class ShiprocketCourierRateDto
    {
        public int CourierCompanyId { get; set; }
        public string CourierName { get; set; } = string.Empty;
        public decimal Rate { get; set; }
        public string? Etd { get; set; }
        public string? EstimatedDeliveryDays { get; set; }
        public decimal Rating { get; set; }
        public bool IsSurface { get; set; }
        public bool IsAir { get; set; }
        public string? DeliveryPerformance { get; set; }
    }

    // ── Shipment Booking & Dispatch DTOs ──────────────────────────────────────────
    public class ShiprocketCreateShipmentRequestDto
    {
        public int OrderId { get; set; }
        public int? WarehouseId { get; set; }
        public string? PickupLocation { get; set; }
        public decimal LengthCm { get; set; } = 10.0m;
        public decimal BreadthCm { get; set; } = 10.0m;
        public decimal HeightCm { get; set; } = 10.0m;
        public decimal WeightKg { get; set; } = 0.5m;
        public int? CourierCompanyId { get; set; }
        public string? CourierName { get; set; }
    }

    public class ShiprocketCreateShipmentResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public long? ShiprocketOrderId { get; set; }
        public long? ShipmentId { get; set; }
        public string? AwbCode { get; set; }
        public string? CourierName { get; set; }
        public int? DispatchId { get; set; }
        public string? DispatchNumber { get; set; }
        public string? LabelUrl { get; set; }
        public string? ManifestUrl { get; set; }
        public decimal? ShippingCost { get; set; }
        public string? Etd { get; set; }
    }

    // ── Shiprocket Database Record DTO ───────────────────────────────────────────
    public class ShiprocketShipmentRecordDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int OrderId { get; set; }
        public int? DispatchId { get; set; }
        public long? ShiprocketOrderId { get; set; }
        public long? ShipmentId { get; set; }
        public string? AwbCode { get; set; }
        public int? CourierId { get; set; }
        public string? CourierName { get; set; }
        public string? LabelUrl { get; set; }
        public string? ManifestUrl { get; set; }
        public string CurrentStatus { get; set; } = "NEW";
        public string? Etd { get; set; }
        public decimal ShippingCost { get; set; }
        public DateTime? PickupScheduledDate { get; set; }
        public string? TrackingData { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    // ── Tracking DTOs ─────────────────────────────────────────────────────────────
    public class ShiprocketTrackingResponseDto
    {
        public bool Success { get; set; }
        public string? AwbCode { get; set; }
        public string? CourierName { get; set; }
        public string? CurrentStatus { get; set; }
        public string? CurrentStatusText { get; set; }
        public string? Destination { get; set; }
        public string? Origin { get; set; }
        public string? Etd { get; set; }
        public string? PublicTrackingUrl { get; set; }
        public List<ShiprocketTrackingScanDto> Scans { get; set; } = new();
    }

    public class ShiprocketTrackingScanDto
    {
        public string Date { get; set; } = string.Empty;
        public string Activity { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
    }
}
