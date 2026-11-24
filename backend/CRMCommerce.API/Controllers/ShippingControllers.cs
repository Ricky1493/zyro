using System;
using System.Collections.Generic;
using System.IO;
using System.Security.Claims;
using System.Text;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.API.Controllers
{
    [Authorize(Roles = AppConstants.AllCompanyRoles)]
    [ApiController]
    [Route("api/companies/{companyId:int}/shipping")]
    public class ShippingControllers : ControllerBase
    {
        private readonly IShiprocketService _shiprocketService;
        private readonly IVamashipService _vamashipService;
        private readonly IShippingOrchestratorService _orchestratorService;

        public ShippingControllers(
            IShiprocketService shiprocketService,
            IVamashipService vamashipService,
            IShippingOrchestratorService orchestratorService)
        {
            _shiprocketService = shiprocketService;
            _vamashipService = vamashipService;
            _orchestratorService = orchestratorService;
        }

        private int GetUserId()
        {
            var idStr = User.FindFirstValue(ClaimTypes.NameIdentifier);
            return int.TryParse(idStr, out var id) ? id : 0;
        }

        // ── 1. Gateway List & Priorities ──────────────────────────────────────────
        [HttpGet("gateways")]
        public async Task<IActionResult> GetAllGateways(int companyId, [FromQuery] string? provider)
        {
            if (!string.IsNullOrEmpty(provider))
            {
                if (provider.Equals("Vamaship", StringComparison.OrdinalIgnoreCase))
                {
                    var (success, msg, gateway) = await _vamashipService.GetGatewaySettingsAsync(companyId);
                    return Ok(ApiResponse<ShippingGatewayDto?>.Ok(gateway, msg));
                }
                else
                {
                    var (success, msg, gateway) = await _shiprocketService.GetGatewaySettingsAsync(companyId);
                    return Ok(ApiResponse<ShippingGatewayDto?>.Ok(gateway, msg));
                }
            }

            var gateways = await _orchestratorService.GetGatewaysWithPrioritiesAsync(companyId);
            return Ok(ApiResponse<List<ShippingGatewayDto>>.Ok(gateways));
        }

        [HttpPost("gateways")]
        public async Task<IActionResult> SaveGatewaySettings(int companyId, [FromBody] SaveShippingGatewayDto dto)
        {
            if (dto.ProviderName.Equals("Vamaship", StringComparison.OrdinalIgnoreCase))
            {
                var (success, msg) = await _vamashipService.SaveGatewaySettingsAsync(companyId, dto);
                if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
                return Ok(ApiResponse<bool>.Ok(true, msg));
            }
            else
            {
                var (success, msg) = await _shiprocketService.SaveGatewaySettingsAsync(companyId, dto);
                if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
                return Ok(ApiResponse<bool>.Ok(true, msg));
            }
        }

        [HttpPost("gateways/priority")]
        public async Task<IActionResult> UpdateGatewayPriorities(int companyId, [FromBody] List<GatewayPriorityUpdateDto> priorities)
        {
            var (success, msg) = await _orchestratorService.UpdatePrioritiesAsync(companyId, priorities);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<bool>.Ok(true, msg));
        }

        // ── 2. Smart Multi-Carrier Dispatch & Failover ───────────────────────────
        [HttpPost("smart-dispatch")]
        public async Task<IActionResult> SmartDispatch(int companyId, [FromBody] SmartDispatchRequestDto req)
        {
            var res = await _orchestratorService.SmartDispatchAsync(companyId, req, GetUserId());
            if (!res.Success) return BadRequest(ApiResponse<string>.Fail(res.Message));
            return Ok(ApiResponse<SmartDispatchResponseDto>.Ok(res, res.Message));
        }

        // ── 3. Shiprocket Specific Endpoints ─────────────────────────────────────
        [HttpPost("shiprocket/test")]
        public async Task<IActionResult> TestShiprocketConnection(int companyId)
        {
            var (success, msg) = await _shiprocketService.TestAuthenticationAsync(companyId);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<bool>.Ok(true, msg));
        }

        [HttpPost("shiprocket/check-serviceability")]
        public async Task<IActionResult> CheckShiprocketServiceability(int companyId, [FromBody] ShiprocketServiceabilityRequestDto req)
        {
            var (success, msg, couriers) = await _shiprocketService.CheckServiceabilityAsync(companyId, req);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<object>.Ok(couriers, msg));
        }

        [HttpPost("shiprocket/create-shipment")]
        public async Task<IActionResult> CreateShiprocketShipment(int companyId, [FromBody] ShiprocketCreateShipmentRequestDto req)
        {
            var res = await _shiprocketService.CreateShipmentAndAwbAsync(companyId, req, GetUserId());
            if (!res.Success) return BadRequest(ApiResponse<string>.Fail(res.Message ?? "Shipment booking failed."));
            return Ok(ApiResponse<ShiprocketCreateShipmentResponseDto>.Ok(res, res.Message ?? "Success"));
        }

        [HttpPost("shiprocket/generate-label")]
        public async Task<IActionResult> GenerateShiprocketLabel(int companyId, [FromQuery] long shipmentId)
        {
            var (success, msg, labelUrl) = await _shiprocketService.GenerateLabelAsync(companyId, shipmentId);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<object>.Ok(new { labelUrl }, msg));
        }

        [HttpPost("shiprocket/generate-manifest")]
        public async Task<IActionResult> GenerateShiprocketManifest(int companyId, [FromQuery] long shipmentId)
        {
            var (success, msg, manifestUrl) = await _shiprocketService.GenerateManifestAsync(companyId, shipmentId);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<object>.Ok(new { manifestUrl }, msg));
        }

        [HttpGet("shiprocket/track/{awbCode}")]
        public async Task<IActionResult> TrackShiprocket(int companyId, string awbCode)
        {
            var tracking = await _shiprocketService.TrackShipmentAsync(companyId, awbCode);
            return Ok(ApiResponse<ShiprocketTrackingResponseDto>.Ok(tracking));
        }

        // ── 4. Vamaship Specific Endpoints ───────────────────────────────────────
        [HttpPost("vamaship/test")]
        public async Task<IActionResult> TestVamashipConnection(int companyId)
        {
            var (success, msg) = await _vamashipService.TestAuthenticationAsync(companyId);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<bool>.Ok(true, msg));
        }

        [HttpPost("vamaship/check-rates")]
        public async Task<IActionResult> CheckVamashipRates(int companyId, [FromBody] VamashipRateQuoteRequestDto req)
        {
            var (success, msg, couriers) = await _vamashipService.CheckRatesAsync(companyId, req);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<List<VamashipCourierRateDto>>.Ok(couriers, msg));
        }

        [HttpPost("vamaship/create-shipment")]
        public async Task<IActionResult> CreateVamashipShipment(int companyId, [FromBody] VamashipCreateShipmentRequestDto req)
        {
            var res = await _vamashipService.CreateShipmentAndAwbAsync(companyId, req, GetUserId());
            if (!res.Success) return BadRequest(ApiResponse<string>.Fail(res.Message ?? "Shipment booking failed."));
            return Ok(ApiResponse<VamashipCreateShipmentResponseDto>.Ok(res, res.Message ?? "Success"));
        }

        [HttpPost("vamaship/generate-label")]
        public async Task<IActionResult> GenerateVamashipLabel(int companyId, [FromQuery] string shipmentId)
        {
            var (success, msg, labelUrl) = await _vamashipService.GenerateLabelAsync(companyId, shipmentId);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<object>.Ok(new { labelUrl }, msg));
        }

        [HttpPost("vamaship/generate-manifest")]
        public async Task<IActionResult> GenerateVamashipManifest(int companyId, [FromQuery] string shipmentId)
        {
            var (success, msg, manifestUrl) = await _vamashipService.GenerateManifestAsync(companyId, shipmentId);
            if (!success) return BadRequest(ApiResponse<string>.Fail(msg));
            return Ok(ApiResponse<object>.Ok(new { manifestUrl }, msg));
        }

        [HttpGet("vamaship/track/{awbCode}")]
        public async Task<IActionResult> TrackVamaship(int companyId, string awbCode)
        {
            var tracking = await _vamashipService.TrackShipmentAsync(companyId, awbCode);
            return Ok(ApiResponse<VamashipTrackingResponseDto>.Ok(tracking));
        }
    }

    [ApiController]
    [Route("api/public/shipping")]
    public class PublicShippingControllers : ControllerBase
    {
        private readonly IShiprocketService _shiprocketService;
        private readonly IVamashipService _vamashipService;

        public PublicShippingControllers(
            IShiprocketService shiprocketService,
            IVamashipService vamashipService)
        {
            _shiprocketService = shiprocketService;
            _vamashipService = vamashipService;
        }

        // ── 5. Public Tracking for Customers ──────────────────────────────────────
        [HttpGet("track/{awbCode}")]
        public async Task<IActionResult> PublicTrackShipment([FromQuery] int companyId, string awbCode, [FromQuery] string? provider = null)
        {
            if (provider?.Equals("Vamaship", StringComparison.OrdinalIgnoreCase) == true || awbCode.StartsWith("VAMA", StringComparison.OrdinalIgnoreCase))
            {
                var vamaTracking = await _vamashipService.TrackShipmentAsync(companyId, awbCode);
                return Ok(new { Success = true, Provider = "Vamaship", Data = vamaTracking });
            }

            var tracking = await _shiprocketService.TrackShipmentAsync(companyId, awbCode);
            return Ok(new { Success = true, Provider = "Shiprocket", Data = tracking });
        }

        // ── 6. Webhooks ───────────────────────────────────────────────────────────
        [AllowAnonymous]
        [HttpPost("shiprocket-webhook")]
        public async Task<IActionResult> ShiprocketWebhook()
        {
            using var reader = new StreamReader(Request.Body, Encoding.UTF8);
            var body = await reader.ReadToEndAsync();
            await _shiprocketService.ProcessWebhookAsync(body);
            return Ok(new { Success = true });
        }

        [AllowAnonymous]
        [HttpPost("vamaship-webhook")]
        public async Task<IActionResult> VamashipWebhook()
        {
            using var reader = new StreamReader(Request.Body, Encoding.UTF8);
            var body = await reader.ReadToEndAsync();
            await _vamashipService.ProcessWebhookAsync(body);
            return Ok(new { Success = true });
        }
    }
}
