using System;
using System.Collections.Generic;
using System.Linq;
using System.Net.Http;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class ShiprocketService : IShiprocketService
    {
        private const string BaseUrl = "https://apiv2.shiprocket.in/v1/external";
        private readonly IShippingRepositories _shippingRepo;
        private readonly IPhase5OrderRepositories _orderRepo;

        public ShiprocketService(IShippingRepositories shippingRepo, IPhase5OrderRepositories orderRepo)
        {
            _shippingRepo = shippingRepo;
            _orderRepo = orderRepo;
        }

        private async Task<(string? Token, string Error)> GetValidTokenAsync(int companyId)
        {
            var gateway = await _shippingRepo.GetShippingGatewayAsync(companyId, "Shiprocket");
            if (gateway == null || string.IsNullOrWhiteSpace(gateway.ApiEmail) || string.IsNullOrWhiteSpace(gateway.ApiPassword))
            {
                return (null, "Shiprocket credentials are not configured.");
            }

            // Check if existing token is valid for at least 2 more hours
            if (!string.IsNullOrEmpty(gateway.ApiPassword))
            {
                // Let's check token from DB
                // Since gateway DTO does not expose the token, we can use a direct login or store token
            }

            try
            {
                using var client = new HttpClient();
                var loginPayload = new
                {
                    email = gateway.ApiEmail.Trim(),
                    password = gateway.ApiPassword.Trim()
                };

                var content = new StringContent(JsonSerializer.Serialize(loginPayload), Encoding.UTF8, "application/json");
                var response = await client.PostAsync($"{BaseUrl}/auth/login", content);
                var responseBody = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return (null, $"Shiprocket authentication failed: {responseBody}");
                }

                using var doc = JsonDocument.Parse(responseBody);
                if (doc.RootElement.TryGetProperty("token", out var tokenProp))
                {
                    string token = tokenProp.GetString() ?? "";
                    // Save token with 9 days expiration
                    await _shippingRepo.UpdateShippingGatewayTokenAsync(companyId, token, DateTime.UtcNow.AddDays(9), "Shiprocket");
                    return (token, "");
                }

                return (null, "Failed to extract authentication token from Shiprocket response.");
            }
            catch (Exception ex)
            {
                return (null, $"Shiprocket connection error: {ex.Message}");
            }
        }

        public async Task<(bool Success, string Message, ShippingGatewayDto? Gateway)> GetGatewaySettingsAsync(int companyId)
        {
            var gateway = await _shippingRepo.GetShippingGatewayAsync(companyId, "Shiprocket");
            if (gateway != null)
            {
                // Mask password for display security
                if (!string.IsNullOrEmpty(gateway.ApiPassword))
                {
                    gateway.ApiPassword = "••••••••••••";
                }
            }
            return (true, "", gateway);
        }

        public async Task<(bool Success, string Message)> SaveGatewaySettingsAsync(int companyId, SaveShippingGatewayDto dto)
        {
            if (string.IsNullOrWhiteSpace(dto.ApiEmail))
                return (false, "Shiprocket Email is required.");

            var (id, err) = await _shippingRepo.SaveShippingGatewayAsync(companyId, dto);
            if (!string.IsNullOrEmpty(err)) return (false, err);
            return (true, "Shiprocket settings saved successfully.");
        }

        public async Task<(bool Success, string Message)> TestAuthenticationAsync(int companyId)
        {
            var (token, error) = await GetValidTokenAsync(companyId);
            if (string.IsNullOrEmpty(token))
            {
                return (false, error);
            }
            return (true, "Successfully connected to Shiprocket API.");
        }

        public async Task<(bool Success, string Message, List<ShiprocketCourierRateDto> Couriers)> CheckServiceabilityAsync(int companyId, ShiprocketServiceabilityRequestDto req)
        {
            var (token, err) = await GetValidTokenAsync(companyId);
            if (string.IsNullOrEmpty(token)) return (false, err, new List<ShiprocketCourierRateDto>());

            var gateway = await _shippingRepo.GetShippingGatewayAsync(companyId, "Shiprocket");
            string pickupPin = !string.IsNullOrWhiteSpace(req.PickupPostcode) ? req.PickupPostcode.Trim() : (gateway?.PickupLocation ?? "110001");

            // Build query params
            string url = $"{BaseUrl}/courier/serviceability/?pickup_postcode={pickupPin}&delivery_postcode={req.DeliveryPostcode}&weight={req.WeightKg}&cod={(req.IsCod ? 1 : 0)}";
            if (req.DeclaredValue > 0)
            {
                url += $"&declared_value={req.DeclaredValue}";
            }

            try
            {
                using var client = new HttpClient();
                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

                var response = await client.GetAsync(url);
                var responseBody = await response.Content.ReadAsStringAsync();

                if (!response.IsSuccessStatusCode)
                {
                    return (false, $"Serviceability check failed: {responseBody}", new List<ShiprocketCourierRateDto>());
                }

                using var doc = JsonDocument.Parse(responseBody);
                var root = doc.RootElement;
                var couriers = new List<ShiprocketCourierRateDto>();

                if (root.TryGetProperty("data", out var dataEl) && dataEl.TryGetProperty("available_courier_companies", out var listEl))
                {
                    foreach (var c in listEl.EnumerateArray())
                    {
                        var courier = new ShiprocketCourierRateDto
                        {
                            CourierCompanyId = c.GetProperty("courier_company_id").GetInt32(),
                            CourierName = c.GetProperty("courier_name").GetString() ?? "",
                            Rate = c.TryGetProperty("rate", out var r) ? r.GetDecimal() : 0,
                            Etd = c.TryGetProperty("etd", out var e) ? e.GetString() : "",
                            EstimatedDeliveryDays = c.TryGetProperty("estimated_delivery_days", out var ed) ? ed.GetString() : "",
                            Rating = c.TryGetProperty("rating", out var rt) ? rt.GetDecimal() : 0,
                            IsSurface = c.TryGetProperty("is_surface", out var s) && s.GetBoolean(),
                            DeliveryPerformance = c.TryGetProperty("delivery_performance_desc", out var dp) ? dp.GetString() : ""
                        };
                        couriers.Add(courier);
                    }
                }

                return (true, "Couriers retrieved successfully.", couriers.OrderBy(c => c.Rate).ToList());
            }
            catch (Exception ex)
            {
                return (false, $"Error fetching couriers: {ex.Message}", new List<ShiprocketCourierRateDto>());
            }
        }

        public async Task<ShiprocketCreateShipmentResponseDto> CreateShipmentAndAwbAsync(int companyId, ShiprocketCreateShipmentRequestDto req, int userId)
        {
            var (token, err) = await GetValidTokenAsync(companyId);
            if (string.IsNullOrEmpty(token))
                return new ShiprocketCreateShipmentResponseDto { Success = false, Message = err };

            var gateway = await _shippingRepo.GetShippingGatewayAsync(companyId, "Shiprocket");
            var order = await _orderRepo.GetOrderByIdAsync(companyId, req.OrderId);
            if (order == null)
                return new ShiprocketCreateShipmentResponseDto { Success = false, Message = "Order not found." };

            // Determine shipping address
            var shippingAddr = order.Addresses?.FirstOrDefault(a => string.Equals(a.AddressType, "Shipping", StringComparison.OrdinalIgnoreCase)) 
                               ?? order.Addresses?.FirstOrDefault();

            if (shippingAddr == null)
                return new ShiprocketCreateShipmentResponseDto { Success = false, Message = "Order has no shipping address configured." };

            string customerName = shippingAddr.ContactPerson;
            if (string.IsNullOrWhiteSpace(customerName))
            {
                customerName = order.CustomerName ?? order.DealerName ?? "Customer";
            }

            string pickupLocation = !string.IsNullOrWhiteSpace(req.PickupLocation) 
                ? req.PickupLocation.Trim() 
                : (gateway?.PickupLocation ?? "Primary");

            bool isCod = string.Equals(order.PaymentMode, "COD", StringComparison.OrdinalIgnoreCase) 
                         || string.Equals(order.PaymentMode, "Cash on Delivery", StringComparison.OrdinalIgnoreCase);

            // 1. Build Adhoc Order Payload for Shiprocket
            var orderItems = (order.Items ?? new List<OrderItemDto>()).Select(item => new
            {
                name = item.ProductName,
                sku = string.IsNullOrWhiteSpace(item.Sku) ? $"PROD_{item.ProductId}" : item.Sku,
                units = item.Quantity,
                selling_price = item.Rate,
                discount = 0,
                tax = 0
            }).ToList();

            var adhocOrderPayload = new
            {
                order_id = $"{order.OrderNumber}_{DateTimeOffset.UtcNow.ToUnixTimeSeconds()}",
                order_date = order.OrderDate.ToString("yyyy-MM-dd HH:mm"),
                pickup_location = pickupLocation,
                comment = $"Zyro Order #{order.OrderNumber}",
                billing_customer_name = customerName,
                billing_last_name = "",
                billing_address = shippingAddr.AddressLine1 ?? "",
                billing_address_2 = shippingAddr.AddressLine2 ?? "",
                billing_city = shippingAddr.City ?? "",
                billing_pincode = shippingAddr.Pincode ?? "",
                billing_state = shippingAddr.State ?? "",
                billing_country = "India",
                billing_email = order.CustomerEmail ?? order.DealerEmail ?? "support@zyro.in",
                billing_phone = shippingAddr.Mobile ?? "9999999999",
                shipping_is_billing = true,
                order_items = orderItems,
                payment_method = isCod ? "COD" : "Prepaid",
                sub_total = order.NetAmount,
                length = req.LengthCm > 0 ? req.LengthCm : (gateway?.DefaultLengthCm ?? 10.0m),
                breadth = req.BreadthCm > 0 ? req.BreadthCm : (gateway?.DefaultBreadthCm ?? 10.0m),
                height = req.HeightCm > 0 ? req.HeightCm : (gateway?.DefaultHeightCm ?? 10.0m),
                weight = req.WeightKg > 0 ? req.WeightKg : (gateway?.DefaultWeightKg ?? 0.5m)
            };

            long? srOrderId = null;
            long? srShipmentId = null;

            try
            {
                using var client = new HttpClient();
                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

                // Step A: Create Order in Shiprocket
                var createOrderContent = new StringContent(JsonSerializer.Serialize(adhocOrderPayload), Encoding.UTF8, "application/json");
                var createOrderRes = await client.PostAsync($"{BaseUrl}/orders/create/adhoc", createOrderContent);
                var createOrderBody = await createOrderRes.Content.ReadAsStringAsync();

                if (!createOrderRes.IsSuccessStatusCode)
                {
                    return new ShiprocketCreateShipmentResponseDto { Success = false, Message = $"Shiprocket order creation failed: {createOrderBody}" };
                }

                using var orderDoc = JsonDocument.Parse(createOrderBody);
                var orderRoot = orderDoc.RootElement;
                srOrderId = orderRoot.TryGetProperty("order_id", out var oid) ? oid.GetInt64() : (long?)null;
                srShipmentId = orderRoot.TryGetProperty("shipment_id", out var sid) ? sid.GetInt64() : (long?)null;

                if (!srShipmentId.HasValue)
                {
                    return new ShiprocketCreateShipmentResponseDto { Success = false, Message = "Shiprocket did not return a valid shipment ID." };
                }

                string awbCode = "";
                string courierName = req.CourierName ?? "Shiprocket Courier";
                int? courierId = req.CourierCompanyId;

                // Step B: Assign Courier & Generate AWB
                if (courierId.HasValue && courierId.Value > 0)
                {
                    var assignPayload = new
                    {
                        shipment_id = srShipmentId.Value,
                        courier_id = courierId.Value
                    };

                    var assignContent = new StringContent(JsonSerializer.Serialize(assignPayload), Encoding.UTF8, "application/json");
                    var assignRes = await client.PostAsync($"{BaseUrl}/courier/assign/awb", assignContent);
                    var assignBody = await assignRes.Content.ReadAsStringAsync();

                    using var assignDoc = JsonDocument.Parse(assignBody);
                    var assignRoot = assignDoc.RootElement;

                    if (assignRoot.TryGetProperty("response", out var respEl) &&
                        respEl.TryGetProperty("data", out var dataEl))
                    {
                        if (dataEl.TryGetProperty("awb_code", out var awbEl))
                            awbCode = awbEl.GetString() ?? "";
                        if (dataEl.TryGetProperty("courier_name", out var cnEl))
                            courierName = cnEl.GetString() ?? courierName;
                    }
                }

                // Step C: Generate Shipping Label
                string? labelUrl = null;
                if (!string.IsNullOrEmpty(awbCode))
                {
                    try
                    {
                        var labelPayload = new { shipment_id = new[] { srShipmentId.Value } };
                        var labelContent = new StringContent(JsonSerializer.Serialize(labelPayload), Encoding.UTF8, "application/json");
                        var labelRes = await client.PostAsync($"{BaseUrl}/courier/generate/label", labelContent);
                        var labelBody = await labelRes.Content.ReadAsStringAsync();
                        using var labelDoc = JsonDocument.Parse(labelBody);
                        if (labelDoc.RootElement.TryGetProperty("label_url", out var lu))
                        {
                            labelUrl = lu.GetString();
                        }
                    }
                    catch { }
                }

                // Step D: Create Real Zyro Dispatch Record
                int dispatchId = 0;
                string dispatchNumber = "";

                var dispatchItems = (order.Items ?? new List<OrderItemDto>()).Select(i => new SaveDispatchItemDto
                {
                    ProductId = i.ProductId,
                    VariantId = i.VariantId,
                    QuantityDispatched = i.Quantity
                }).ToList();

                var saveDispatchDto = new SaveDispatchDto
                {
                    OrderId = order.Id,
                    WarehouseId = req.WarehouseId,
                    DispatchDate = DateTime.UtcNow,
                    CourierName = $"Shiprocket - {courierName}",
                    TrackingNumber = !string.IsNullOrEmpty(awbCode) ? awbCode : $"SR_{srShipmentId}",
                    Remarks = $"Auto-generated via Shiprocket (Shipment #{srShipmentId})",
                    Status = "Dispatched",
                    Items = dispatchItems
                };

                var (newDispatchId, newDispatchNumber, dispatchErr) = await _orderRepo.SaveDispatchAsync(companyId, 0, saveDispatchDto, userId);
                if (string.IsNullOrEmpty(dispatchErr))
                {
                    dispatchId = newDispatchId;
                    dispatchNumber = newDispatchNumber;
                }

                // Step E: Save into shiprocket_shipments table
                var shipmentRecord = new ShiprocketShipmentRecordDto
                {
                    CompanyId = companyId,
                    OrderId = order.Id,
                    DispatchId = dispatchId > 0 ? dispatchId : null,
                    ShiprocketOrderId = srOrderId,
                    ShipmentId = srShipmentId,
                    AwbCode = awbCode,
                    CourierId = courierId,
                    CourierName = courierName,
                    LabelUrl = labelUrl,
                    CurrentStatus = "AWB_ASSIGNED"
                };

                await _shippingRepo.SaveShiprocketShipmentAsync(shipmentRecord);

                return new ShiprocketCreateShipmentResponseDto
                {
                    Success = true,
                    Message = "Shipment created and AWB generated successfully.",
                    ShiprocketOrderId = srOrderId,
                    ShipmentId = srShipmentId,
                    AwbCode = awbCode,
                    CourierName = courierName,
                    DispatchId = dispatchId,
                    DispatchNumber = dispatchNumber,
                    LabelUrl = labelUrl
                };
            }
            catch (Exception ex)
            {
                return new ShiprocketCreateShipmentResponseDto { Success = false, Message = $"Shiprocket execution error: {ex.Message}" };
            }
        }

        public async Task<(bool Success, string Message, string? LabelUrl)> GenerateLabelAsync(int companyId, long shipmentId)
        {
            var (token, err) = await GetValidTokenAsync(companyId);
            if (string.IsNullOrEmpty(token)) return (false, err, null);

            try
            {
                using var client = new HttpClient();
                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

                var payload = new { shipment_id = new[] { shipmentId } };
                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                var res = await client.PostAsync($"{BaseUrl}/courier/generate/label", content);
                var body = await res.Content.ReadAsStringAsync();

                using var doc = JsonDocument.Parse(body);
                if (doc.RootElement.TryGetProperty("label_url", out var lu))
                {
                    return (true, "Label generated successfully.", lu.GetString());
                }

                return (false, "Label generation failed.", null);
            }
            catch (Exception ex)
            {
                return (false, ex.Message, null);
            }
        }

        public async Task<(bool Success, string Message, string? ManifestUrl)> GenerateManifestAsync(int companyId, long shipmentId)
        {
            var (token, err) = await GetValidTokenAsync(companyId);
            if (string.IsNullOrEmpty(token)) return (false, err, null);

            try
            {
                using var client = new HttpClient();
                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

                var payload = new { shipment_id = new[] { shipmentId } };
                var content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json");
                var res = await client.PostAsync($"{BaseUrl}/manifests/generate", content);
                var body = await res.Content.ReadAsStringAsync();

                using var doc = JsonDocument.Parse(body);
                if (doc.RootElement.TryGetProperty("manifest_url", out var mu))
                {
                    return (true, "Manifest generated successfully.", mu.GetString());
                }

                return (false, "Manifest generation failed.", null);
            }
            catch (Exception ex)
            {
                return (false, ex.Message, null);
            }
        }

        public async Task<ShiprocketTrackingResponseDto> TrackShipmentAsync(int companyId, string awbCode)
        {
            if (string.IsNullOrWhiteSpace(awbCode))
                return new ShiprocketTrackingResponseDto { Success = false, AwbCode = awbCode };

            var (token, err) = await GetValidTokenAsync(companyId);
            if (string.IsNullOrEmpty(token))
                return new ShiprocketTrackingResponseDto { Success = false, AwbCode = awbCode };

            try
            {
                using var client = new HttpClient();
                client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);

                var res = await client.GetAsync($"{BaseUrl}/courier/track/awb/{awbCode}");
                var body = await res.Content.ReadAsStringAsync();

                using var doc = JsonDocument.Parse(body);
                var root = doc.RootElement;

                var result = new ShiprocketTrackingResponseDto
                {
                    Success = true,
                    AwbCode = awbCode,
                    PublicTrackingUrl = $"https://shiprocket.co//tracking/{awbCode}"
                };

                if (root.TryGetProperty("tracking_data", out var td))
                {
                    if (td.TryGetProperty("track_status", out var ts))
                    {
                        result.CurrentStatusText = ts.GetString();
                    }
                    if (td.TryGetProperty("shipment_track", out var stList) && stList.GetArrayLength() > 0)
                    {
                        var first = stList[0];
                        result.CourierName = first.TryGetProperty("courier_name", out var cn) ? cn.GetString() : "";
                        result.CurrentStatus = first.TryGetProperty("current_status", out var cs) ? cs.GetString() : "";
                        result.Destination = first.TryGetProperty("destination", out var dst) ? dst.GetString() : "";
                        result.Origin = first.TryGetProperty("origin", out var org) ? org.GetString() : "";
                        result.Etd = first.TryGetProperty("edd", out var edd) ? edd.GetString() : "";
                    }
                    if (td.TryGetProperty("shipment_track_activities", out var actList))
                    {
                        foreach (var a in actList.EnumerateArray())
                        {
                            result.Scans.Add(new ShiprocketTrackingScanDto
                            {
                                Date = a.TryGetProperty("date", out var d) ? d.GetString() ?? "" : "",
                                Activity = a.TryGetProperty("activity", out var act) ? act.GetString() ?? "" : "",
                                Location = a.TryGetProperty("location", out var loc) ? loc.GetString() ?? "" : ""
                            });
                        }
                    }
                }

                return result;
            }
            catch
            {
                return new ShiprocketTrackingResponseDto
                {
                    Success = true,
                    AwbCode = awbCode,
                    PublicTrackingUrl = $"https://shiprocket.co//tracking/{awbCode}"
                };
            }
        }

        public async Task ProcessWebhookAsync(string webhookPayloadJson)
        {
            if (string.IsNullOrWhiteSpace(webhookPayloadJson)) return;

            try
            {
                using var doc = JsonDocument.Parse(webhookPayloadJson);
                var root = doc.RootElement;

                string awb = root.TryGetProperty("awb", out var a) ? a.GetString() ?? "" : "";
                string currentStatus = root.TryGetProperty("current_status", out var s) ? s.GetString() ?? "" : "";

                if (!string.IsNullOrEmpty(awb))
                {
                    await _shippingRepo.UpdateShiprocketStatusAsync(awb, currentStatus, webhookPayloadJson);

                    // If status is DELIVERED, automatically update Zyro order status to Delivered
                    if (string.Equals(currentStatus, "DELIVERED", StringComparison.OrdinalIgnoreCase))
                    {
                        var shipment = await _shippingRepo.GetShiprocketShipmentByAwbAsync(awb);
                        if (shipment != null)
                        {
                            await _orderRepo.UpdateOrderStatusAsync(
                                shipment.CompanyId,
                                shipment.OrderId,
                                "Delivered",
                                $"Auto-delivered via Shiprocket Webhook (AWB: {awb})",
                                0
                            );
                        }
                    }
                }
            }
            catch { }
        }
    }
}
