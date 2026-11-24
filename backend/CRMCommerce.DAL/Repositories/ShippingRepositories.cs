using System;
using System.Collections.Generic;
using System.Data;
using System.Threading.Tasks;
using Dapper;
using MySql.Data.MySqlClient;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.DAL.Repositories
{
    public class ShippingRepositories : IShippingRepositories
    {
        private readonly string _connectionString;

        public ShippingRepositories(string connectionString)
        {
            _connectionString = connectionString;
        }

        private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

        public async Task<List<ShippingGatewayDto>> GetAllShippingGatewaysAsync(int companyId)
        {
            using var conn = CreateConnection();
            var sql = @"
                SELECT 
                    id AS Id,
                    company_id AS CompanyId,
                    provider_name AS ProviderName,
                    COALESCE(environment, 'sandbox') AS Environment,
                    api_email AS ApiEmail,
                    api_password AS ApiPassword,
                    api_key AS ApiKey,
                    pickup_location AS PickupLocation,
                    default_length_cm AS DefaultLengthCm,
                    default_breadth_cm AS DefaultBreadthCm,
                    default_height_cm AS DefaultHeightCm,
                    default_weight_kg AS DefaultWeightKg,
                    auto_create_order AS AutoCreateOrder,
                    is_active AS IsActive,
                    COALESCE(priority_order, 1) AS PriorityOrder,
                    COALESCE(enable_failover, 1) AS EnableFailover,
                    created_at AS CreatedAt,
                    updated_at AS UpdatedAt
                FROM shipping_gateways
                WHERE company_id = @CompanyId
                ORDER BY priority_order ASC, id ASC";

            var rows = await conn.QueryAsync<ShippingGatewayDto>(sql, new { CompanyId = companyId });
            return rows.AsList();
        }

        public async Task<ShippingGatewayDto?> GetShippingGatewayAsync(int companyId, string providerName = "Shiprocket")
        {
            using var conn = CreateConnection();
            var sql = @"
                SELECT 
                    id AS Id,
                    company_id AS CompanyId,
                    provider_name AS ProviderName,
                    COALESCE(environment, 'sandbox') AS Environment,
                    api_email AS ApiEmail,
                    api_password AS ApiPassword,
                    api_key AS ApiKey,
                    pickup_location AS PickupLocation,
                    default_length_cm AS DefaultLengthCm,
                    default_breadth_cm AS DefaultBreadthCm,
                    default_height_cm AS DefaultHeightCm,
                    default_weight_kg AS DefaultWeightKg,
                    auto_create_order AS AutoCreateOrder,
                    is_active AS IsActive,
                    COALESCE(priority_order, 1) AS PriorityOrder,
                    COALESCE(enable_failover, 1) AS EnableFailover,
                    created_at AS CreatedAt,
                    updated_at AS UpdatedAt
                FROM shipping_gateways
                WHERE company_id = @CompanyId AND provider_name = @ProviderName
                LIMIT 1";

            return await conn.QueryFirstOrDefaultAsync<ShippingGatewayDto>(sql, new { CompanyId = companyId, ProviderName = providerName });
        }

        public async Task<(int Id, string Error)> SaveShippingGatewayAsync(int companyId, SaveShippingGatewayDto dto)
        {
            using var conn = CreateConnection();
            var existing = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT id, api_password, api_key FROM shipping_gateways WHERE company_id = @CompanyId AND provider_name = @ProviderName",
                new { CompanyId = companyId, ProviderName = dto.ProviderName }
            );

            // If updating and password/key is not provided/empty, keep existing values
            string passwordToSave = dto.ApiPassword;
            if (existing != null && string.IsNullOrWhiteSpace(passwordToSave))
            {
                passwordToSave = (string)existing.api_password;
            }

            string? keyToSave = dto.ApiKey;
            if (existing != null && string.IsNullOrWhiteSpace(keyToSave))
            {
                keyToSave = (string?)existing.api_key;
            }

            if (existing == null)
            {
                var insertSql = @"
                    INSERT INTO shipping_gateways (
                        company_id, provider_name, environment, api_email, api_password, api_key, pickup_location,
                        default_length_cm, default_breadth_cm, default_height_cm, default_weight_kg,
                        auto_create_order, is_active, priority_order, enable_failover
                    ) VALUES (
                        @CompanyId, @ProviderName, @Environment, @ApiEmail, @ApiPassword, @ApiKey, @PickupLocation,
                        @DefaultLengthCm, @DefaultBreadthCm, @DefaultHeightCm, @DefaultWeightKg,
                        @AutoCreateOrder, @IsActive, @PriorityOrder, @EnableFailover
                    );
                    SELECT LAST_INSERT_ID();";

                int newId = await conn.ExecuteScalarAsync<int>(insertSql, new
                {
                    CompanyId = companyId,
                    dto.ProviderName,
                    Environment = string.IsNullOrWhiteSpace(dto.Environment) ? "sandbox" : dto.Environment,
                    dto.ApiEmail,
                    ApiPassword = passwordToSave,
                    ApiKey = keyToSave,
                    dto.PickupLocation,
                    dto.DefaultLengthCm,
                    dto.DefaultBreadthCm,
                    dto.DefaultHeightCm,
                    dto.DefaultWeightKg,
                    dto.AutoCreateOrder,
                    dto.IsActive,
                    dto.PriorityOrder,
                    dto.EnableFailover
                });

                return (newId, "");
            }
            else
            {
                var updateSql = @"
                    UPDATE shipping_gateways SET
                        environment = @Environment,
                        api_email = @ApiEmail,
                        api_password = @ApiPassword,
                        api_key = @ApiKey,
                        pickup_location = @PickupLocation,
                        default_length_cm = @DefaultLengthCm,
                        default_breadth_cm = @DefaultBreadthCm,
                        default_height_cm = @DefaultHeightCm,
                        default_weight_kg = @DefaultWeightKg,
                        auto_create_order = @AutoCreateOrder,
                        is_active = @IsActive,
                        priority_order = @PriorityOrder,
                        enable_failover = @EnableFailover,
                        token = NULL,
                        token_expires_at = NULL
                    WHERE id = @Id AND company_id = @CompanyId";

                await conn.ExecuteAsync(updateSql, new
                {
                    Id = (int)existing.id,
                    CompanyId = companyId,
                    Environment = string.IsNullOrWhiteSpace(dto.Environment) ? "sandbox" : dto.Environment,
                    dto.ApiEmail,
                    ApiPassword = passwordToSave,
                    ApiKey = keyToSave,
                    dto.PickupLocation,
                    dto.DefaultLengthCm,
                    dto.DefaultBreadthCm,
                    dto.DefaultHeightCm,
                    dto.DefaultWeightKg,
                    dto.AutoCreateOrder,
                    dto.IsActive,
                    dto.PriorityOrder,
                    dto.EnableFailover
                });

                return ((int)existing.id, "");
            }
        }

        public async Task UpdateGatewayPrioritiesAsync(int companyId, List<GatewayPriorityUpdateDto> priorities)
        {
            using var conn = CreateConnection();
            foreach (var p in priorities)
            {
                var sql = @"
                    UPDATE shipping_gateways
                    SET priority_order = @PriorityOrder,
                        enable_failover = @EnableFailover,
                        updated_at = NOW()
                    WHERE company_id = @CompanyId AND provider_name = @ProviderName";
                await conn.ExecuteAsync(sql, new { CompanyId = companyId, p.PriorityOrder, p.EnableFailover, p.ProviderName });
            }
        }

        public async Task UpdateShippingGatewayTokenAsync(int companyId, string token, DateTime expiresAt, string providerName = "Shiprocket")
        {
            using var conn = CreateConnection();
            var sql = @"
                UPDATE shipping_gateways 
                SET token = @Token, token_expires_at = @ExpiresAt
                WHERE company_id = @CompanyId AND provider_name = @ProviderName";

            await conn.ExecuteAsync(sql, new { CompanyId = companyId, Token = token, ExpiresAt = expiresAt, ProviderName = providerName });
        }

        // ── Shiprocket Shipments ───────────────────────────────────────────────────
        public async Task<int> SaveShiprocketShipmentAsync(ShiprocketShipmentRecordDto shipment)
        {
            using var conn = CreateConnection();
            var sql = @"
                INSERT INTO shiprocket_shipments (
                    company_id, order_id, dispatch_id, shiprocket_order_id, shipment_id,
                    awb_code, courier_id, courier_name, label_url, manifest_url,
                    current_status, etd, shipping_cost, pickup_scheduled_date, tracking_data
                ) VALUES (
                    @CompanyId, @OrderId, @DispatchId, @ShiprocketOrderId, @ShipmentId,
                    @AwbCode, @CourierId, @CourierName, @LabelUrl, @ManifestUrl,
                    @CurrentStatus, @Etd, @ShippingCost, @PickupScheduledDate, @TrackingData
                );
                SELECT LAST_INSERT_ID();";

            return await conn.ExecuteScalarAsync<int>(sql, shipment);
        }

        public async Task<ShiprocketShipmentRecordDto?> GetShiprocketShipmentByOrderIdAsync(int companyId, int orderId)
        {
            using var conn = CreateConnection();
            var sql = @"
                SELECT 
                    id AS Id,
                    company_id AS CompanyId,
                    order_id AS OrderId,
                    dispatch_id AS DispatchId,
                    shiprocket_order_id AS ShiprocketOrderId,
                    shipment_id AS ShipmentId,
                    awb_code AS AwbCode,
                    courier_id AS CourierId,
                    courier_name AS CourierName,
                    label_url AS LabelUrl,
                    manifest_url AS ManifestUrl,
                    current_status AS CurrentStatus,
                    etd AS Etd,
                    shipping_cost AS ShippingCost,
                    pickup_scheduled_date AS PickupScheduledDate,
                    tracking_data AS TrackingData,
                    created_at AS CreatedAt,
                    updated_at AS UpdatedAt
                FROM shiprocket_shipments
                WHERE company_id = @CompanyId AND order_id = @OrderId
                ORDER BY id DESC
                LIMIT 1";

            return await conn.QueryFirstOrDefaultAsync<ShiprocketShipmentRecordDto>(sql, new { CompanyId = companyId, OrderId = orderId });
        }

        public async Task<ShiprocketShipmentRecordDto?> GetShiprocketShipmentByAwbAsync(string awbCode)
        {
            using var conn = CreateConnection();
            var sql = @"
                SELECT 
                    id AS Id,
                    company_id AS CompanyId,
                    order_id AS OrderId,
                    dispatch_id AS DispatchId,
                    shiprocket_order_id AS ShiprocketOrderId,
                    shipment_id AS ShipmentId,
                    awb_code AS AwbCode,
                    courier_id AS CourierId,
                    courier_name AS CourierName,
                    label_url AS LabelUrl,
                    manifest_url AS ManifestUrl,
                    current_status AS CurrentStatus,
                    etd AS Etd,
                    shipping_cost AS ShippingCost,
                    pickup_scheduled_date AS PickupScheduledDate,
                    tracking_data AS TrackingData,
                    created_at AS CreatedAt,
                    updated_at AS UpdatedAt
                FROM shiprocket_shipments
                WHERE awb_code = @AwbCode
                ORDER BY id DESC
                LIMIT 1";

            return await conn.QueryFirstOrDefaultAsync<ShiprocketShipmentRecordDto>(sql, new { AwbCode = awbCode });
        }

        public async Task UpdateShiprocketStatusAsync(string awbCode, string status, string? trackingDataJson = null)
        {
            using var conn = CreateConnection();
            var sql = @"
                UPDATE shiprocket_shipments
                SET current_status = @Status,
                    tracking_data = COALESCE(@TrackingData, tracking_data),
                    updated_at = NOW()
                WHERE awb_code = @AwbCode";

            await conn.ExecuteAsync(sql, new { AwbCode = awbCode, Status = status, TrackingData = trackingDataJson });
        }

        // ── Vamaship Shipments ─────────────────────────────────────────────────────
        public async Task<int> SaveVamashipShipmentAsync(VamashipShipmentRecordDto shipment)
        {
            using var conn = CreateConnection();
            var sql = @"
                INSERT INTO vamaship_shipments (
                    company_id, order_id, dispatch_id, vamaship_order_id, shipment_id,
                    awb_code, courier_id, courier_name, label_url, manifest_url,
                    current_status, etd, shipping_cost, pickup_scheduled_date, tracking_data,
                    is_mock, failover_from
                ) VALUES (
                    @CompanyId, @OrderId, @DispatchId, @VamashipOrderId, @ShipmentId,
                    @AwbCode, @CourierId, @CourierName, @LabelUrl, @ManifestUrl,
                    @CurrentStatus, @Etd, @ShippingCost, @PickupScheduledDate, @TrackingData,
                    @IsMock, @FailoverFrom
                );
                SELECT LAST_INSERT_ID();";

            return await conn.ExecuteScalarAsync<int>(sql, shipment);
        }

        public async Task<VamashipShipmentRecordDto?> GetVamashipShipmentByOrderIdAsync(int companyId, int orderId)
        {
            using var conn = CreateConnection();
            var sql = @"
                SELECT 
                    id AS Id,
                    company_id AS CompanyId,
                    order_id AS OrderId,
                    dispatch_id AS DispatchId,
                    vamaship_order_id AS VamashipOrderId,
                    shipment_id AS ShipmentId,
                    awb_code AS AwbCode,
                    courier_id AS CourierId,
                    courier_name AS CourierName,
                    label_url AS LabelUrl,
                    manifest_url AS ManifestUrl,
                    current_status AS CurrentStatus,
                    etd AS Etd,
                    shipping_cost AS ShippingCost,
                    pickup_scheduled_date AS PickupScheduledDate,
                    tracking_data AS TrackingData,
                    is_mock AS IsMock,
                    failover_from AS FailoverFrom,
                    created_at AS CreatedAt,
                    updated_at AS UpdatedAt
                FROM vamaship_shipments
                WHERE company_id = @CompanyId AND order_id = @OrderId
                ORDER BY id DESC
                LIMIT 1";

            return await conn.QueryFirstOrDefaultAsync<VamashipShipmentRecordDto>(sql, new { CompanyId = companyId, OrderId = orderId });
        }

        public async Task<VamashipShipmentRecordDto?> GetVamashipShipmentByAwbAsync(string awbCode)
        {
            using var conn = CreateConnection();
            var sql = @"
                SELECT 
                    id AS Id,
                    company_id AS CompanyId,
                    order_id AS OrderId,
                    dispatch_id AS DispatchId,
                    vamaship_order_id AS VamashipOrderId,
                    shipment_id AS ShipmentId,
                    awb_code AS AwbCode,
                    courier_id AS CourierId,
                    courier_name AS CourierName,
                    label_url AS LabelUrl,
                    manifest_url AS ManifestUrl,
                    current_status AS CurrentStatus,
                    etd AS Etd,
                    shipping_cost AS ShippingCost,
                    pickup_scheduled_date AS PickupScheduledDate,
                    tracking_data AS TrackingData,
                    is_mock AS IsMock,
                    failover_from AS FailoverFrom,
                    created_at AS CreatedAt,
                    updated_at AS UpdatedAt
                FROM vamaship_shipments
                WHERE awb_code = @AwbCode
                ORDER BY id DESC
                LIMIT 1";

            return await conn.QueryFirstOrDefaultAsync<VamashipShipmentRecordDto>(sql, new { AwbCode = awbCode });
        }

        public async Task UpdateVamashipStatusAsync(string awbCode, string status, string? trackingDataJson = null)
        {
            using var conn = CreateConnection();
            var sql = @"
                UPDATE vamaship_shipments
                SET current_status = @Status,
                    tracking_data = COALESCE(@TrackingData, tracking_data),
                    updated_at = NOW()
                WHERE awb_code = @AwbCode";

            await conn.ExecuteAsync(sql, new { AwbCode = awbCode, Status = status, TrackingData = trackingDataJson });
        }
    }
}
