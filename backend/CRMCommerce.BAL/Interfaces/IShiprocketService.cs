using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Interfaces
{
    public interface IShiprocketService
    {
        Task<(bool Success, string Message, ShippingGatewayDto? Gateway)> GetGatewaySettingsAsync(int companyId);
        Task<(bool Success, string Message)> SaveGatewaySettingsAsync(int companyId, SaveShippingGatewayDto dto);
        Task<(bool Success, string Message)> TestAuthenticationAsync(int companyId);
        Task<(bool Success, string Message, List<ShiprocketCourierRateDto> Couriers)> CheckServiceabilityAsync(int companyId, ShiprocketServiceabilityRequestDto req);
        Task<ShiprocketCreateShipmentResponseDto> CreateShipmentAndAwbAsync(int companyId, ShiprocketCreateShipmentRequestDto req, int userId);
        Task<(bool Success, string Message, string? LabelUrl)> GenerateLabelAsync(int companyId, long shipmentId);
        Task<(bool Success, string Message, string? ManifestUrl)> GenerateManifestAsync(int companyId, long shipmentId);
        Task<ShiprocketTrackingResponseDto> TrackShipmentAsync(int companyId, string awbCode);
        Task ProcessWebhookAsync(string webhookPayloadJson);
    }
}
