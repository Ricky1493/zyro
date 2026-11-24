using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.DAL.Interfaces
{
    public interface IShippingRepositories
    {
        Task<List<ShippingGatewayDto>> GetAllShippingGatewaysAsync(int companyId);
        Task<ShippingGatewayDto?> GetShippingGatewayAsync(int companyId, string providerName = "Shiprocket");
        Task<(int Id, string Error)> SaveShippingGatewayAsync(int companyId, SaveShippingGatewayDto dto);
        Task UpdateGatewayPrioritiesAsync(int companyId, List<GatewayPriorityUpdateDto> priorities);
        Task UpdateShippingGatewayTokenAsync(int companyId, string token, DateTime expiresAt, string providerName = "Shiprocket");

        // Shiprocket
        Task<int> SaveShiprocketShipmentAsync(ShiprocketShipmentRecordDto shipment);
        Task<ShiprocketShipmentRecordDto?> GetShiprocketShipmentByOrderIdAsync(int companyId, int orderId);
        Task<ShiprocketShipmentRecordDto?> GetShiprocketShipmentByAwbAsync(string awbCode);
        Task UpdateShiprocketStatusAsync(string awbCode, string status, string? trackingDataJson = null);

        // Vamaship
        Task<int> SaveVamashipShipmentAsync(VamashipShipmentRecordDto shipment);
        Task<VamashipShipmentRecordDto?> GetVamashipShipmentByOrderIdAsync(int companyId, int orderId);
        Task<VamashipShipmentRecordDto?> GetVamashipShipmentByAwbAsync(string awbCode);
        Task UpdateVamashipStatusAsync(string awbCode, string status, string? trackingDataJson = null);
    }
}
