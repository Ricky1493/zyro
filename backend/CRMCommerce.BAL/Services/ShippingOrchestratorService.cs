using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class ShippingOrchestratorService : IShippingOrchestratorService
    {
        private readonly IShippingRepositories _shippingRepo;
        private readonly IShiprocketService _shiprocketService;
        private readonly IVamashipService _vamashipService;

        public ShippingOrchestratorService(
            IShippingRepositories shippingRepo,
            IShiprocketService shiprocketService,
            IVamashipService vamashipService)
        {
            _shippingRepo = shippingRepo;
            _shiprocketService = shiprocketService;
            _vamashipService = vamashipService;
        }

        public async Task<List<ShippingGatewayDto>> GetGatewaysWithPrioritiesAsync(int companyId)
        {
            var gateways = await _shippingRepo.GetAllShippingGatewaysAsync(companyId);

            // Ensure both Shiprocket and Vamaship have representation
            bool hasShiprocket = gateways.Any(g => g.ProviderName.Equals("Shiprocket", StringComparison.OrdinalIgnoreCase));
            bool hasVamaship = gateways.Any(g => g.ProviderName.Equals("Vamaship", StringComparison.OrdinalIgnoreCase));

            if (!hasShiprocket)
            {
                gateways.Add(new ShippingGatewayDto
                {
                    CompanyId = companyId,
                    ProviderName = "Shiprocket",
                    Environment = "sandbox",
                    PickupLocation = "Primary",
                    IsActive = false,
                    PriorityOrder = 2,
                    EnableFailover = true
                });
            }

            if (!hasVamaship)
            {
                gateways.Add(new ShippingGatewayDto
                {
                    CompanyId = companyId,
                    ProviderName = "Vamaship",
                    Environment = "sandbox",
                    PickupLocation = "Primary",
                    IsActive = true,
                    PriorityOrder = 1,
                    EnableFailover = true
                });
            }

            return gateways.OrderBy(g => g.PriorityOrder).ToList();
        }

        public async Task<(bool Success, string Message)> UpdatePrioritiesAsync(int companyId, List<GatewayPriorityUpdateDto> priorities)
        {
            if (priorities == null || priorities.Count == 0)
                return (false, "No priorities provided.");

            await _shippingRepo.UpdateGatewayPrioritiesAsync(companyId, priorities);
            return (true, "Gateway priorities and failover settings updated.");
        }

        public async Task<SmartDispatchResponseDto> SmartDispatchAsync(int companyId, SmartDispatchRequestDto req, int userId)
        {
            var gateways = await _shippingRepo.GetAllShippingGatewaysAsync(companyId);
            var activeGateways = gateways.Where(g => g.IsActive).OrderBy(g => g.PriorityOrder).ToList();

            // Explicit provider requested
            if (!string.IsNullOrWhiteSpace(req.PreferredProvider) && !req.PreferredProvider.Equals("Auto", StringComparison.OrdinalIgnoreCase))
            {
                if (req.PreferredProvider.Equals("Vamaship", StringComparison.OrdinalIgnoreCase))
                {
                    return await DispatchViaVamashipAsync(companyId, req, userId);
                }
                else if (req.PreferredProvider.Equals("Shiprocket", StringComparison.OrdinalIgnoreCase))
                {
                    return await DispatchViaShiprocketAsync(companyId, req, userId);
                }
            }

            // Automatic multi-carrier dispatch with intelligent failover
            if (activeGateways.Count == 0)
            {
                // Fallback: try Vamaship simulation
                return await DispatchViaVamashipAsync(companyId, req, userId);
            }

            string? lastFailedProvider = null;
            string? lastFailureReason = null;

            for (int i = 0; i < activeGateways.Count; i++)
            {
                var currentGateway = activeGateways[i];

                if (currentGateway.ProviderName.Equals("Vamaship", StringComparison.OrdinalIgnoreCase))
                {
                    var vamaRes = await DispatchViaVamashipAsync(companyId, req, userId, lastFailedProvider);
                    if (vamaRes.Success)
                    {
                        if (!string.IsNullOrEmpty(lastFailedProvider))
                        {
                            vamaRes.FailedOverFrom = lastFailedProvider;
                            vamaRes.FailoverReason = lastFailureReason;
                            vamaRes.Message = $"{lastFailedProvider} failed ({lastFailureReason}). Successfully failed over to Vamaship! AWB: {vamaRes.AwbCode}";
                        }
                        return vamaRes;
                    }

                    lastFailedProvider = "Vamaship";
                    lastFailureReason = vamaRes.Message;

                    if (!currentGateway.EnableFailover)
                    {
                        return vamaRes; // Failover disabled
                    }
                }
                else if (currentGateway.ProviderName.Equals("Shiprocket", StringComparison.OrdinalIgnoreCase))
                {
                    var srRes = await DispatchViaShiprocketAsync(companyId, req, userId);
                    if (srRes.Success)
                    {
                        if (!string.IsNullOrEmpty(lastFailedProvider))
                        {
                            srRes.FailedOverFrom = lastFailedProvider;
                            srRes.FailoverReason = lastFailureReason;
                            srRes.Message = $"{lastFailedProvider} failed ({lastFailureReason}). Successfully failed over to Shiprocket! AWB: {srRes.AwbCode}";
                        }
                        return srRes;
                    }

                    lastFailedProvider = "Shiprocket";
                    lastFailureReason = srRes.Message;

                    if (!currentGateway.EnableFailover)
                    {
                        return srRes; // Failover disabled
                    }
                }
            }

            return new SmartDispatchResponseDto
            {
                Success = false,
                Message = $"All shipping gateways failed. Last error from {lastFailedProvider}: {lastFailureReason}"
            };
        }

        private async Task<SmartDispatchResponseDto> DispatchViaVamashipAsync(int companyId, SmartDispatchRequestDto req, int userId, string? failoverFrom = null)
        {
            var vamaReq = new VamashipCreateShipmentRequestDto
            {
                OrderId = req.OrderId,
                WarehouseId = req.WarehouseId,
                LengthCm = req.LengthCm,
                BreadthCm = req.BreadthCm,
                HeightCm = req.HeightCm,
                WeightKg = req.WeightKg,
                CourierId = req.PreferredCourierId
            };

            var res = await _vamashipService.CreateShipmentAndAwbAsync(companyId, vamaReq, userId, failoverFrom);
            return new SmartDispatchResponseDto
            {
                Success = res.Success,
                Message = res.Message ?? "",
                ProviderUsed = "Vamaship",
                AwbCode = res.AwbCode,
                CourierName = res.CourierName,
                ShipmentId = res.ShipmentId,
                LabelUrl = res.LabelUrl,
                ManifestUrl = res.ManifestUrl,
                ShippingCost = res.ShippingCost,
                Etd = res.Etd,
                DispatchId = res.DispatchId,
                DispatchNumber = res.DispatchNumber,
                FailedOverFrom = failoverFrom
            };
        }

        private async Task<SmartDispatchResponseDto> DispatchViaShiprocketAsync(int companyId, SmartDispatchRequestDto req, int userId)
        {
            int? courierId = int.TryParse(req.PreferredCourierId, out var cid) ? cid : (int?)null;
            var srReq = new ShiprocketCreateShipmentRequestDto
            {
                OrderId = req.OrderId,
                WarehouseId = req.WarehouseId,
                LengthCm = req.LengthCm,
                BreadthCm = req.BreadthCm,
                HeightCm = req.HeightCm,
                WeightKg = req.WeightKg,
                CourierCompanyId = courierId
            };

            var res = await _shiprocketService.CreateShipmentAndAwbAsync(companyId, srReq, userId);
            return new SmartDispatchResponseDto
            {
                Success = res.Success,
                Message = res.Message ?? "",
                ProviderUsed = "Shiprocket",
                AwbCode = res.AwbCode,
                CourierName = res.CourierName,
                ShipmentId = res.ShipmentId?.ToString(),
                LabelUrl = res.LabelUrl,
                ManifestUrl = res.ManifestUrl,
                ShippingCost = res.ShippingCost,
                Etd = res.Etd,
                DispatchId = res.DispatchId,
                DispatchNumber = res.DispatchNumber
            };
        }
    }
}
