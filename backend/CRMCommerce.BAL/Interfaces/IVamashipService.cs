using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Interfaces
{
    public interface IVamashipService
    {
        Task<(bool Success, string Message, ShippingGatewayDto? Gateway)> GetGatewaySettingsAsync(int companyId);
        Task<(bool Success, string Message)> SaveGatewaySettingsAsync(int companyId, SaveShippingGatewayDto dto);
        Task<(bool Success, string Message)> TestAuthenticationAsync(int companyId);
        Task<(bool Success, string Message, List<VamashipCourierRateDto> Couriers)> CheckRatesAsync(int companyId, VamashipRateQuoteRequestDto req);
        Task<VamashipCreateShipmentResponseDto> CreateShipmentAndAwbAsync(int companyId, VamashipCreateShipmentRequestDto req, int userId, string? failoverFrom = null);
        Task<(bool Success, string Message, string LabelUrl)> GenerateLabelAsync(int companyId, string shipmentId);
        Task<(bool Success, string Message, string ManifestUrl)> GenerateManifestAsync(int companyId, string shipmentId);
        Task<VamashipTrackingResponseDto> TrackShipmentAsync(int companyId, string awbCode);
        Task<bool> ProcessWebhookAsync(string webhookPayload);
    }
}
