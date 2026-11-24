#nullable disable

using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using Dapper;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class Phase5OrderRepositories : IPhase5OrderRepositories
    {
        private readonly string _connectionString;

        public Phase5OrderRepositories(string connectionString)
        {
            _connectionString = connectionString;
        }

        private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

        // ── ORDERS ───────────────────────────────────────────────────────────

        public async Task<(int Id, string OrderNumber, string Error)> SaveOrderAsync(int companyId, int id, SaveOrderDto dto, int userId)
        {
            using var conn = CreateConnection();
            if (conn.State == ConnectionState.Closed) conn.Open();
            using var transaction = conn.BeginTransaction();

            try
            {
                var p = new DynamicParameters();
                p.Add("p_id", id);
                p.Add("p_company_id", companyId);
                p.Add("p_order_number", dto.OrderNumber, dbType: DbType.String, size: 50, direction: ParameterDirection.InputOutput);
                p.Add("p_order_date", dto.OrderDate);
                p.Add("p_order_source", dto.OrderSource);
                p.Add("p_order_type", dto.OrderType);
                p.Add("p_customer_id", dto.CustomerId);
                p.Add("p_dealer_id", dto.DealerId);
                p.Add("p_sales_executive_id", dto.SalesExecutiveId);
                p.Add("p_payment_mode", dto.PaymentMode);
                p.Add("p_order_status", dto.OrderStatus);
                p.Add("p_remarks", dto.Remarks);
                p.Add("p_total_qty", dto.TotalQty);
                p.Add("p_total_amount", dto.TotalAmount);
                p.Add("p_discount_amount", dto.DiscountAmount);
                p.Add("p_tax_amount", dto.TaxAmount);
                p.Add("p_shipping_charge", dto.ShippingCharge);
                p.Add("p_net_amount", dto.NetAmount);
                p.Add("p_created_by_employee", dto.CreatedByEmployee);
                p.Add("p_created_on_behalf_of", dto.CreatedOnBehalfOf);
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_Commerce_Order_Save", p, transaction, commandType: CommandType.StoredProcedure);

                var error = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(error))
                {
                    transaction.Rollback();
                    return (0, null, error);
                }

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var orderNumber = p.Get<string>("p_order_number");

                // Save line items
                // First clear existing items
                await conn.ExecuteAsync("sp_Commerce_Order_Items_Clear", new { p_order_id = newId }, transaction, commandType: CommandType.StoredProcedure);

                // Re-insert all line items
                if (dto.Items != null)
                {
                    foreach (var item in dto.Items)
                    {
                        var ip = new DynamicParameters();
                        ip.Add("p_order_id", newId);
                        ip.Add("p_product_id", item.ProductId);
                        ip.Add("p_variant_id", item.VariantId);
                        ip.Add("p_quantity", item.Quantity);
                        ip.Add("p_rate", item.Rate);
                        ip.Add("p_discount", item.Discount);
                        ip.Add("p_tax", item.Tax);
                        ip.Add("p_amount", item.Amount);
                        ip.Add("p_net_amount", item.NetAmount);

                        await conn.ExecuteAsync("sp_Commerce_Order_Item_Save", ip, transaction, commandType: CommandType.StoredProcedure);
                    }
                }

                // Save Address snapshots
                if (dto.Addresses != null)
                {
                    foreach (var addr in dto.Addresses)
                    {
                        var ap = new DynamicParameters();
                        ap.Add("p_order_id", newId);
                        ap.Add("p_address_type", addr.AddressType);
                        ap.Add("p_contact_person", addr.ContactPerson);
                        ap.Add("p_mobile", addr.Mobile);
                        ap.Add("p_address_line1", addr.AddressLine1);
                        ap.Add("p_address_line2", addr.AddressLine2);
                        ap.Add("p_landmark", addr.Landmark);
                        ap.Add("p_city", addr.City);
                        ap.Add("p_state", addr.State);
                        ap.Add("p_country", addr.Country);
                        ap.Add("p_pincode", addr.Pincode);

                        await conn.ExecuteAsync("sp_Commerce_Order_Address_Save", ap, transaction, commandType: CommandType.StoredProcedure);
                    }
                }

                transaction.Commit();
                return (newId, orderNumber, null);
            }
            catch (Exception ex)
            {
                transaction.Rollback();
                return (0, null, ex.Message);
            }
        }

        public async Task<OrderDto> GetOrderByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Order_GetById", new { p_company_id = companyId, p_id = id }, commandType: CommandType.StoredProcedure);

            var order = await multi.ReadSingleOrDefaultAsync<OrderDto>();
            if (order == null) return null;

            order.Items = (await multi.ReadAsync<OrderItemDto>()).ToList();
            order.Addresses = (await multi.ReadAsync<OrderAddressDto>()).ToList();
            order.StatusHistory = (await multi.ReadAsync<OrderStatusHistoryDto>()).ToList();
            order.Dispatches = (await multi.ReadAsync<DispatchHeaderDto>()).ToList();
            
            var dispatchItems = (await multi.ReadAsync<DispatchItemDto>()).ToList();
            foreach (var dispatch in order.Dispatches)
            {
                dispatch.Items = dispatchItems.Where(di => di.DispatchId == dispatch.Id).ToList();
            }

            // Fallback product image enrichment
            if (order.Items != null && order.Items.Any(i => string.IsNullOrEmpty(i.ProductImage)))
            {
                try
                {
                    var missingIds = order.Items.Where(i => string.IsNullOrEmpty(i.ProductImage)).Select(i => i.ProductId).Distinct().ToList();
                    if (missingIds.Count > 0)
                    {
                        var imgMap = (await conn.QueryAsync<(int ProductId, string ImageUrl)>(@"
                            SELECT product_id AS ProductId, image_url AS ImageUrl
                            FROM (
                                SELECT product_id, image_url,
                                       ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY is_primary DESC, sort_order ASC, id ASC) as rn
                                FROM product_images
                                WHERE product_id IN @missingIds
                            ) t WHERE rn = 1", new { missingIds })).ToDictionary(x => x.ProductId, x => x.ImageUrl);

                        foreach (var itm in order.Items)
                        {
                            if (string.IsNullOrEmpty(itm.ProductImage) && imgMap.TryGetValue(itm.ProductId, out var url))
                            {
                                itm.ProductImage = url;
                            }
                        }
                    }
                }
                catch { }
            }

            return order;
        }

        public async Task<(IEnumerable<OrderDto> Items, int TotalCount)> GetAllOrdersAsync(int companyId, string search, string status, string orderType, int? customerId, int? dealerId, int page, int pageSize)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Order_GetAll", new
            {
                p_company_id = companyId,
                p_search = search ?? "",
                p_status = status ?? "",
                p_order_type = orderType ?? "",
                p_customer_id = customerId ?? 0,
                p_dealer_id = dealerId ?? 0,
                p_page = page,
                p_page_size = pageSize
            }, commandType: CommandType.StoredProcedure);

            var countResult = await multi.ReadSingleOrDefaultAsync<dynamic>();
            int totalCount = countResult != null ? (int)countResult.total_count : 0;
            var items = (await multi.ReadAsync<OrderDto>()).ToList();

            if (items.Count > 0)
            {
                try
                {
                    var orderIds = items.Select(x => x.Id).ToList();
                    var itemsSql = @"
                        SELECT oi.*, p.product_name, p.sku,
                               pim.image_url AS product_image,
                               CONCAT(pv.attribute_name, ' - ', pv.attribute_value) AS variant_name
                        FROM order_items oi
                        JOIN products p ON oi.product_id = p.id
                        LEFT JOIN product_variants pv ON oi.variant_id = pv.id
                        LEFT JOIN (
                            SELECT product_id, image_url
                            FROM (
                                SELECT product_id, image_url,
                                       ROW_NUMBER() OVER (PARTITION BY product_id ORDER BY is_primary DESC, sort_order ASC, id ASC) as rn
                                FROM product_images
                            ) ranked_img
                            WHERE rn = 1
                        ) pim ON p.id = pim.product_id
                        WHERE oi.order_id IN @orderIds";
                    var allItems = (await conn.QueryAsync<OrderItemDto>(itemsSql, new { orderIds })).ToList();
                    foreach (var ord in items)
                    {
                        ord.Items = allItems.Where(i => i.OrderId == ord.Id).ToList();
                    }
                }
                catch { }
            }

            return (items, totalCount);
        }

        public async Task<string> UpdateOrderStatusAsync(int companyId, int id, string status, string remarks, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_id", id);
            p.Add("p_status", status);
            p.Add("p_remarks", remarks);
            p.Add("p_user_id", userId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await conn.ExecuteAsync("sp_Commerce_Order_UpdateStatus", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        // ── DISPATCHES ───────────────────────────────────────────────────────

        public async Task<(int Id, string DispatchNumber, string Error)> SaveDispatchAsync(int companyId, int id, SaveDispatchDto dto, int userId)
        {
            using var conn = CreateConnection();
            if (conn.State == ConnectionState.Closed) conn.Open();
            using var transaction = conn.BeginTransaction();

            try
            {
                var p = new DynamicParameters();
                p.Add("p_id", id);
                p.Add("p_company_id", companyId);
                p.Add("p_dispatch_number", dto.DispatchNumber, dbType: DbType.String, size: 50, direction: ParameterDirection.InputOutput);
                p.Add("p_order_id", dto.OrderId);
                p.Add("p_warehouse_id", dto.WarehouseId);
                p.Add("p_dispatch_date", dto.DispatchDate);
                p.Add("p_courier_name", dto.CourierName);
                p.Add("p_tracking_number", dto.TrackingNumber);
                p.Add("p_remarks", dto.Remarks);
                p.Add("p_status", dto.Status);
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_Commerce_Dispatch_Save", p, transaction, commandType: CommandType.StoredProcedure);

                var error = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(error))
                {
                    transaction.Rollback();
                    return (0, null, error);
                }

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var dispatchNumber = p.Get<string>("p_dispatch_number");

                // Note: Dispatch items are typically read-only / write-once per dispatch header
                if (dto.Items != null)
                {
                    foreach (var item in dto.Items)
                    {
                        var ip = new DynamicParameters();
                        ip.Add("p_dispatch_id", newId);
                        ip.Add("p_product_id", item.ProductId);
                        ip.Add("p_variant_id", item.VariantId);
                        ip.Add("p_quantity_dispatched", item.QuantityDispatched);

                        await conn.ExecuteAsync("sp_Commerce_Dispatch_Item_Save", ip, transaction, commandType: CommandType.StoredProcedure);
                    }
                }

                transaction.Commit();
                return (newId, dispatchNumber, null);
            }
            catch (Exception ex)
            {
                transaction.Rollback();
                return (0, null, ex.Message);
            }
        }

        public async Task<string> DeleteDispatchAsync(int companyId, int id, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_id", id);
            p.Add("p_user_id", userId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await conn.ExecuteAsync("sp_Commerce_Dispatch_Delete", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        public async Task<DispatchHeaderDto> GetDispatchByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Dispatch_GetById", new { p_company_id = companyId, p_id = id }, commandType: CommandType.StoredProcedure);

            var dispatch = await multi.ReadSingleOrDefaultAsync<DispatchHeaderDto>();
            if (dispatch == null) return null;

            dispatch.Items = (await multi.ReadAsync<DispatchItemDto>()).ToList();
            return dispatch;
        }

        public async Task<(IEnumerable<DispatchHeaderDto> Items, int TotalCount)> GetAllDispatchesAsync(int companyId, string search, string status, int? orderId, int page, int pageSize)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Dispatch_GetAll", new
            {
                p_company_id = companyId,
                p_search = search ?? "",
                p_status = status ?? "",
                p_order_id = orderId ?? 0,
                p_page = page,
                p_page_size = pageSize
            }, commandType: CommandType.StoredProcedure);

            var countResult = await multi.ReadSingleOrDefaultAsync<dynamic>();
            int totalCount = countResult != null ? (int)countResult.total_count : 0;
            var items = await multi.ReadAsync<DispatchHeaderDto>();

            return (items, totalCount);
        }

        // ── RETURNS ──────────────────────────────────────────────────────────

        public async Task<(int Id, string ReturnNumber, string Error)> SaveReturnAsync(int companyId, int id, SaveReturnDto dto, int userId)
        {
            using var conn = CreateConnection();
            if (conn.State == ConnectionState.Closed) conn.Open();
            using var transaction = conn.BeginTransaction();

            try
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_id", id);
                p.Add("p_order_id", dto.OrderId);
                p.Add("p_status", dto.Status);
                p.Add("p_reason", dto.Reason);
                p.Add("p_total_qty", dto.TotalQty);
                p.Add("p_remarks", dto.Remarks);
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_return_number", dbType: DbType.String, size: 50, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_Commerce_Return_Save", p, transaction, commandType: CommandType.StoredProcedure);

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var returnNumber = p.Get<string>("p_return_number");

                // Assuming return items are read-only / write-once
                if (dto.Items != null && id == 0) // Only add items on creation
                {
                    foreach (var item in dto.Items)
                    {
                        var ip = new DynamicParameters();
                        ip.Add("p_return_id", newId);
                        ip.Add("p_product_id", item.ProductId);
                        ip.Add("p_variant_id", item.VariantId);
                        ip.Add("p_quantity", item.QuantityReturned);
                        ip.Add("p_condition", item.Condition);
                        ip.Add("p_remarks", item.Remarks);

                        await conn.ExecuteAsync("sp_Commerce_ReturnItem_Add", ip, transaction, commandType: CommandType.StoredProcedure);
                    }
                }

                transaction.Commit();
                return (newId, returnNumber, null);
            }
            catch (Exception ex)
            {
                transaction.Rollback();
                return (0, null, ex.Message);
            }
        }

        public async Task<ReturnDto> GetReturnByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Return_GetById", new { p_company_id = companyId, p_id = id }, commandType: CommandType.StoredProcedure);

            var ret = await multi.ReadSingleOrDefaultAsync<ReturnDto>();
            if (ret == null) return null;

            ret.Items = (await multi.ReadAsync<ReturnItemDto>()).ToList();
            return ret;
        }

        public async Task<(IEnumerable<ReturnDto> Items, int TotalCount)> GetAllReturnsAsync(int companyId, string search, string status, int? orderId, int page, int pageSize)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Return_GetAll", new
            {
                p_company_id = companyId,
                p_search = search ?? "",
                p_status = status ?? "",
                p_order_id = orderId ?? 0,
                p_page = page,
                p_page_size = pageSize
            }, commandType: CommandType.StoredProcedure);

            var countResult = await multi.ReadSingleOrDefaultAsync<dynamic>();
            int totalCount = countResult != null ? (int)countResult.total_count : 0;
            var items = await multi.ReadAsync<ReturnDto>();

            return (items, totalCount);
        }

        public async Task<string> UpdateReturnStatusAsync(int companyId, int id, string status, string remarks, int userId)
        {
            using var conn = CreateConnection();
            try
            {
                await conn.ExecuteAsync("sp_Commerce_Return_UpdateStatus", new
                {
                    p_company_id = companyId,
                    p_id = id,
                    p_status = status,
                    p_remarks = remarks,
                    p_user_id = userId
                }, commandType: CommandType.StoredProcedure);
                return null;
            }
            catch (Exception ex)
            {
                return ex.Message;
            }
        }

        // ── REPORTS ──────────────────────────────────────────────────────────

        public async Task<IEnumerable<OrderReportItemDto>> GetOrderReportAsync(int companyId, DateTime? startDate, DateTime? endDate, string status, string orderType)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<OrderReportItemDto>("sp_Commerce_Report_Orders", new
            {
                p_company_id = companyId,
                p_start_date = startDate,
                p_end_date = endDate,
                p_status = status ?? "",
                p_order_type = orderType ?? ""
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DispatchReportItemDto>> GetDispatchReportAsync(int companyId, DateTime? startDate, DateTime? endDate, string status)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DispatchReportItemDto>("sp_Commerce_Report_Dispatches", new
            {
                p_company_id = companyId,
                p_start_date = startDate,
                p_end_date = endDate,
                p_status = status ?? ""
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<RevenueReportItemDto>> GetRevenueReportAsync(int companyId, DateTime? startDate, DateTime? endDate)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<RevenueReportItemDto>("sp_Commerce_Report_Revenue", new
            {
                p_company_id = companyId,
                p_start_date = startDate,
                p_end_date = endDate
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<OrderDashboardDto> GetOrderDashboardAsync(int companyId)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Dashboard_KPIs", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);

            var dashboard = new OrderDashboardDto();
            dashboard.Summary = await multi.ReadSingleOrDefaultAsync<DashboardKpiSummaryDto>() ?? new DashboardKpiSummaryDto();
            dashboard.RecentOrders = (await multi.ReadAsync<OrderReportItemDto>()).ToList();
            dashboard.StatusCounts = (await multi.ReadAsync<DashboardOrderStatusCountDto>()).ToList();

            return dashboard;
        }
    }
}
