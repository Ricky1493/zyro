using System;
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs
{
    // ── Vamaship Serviceability & Rate Selection DTOs ───────────────────────────
    public class VamashipRateQuoteRequestDto
    {
        public string? PickupPostcode { get; set; }
        public string DeliveryPostcode { get; set; } = string.Empty;
        public decimal WeightKg { get; set; } = 0.5m;
        public decimal LengthCm { get; set; } = 10.0m;
        public decimal BreadthCm { get; set; } = 10.0m;
        public decimal HeightCm { get; set; } = 10.0m;
        public bool IsCod { get; set; } = false;
        public decimal DeclaredValue { get; set; }
    }

    public class VamashipCourierRateDto
    {
        public string CourierId { get; set; } = string.Empty;
        public string CourierName { get; set; } = string.Empty;
        public decimal Rate { get; set; }
        public string? Etd { get; set; }
        public string? EstimatedDeliveryDays { get; set; }
        public decimal Rating { get; set; } = 4.5m;
        public bool IsSurface { get; set; }
        public bool IsAir { get; set; }
        public string? ServiceType { get; set; } // Express, Surface, Air
        public string ProviderName { get; set; } = "Vamaship";
    }

    // ── Vamaship Shipment Booking & Dispatch DTOs ──────────────────────────────
    public class VamashipCreateShipmentRequestDto
    {
        public int OrderId { get; set; }
        public int? WarehouseId { get; set; }
        public string? PickupLocation { get; set; }
        public decimal LengthCm { get; set; } = 10.0m;
        public decimal BreadthCm { get; set; } = 10.0m;
        public decimal HeightCm { get; set; } = 10.0m;
        public decimal WeightKg { get; set; } = 0.5m;
        public string? CourierId { get; set; }
        public string? CourierName { get; set; }
    }

    public class VamashipCreateShipmentResponseDto
    {
        public bool Success { get; set; }
        public string? Message { get; set; }
        public string? VamashipOrderId { get; set; }
        public string? ShipmentId { get; set; }
        public string? AwbCode { get; set; }
        public string? CourierName { get; set; }
        public int? DispatchId { get; set; }
        public string? DispatchNumber { get; set; }
        public string? LabelUrl { get; set; }
        public string? ManifestUrl { get; set; }
        public decimal? ShippingCost { get; set; }
        public string? Etd { get; set; }
        public bool IsMock { get; set; }
        public string? FailoverFrom { get; set; }
    }

    // ── Vamaship Database Record DTO ───────────────────────────────────────────
    public class VamashipShipmentRecordDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int OrderId { get; set; }
        public int? DispatchId { get; set; }
        public string? VamashipOrderId { get; set; }
        public string? ShipmentId { get; set; }
        public string? AwbCode { get; set; }
        public string? CourierId { get; set; }
        public string? CourierName { get; set; }
        public string? LabelUrl { get; set; }
        public string? ManifestUrl { get; set; }
        public string CurrentStatus { get; set; } = "NEW";
        public string? Etd { get; set; }
        public decimal ShippingCost { get; set; }
        public DateTime? PickupScheduledDate { get; set; }
        public string? TrackingData { get; set; }
        public bool IsMock { get; set; }
        public string? FailoverFrom { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
    }

    // ── Vamaship Tracking DTOs ─────────────────────────────────────────────────
    public class VamashipTrackingResponseDto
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
        public List<VamashipTrackingScanDto> Scans { get; set; } = new();
    }

    public class VamashipTrackingScanDto
    {
        public string Date { get; set; } = string.Empty;
        public string Activity { get; set; } = string.Empty;
        public string Location { get; set; } = string.Empty;
    }

    // ── Smart Multi-Carrier Dispatch & Failover DTOs ────────────────────────────
    public class SmartDispatchRequestDto
    {
        public int OrderId { get; set; }
        public int? WarehouseId { get; set; }
        public decimal LengthCm { get; set; } = 10.0m;
        public decimal BreadthCm { get; set; } = 10.0m;
        public decimal HeightCm { get; set; } = 10.0m;
        public decimal WeightKg { get; set; } = 0.5m;
        public string? PreferredProvider { get; set; } // "Auto", "Vamaship", "Shiprocket"
        public string? PreferredCourierId { get; set; }
    }

    public class SmartDispatchResponseDto
    {
        public bool Success { get; set; }
        public string Message { get; set; } = string.Empty;
        public string ProviderUsed { get; set; } = string.Empty;
        public string? FailedOverFrom { get; set; }
        public string? FailoverReason { get; set; }
        public string? AwbCode { get; set; }
        public string? CourierName { get; set; }
        public string? ShipmentId { get; set; }
        public string? LabelUrl { get; set; }
        public string? ManifestUrl { get; set; }
        public decimal? ShippingCost { get; set; }
        public string? Etd { get; set; }
        public int? DispatchId { get; set; }
        public string? DispatchNumber { get; set; }
    }
}
