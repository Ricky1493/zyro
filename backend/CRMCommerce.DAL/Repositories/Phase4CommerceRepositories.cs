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
    public class Phase4CommerceRepositories : IPhase4CommerceRepositories
    {
        private readonly string _connectionString;

        public Phase4CommerceRepositories(string connectionString)
        {
            _connectionString = connectionString;
        }

        private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

        // ── CUSTOMERS ────────────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveCustomerAsync(int companyId, int id, SaveCustomerDto dto, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_customer_code", dto.CustomerCode);
            p.Add("p_customer_name", dto.CustomerName);
            p.Add("p_contact_person", dto.ContactPerson);
            p.Add("p_mobile", dto.Mobile);
            p.Add("p_alternate_mobile", dto.AlternateMobile);
            p.Add("p_email", dto.Email);
            p.Add("p_gst_number", dto.GstNumber);
            p.Add("p_pan_number", dto.PanNumber);
            p.Add("p_date_of_birth", dto.DateOfBirth);
            p.Add("p_company_name", dto.CompanyName);
            p.Add("p_status", dto.Status);
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_source", dto.Source);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await conn.ExecuteAsync("sp_Commerce_Customer_Save", p, commandType: CommandType.StoredProcedure);

            var error = p.Get<string>("p_error");
            var newId = p.Get<int?>("p_new_id") ?? 0;

            if (newId > 0 && !string.IsNullOrEmpty(dto.Password))
            {
                var passwordHash = CRMCommerce.COMMON.Helpers.PasswordHelper.HashPassword(dto.Password);
                await conn.ExecuteAsync("UPDATE customers SET password_hash = @passwordHash WHERE id = @id", new { passwordHash, id = newId });
            }

            return (newId, error);
        }

        public async Task<(CustomerDto Customer, IEnumerable<CustomerAddressDto> Addresses)> GetCustomerByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Customer_GetById", new { p_company_id = companyId, p_id = id }, commandType: CommandType.StoredProcedure);
            
            var customer = await multi.ReadSingleOrDefaultAsync<CustomerDto>();
            if (customer == null) return (null, null);

            var addresses = await multi.ReadAsync<CustomerAddressDto>();
            return (customer, addresses);
        }

        public async Task<(IEnumerable<CustomerDto> Items, int TotalCount)> GetAllCustomersAsync(int companyId, string search, string status, int page, int pageSize)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Customer_GetAll", new
            {
                p_company_id = companyId,
                p_search = search ?? "",
                p_status = status ?? "",
                p_page = page,
                p_page_size = pageSize
            }, commandType: CommandType.StoredProcedure);

            var countResult = await multi.ReadSingleOrDefaultAsync<dynamic>();
            int totalCount = countResult != null ? (int)countResult.total_count : 0;
            var items = await multi.ReadAsync<CustomerDto>();

            return (items, totalCount);
        }

        public async Task<string> UpdateCustomerStatusAsync(int companyId, int id, string status, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_status", status);
            p.Add("p_user_id", userId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await conn.ExecuteAsync("sp_Commerce_Customer_UpdateStatus", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        public async Task<string> DeleteCustomerAsync(int companyId, int id, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_user_id", userId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Commerce_Customer_Delete", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        // ── CUSTOMER ADDRESSES ───────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveCustomerAddressAsync(int companyId, int id, SaveCustomerAddressDto dto, int userId)
        {
            using var conn = CreateConnection();
            var ownerExists = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM customers WHERE id = @customerId AND company_id = @companyId AND is_deleted = 0",
                new { customerId = dto.CustomerId, companyId });
            if (ownerExists == 0) return (0, "Customer not found.");

            if (id != 0)
            {
                var addressExists = await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(*) FROM customer_addresses WHERE address_id = @id AND customer_id = @customerId AND company_id = @companyId AND is_deleted = 0",
                    new { id, customerId = dto.CustomerId, companyId });
                if (addressExists == 0) return (0, "Address not found.");
            }

            if (id == 0)
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_customer_id", dto.CustomerId);
                p.Add("p_address_type", dto.AddressType);
                p.Add("p_contact_person", dto.ContactPerson);
                p.Add("p_mobile", dto.Mobile);
                p.Add("p_alternate_mobile", dto.AlternateMobile);
                p.Add("p_email", dto.Email);
                p.Add("p_gst_number", dto.GstNumber);
                p.Add("p_address_line1", dto.AddressLine1);
                p.Add("p_address_line2", dto.AddressLine2);
                p.Add("p_landmark", dto.Landmark);
                p.Add("p_city", dto.City);
                p.Add("p_state", dto.State);
                p.Add("p_country", dto.Country);
                p.Add("p_pincode", dto.Pincode);
                p.Add("p_is_default_billing", dto.IsDefaultBilling);
                p.Add("p_is_default_shipping", dto.IsDefaultShipping);
                p.Add("p_status", dto.Status);
                p.Add("p_user_id", userId);
                var newId = await conn.QuerySingleAsync<int>("sp_customer_address_create", p, commandType: CommandType.StoredProcedure);
                return (newId, null);
            }
            else
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_address_id", id);
                p.Add("p_customer_id", dto.CustomerId);
                p.Add("p_address_type", dto.AddressType);
                p.Add("p_contact_person", dto.ContactPerson);
                p.Add("p_mobile", dto.Mobile);
                p.Add("p_alternate_mobile", dto.AlternateMobile);
                p.Add("p_email", dto.Email);
                p.Add("p_gst_number", dto.GstNumber);
                p.Add("p_address_line1", dto.AddressLine1);
                p.Add("p_address_line2", dto.AddressLine2);
                p.Add("p_landmark", dto.Landmark);
                p.Add("p_city", dto.City);
                p.Add("p_state", dto.State);
                p.Add("p_country", dto.Country);
                p.Add("p_pincode", dto.Pincode);
                p.Add("p_is_default_billing", dto.IsDefaultBilling);
                p.Add("p_is_default_shipping", dto.IsDefaultShipping);
                p.Add("p_status", dto.Status);
                p.Add("p_user_id", userId);
                await conn.ExecuteAsync("sp_customer_address_update", p, commandType: CommandType.StoredProcedure);
                return (id, null);
            }
        }

        public async Task<string> DeleteCustomerAddressAsync(int companyId, int customerId, int id, int userId)
        {
            using var conn = CreateConnection();
            var affected = await conn.QuerySingleAsync<int>(
                "sp_customer_address_delete",
                new { p_company_id = companyId, p_customer_id = customerId, p_address_id = id, p_user_id = userId },
                commandType: CommandType.StoredProcedure);
            return affected == 0 ? "Address not found." : null;
        }

        public async Task<CustomerAddressDto> GetCustomerAddressByIdAsync(int companyId, int customerId, int addressId)
        {
            using var conn = CreateConnection();
            return await conn.QuerySingleOrDefaultAsync<CustomerAddressDto>(
                "sp_customer_address_get",
                new { p_company_id = companyId, p_customer_id = customerId, p_address_id = addressId },
                commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<CustomerAddressDto>> GetCustomerAddressesAsync(int companyId, int customerId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<CustomerAddressDto>("sp_customer_address_list", new { p_company_id = companyId, p_customer_id = customerId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<string> SetCustomerAddressDefaultBillingAsync(int companyId, int customerId, int addressId, int userId)
        {
            using var conn = CreateConnection();
            var affected = await conn.QuerySingleAsync<int>("sp_customer_address_set_default_billing", new { p_company_id = companyId, p_customer_id = customerId, p_address_id = addressId, p_user_id = userId }, commandType: CommandType.StoredProcedure);
            return affected == 0 ? "Address not found." : null;
        }

        public async Task<string> SetCustomerAddressDefaultShippingAsync(int companyId, int customerId, int addressId, int userId)
        {
            using var conn = CreateConnection();
            var affected = await conn.QuerySingleAsync<int>("sp_customer_address_set_default_shipping", new { p_company_id = companyId, p_customer_id = customerId, p_address_id = addressId, p_user_id = userId }, commandType: CommandType.StoredProcedure);
            return affected == 0 ? "Address not found." : null;
        }

        // ── DEALERS ──────────────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveDealerAsync(int companyId, int id, SaveDealerDto dto, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_dealer_code", dto.DealerCode);
            p.Add("p_dealer_name", dto.DealerName);
            p.Add("p_contact_person", dto.ContactPerson);
            p.Add("p_mobile", dto.Mobile);
            p.Add("p_alternate_mobile", dto.AlternateMobile);
            p.Add("p_email", dto.Email);
            p.Add("p_gst_number", dto.GstNumber);
            p.Add("p_pan_number", dto.PanNumber);
            p.Add("p_payment_terms", dto.PaymentTerms);
            p.Add("p_status", dto.Status);
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_source", dto.Source);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await conn.ExecuteAsync("sp_Commerce_Dealer_Save", p, commandType: CommandType.StoredProcedure);

            var error = p.Get<string>("p_error");
            var newId = p.Get<int?>("p_new_id") ?? 0;
            return (newId, error);
        }

        public async Task<(DealerDto Dealer, IEnumerable<DealerAddressDto> Addresses, DealerCreditDto Credit)> GetDealerByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Dealer_GetById", new { p_company_id = companyId, p_id = id }, commandType: CommandType.StoredProcedure);
            
            var dealer = await multi.ReadSingleOrDefaultAsync<DealerDto>();
            if (dealer == null) return (null, null, null);

            var addresses = await multi.ReadAsync<DealerAddressDto>();
            var credit = await multi.ReadSingleOrDefaultAsync<DealerCreditDto>();
            
            return (dealer, addresses, credit);
        }

        public async Task<(IEnumerable<DealerDto> Items, int TotalCount)> GetAllDealersAsync(int companyId, string search, string status, int page, int pageSize)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Commerce_Dealer_GetAll", new
            {
                p_company_id = companyId,
                p_search = search ?? "",
                p_status = status ?? "",
                p_page = page,
                p_page_size = pageSize
            }, commandType: CommandType.StoredProcedure);

            var countResult = await multi.ReadSingleOrDefaultAsync<dynamic>();
            int totalCount = countResult != null ? (int)countResult.total_count : 0;
            var items = await multi.ReadAsync<DealerDto>();

            return (items, totalCount);
        }

        public async Task<string> UpdateDealerStatusAsync(int companyId, int id, string status, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_status", status);
            p.Add("p_user_id", userId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await conn.ExecuteAsync("sp_Commerce_Dealer_UpdateStatus", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        public async Task<string> DeleteDealerAsync(int companyId, int id, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_user_id", userId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_Commerce_Dealer_Delete", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        // ── DEALER ADDRESSES ─────────────────────────────────────────────────

        public async Task<(int Id, string Error)> SaveDealerAddressAsync(int companyId, int id, SaveDealerAddressDto dto, int userId)
        {
            using var conn = CreateConnection();
            var ownerExists = await conn.ExecuteScalarAsync<int>(
                "SELECT COUNT(*) FROM dealers WHERE id = @dealerId AND company_id = @companyId AND is_deleted = 0",
                new { dealerId = dto.DealerId, companyId });
            if (ownerExists == 0) return (0, "Dealer not found.");

            if (id != 0)
            {
                var addressExists = await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(*) FROM dealer_addresses WHERE address_id = @id AND dealer_id = @dealerId AND company_id = @companyId AND is_deleted = 0",
                    new { id, dealerId = dto.DealerId, companyId });
                if (addressExists == 0) return (0, "Address not found.");
            }

            if (id == 0)
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_dealer_id", dto.DealerId);
                p.Add("p_address_type", dto.AddressType);
                p.Add("p_contact_person", dto.ContactPerson);
                p.Add("p_mobile", dto.Mobile);
                p.Add("p_alternate_mobile", dto.AlternateMobile);
                p.Add("p_email", dto.Email);
                p.Add("p_gst_number", dto.GstNumber);
                p.Add("p_address_line1", dto.AddressLine1);
                p.Add("p_address_line2", dto.AddressLine2);
                p.Add("p_landmark", dto.Landmark);
                p.Add("p_city", dto.City);
                p.Add("p_state", dto.State);
                p.Add("p_country", dto.Country);
                p.Add("p_pincode", dto.Pincode);
                p.Add("p_is_default_billing", dto.IsDefaultBilling);
                p.Add("p_is_default_shipping", dto.IsDefaultShipping);
                p.Add("p_status", dto.Status);
                p.Add("p_user_id", userId);
                var newId = await conn.QuerySingleAsync<int>("sp_dealer_address_create", p, commandType: CommandType.StoredProcedure);
                return (newId, null);
            }
            else
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_address_id", id);
                p.Add("p_dealer_id", dto.DealerId);
                p.Add("p_address_type", dto.AddressType);
                p.Add("p_contact_person", dto.ContactPerson);
                p.Add("p_mobile", dto.Mobile);
                p.Add("p_alternate_mobile", dto.AlternateMobile);
                p.Add("p_email", dto.Email);
                p.Add("p_gst_number", dto.GstNumber);
                p.Add("p_address_line1", dto.AddressLine1);
                p.Add("p_address_line2", dto.AddressLine2);
                p.Add("p_landmark", dto.Landmark);
                p.Add("p_city", dto.City);
                p.Add("p_state", dto.State);
                p.Add("p_country", dto.Country);
                p.Add("p_pincode", dto.Pincode);
                p.Add("p_is_default_billing", dto.IsDefaultBilling);
                p.Add("p_is_default_shipping", dto.IsDefaultShipping);
                p.Add("p_status", dto.Status);
                p.Add("p_user_id", userId);
                await conn.ExecuteAsync("sp_dealer_address_update", p, commandType: CommandType.StoredProcedure);
                return (id, null);
            }
        }

        public async Task<string> DeleteDealerAddressAsync(int companyId, int dealerId, int id, int userId)
        {
            using var conn = CreateConnection();
            var affected = await conn.QuerySingleAsync<int>(
                "sp_dealer_address_delete",
                new { p_company_id = companyId, p_dealer_id = dealerId, p_address_id = id, p_user_id = userId },
                commandType: CommandType.StoredProcedure);
            return affected == 0 ? "Address not found." : null;
        }

        public async Task<DealerAddressDto> GetDealerAddressByIdAsync(int companyId, int dealerId, int addressId)
        {
            using var conn = CreateConnection();
            return await conn.QuerySingleOrDefaultAsync<DealerAddressDto>(
                "sp_dealer_address_get",
                new { p_company_id = companyId, p_dealer_id = dealerId, p_address_id = addressId },
                commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DealerAddressDto>> GetDealerAddressesAsync(int companyId, int dealerId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DealerAddressDto>("sp_dealer_address_list", new { p_company_id = companyId, p_dealer_id = dealerId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<string> SetDealerAddressDefaultBillingAsync(int companyId, int dealerId, int addressId, int userId)
        {
            using var conn = CreateConnection();
            var affected = await conn.QuerySingleAsync<int>("sp_dealer_address_set_default_billing", new { p_company_id = companyId, p_dealer_id = dealerId, p_address_id = addressId, p_user_id = userId }, commandType: CommandType.StoredProcedure);
            return affected == 0 ? "Address not found." : null;
        }

        public async Task<string> SetDealerAddressDefaultShippingAsync(int companyId, int dealerId, int addressId, int userId)
        {
            using var conn = CreateConnection();
            var affected = await conn.QuerySingleAsync<int>("sp_dealer_address_set_default_shipping", new { p_company_id = companyId, p_dealer_id = dealerId, p_address_id = addressId, p_user_id = userId }, commandType: CommandType.StoredProcedure);
            return affected == 0 ? "Address not found." : null;
        }

        // ── DEALER PRICING ───────────────────────────────────────────────────

        public async Task<IEnumerable<DealerPricingDto>> GetDealerPricingAsync(int companyId, int dealerId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DealerPricingDto>("sp_dealer_pricing_list", new { p_company_id = companyId, p_dealer_id = dealerId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<string> SaveDealerPricingAsync(int companyId, SaveDealerPricingDto dto, int userId)
        {
            using var conn = CreateConnection();
            if (dto.PricingType == "Product")
            {
                var exists = await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(*) FROM products WHERE id = @productId AND company_id = @companyId",
                    new { productId = dto.ProductId, companyId });
                if (exists == 0) return "Product not found.";
            }
            else if (dto.PricingType == "Category")
            {
                var exists = await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(*) FROM product_hierarchy_nodes WHERE id = @categoryId AND company_id = @companyId AND is_active = 1",
                    new { categoryId = dto.CategoryId, companyId });
                if (exists == 0) return "Category not found.";
            }

            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_dealer_id", dto.DealerId);
            p.Add("p_product_id", dto.ProductId);
            p.Add("p_category_id", dto.CategoryId);
            p.Add("p_pricing_type", dto.PricingType);
            p.Add("p_discount_percentage", dto.DiscountPercentage);
            p.Add("p_fixed_price", dto.FixedPrice);
            p.Add("p_start_date", dto.StartDate);
            p.Add("p_end_date", dto.EndDate);
            p.Add("p_user_id", userId);
            
            await conn.ExecuteAsync("sp_dealer_pricing_save", p, commandType: CommandType.StoredProcedure);
            return null;
        }

        public async Task<IEnumerable<DealerPricingHistoryDto>> GetDealerPricingHistoryAsync(int companyId, int dealerId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DealerPricingHistoryDto>("sp_dealer_pricing_history", new { p_company_id = companyId, p_dealer_id = dealerId }, commandType: CommandType.StoredProcedure);
        }

        // ── DEALER CREDIT & LEDGER ───────────────────────────────────────────

        public async Task<DealerCreditDto> GetDealerCreditSummaryAsync(int companyId, int dealerId)
        {
            using var conn = CreateConnection();
            return await conn.QuerySingleOrDefaultAsync<DealerCreditDto>("sp_dealer_credit_summary", new { p_company_id = companyId, p_dealer_id = dealerId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<string> UpdateDealerCreditAsync(int companyId, int dealerId, decimal creditLimit, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_dealer_id", dealerId);
            p.Add("p_credit_limit", creditLimit);
            p.Add("p_user_id", userId);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);
            await conn.ExecuteAsync("sp_dealer_credit_update", p, commandType: CommandType.StoredProcedure);
            return p.Get<string>("p_error");
        }

        public async Task<IEnumerable<DealerCreditHistoryDto>> GetDealerCreditHistoryAsync(int companyId, int dealerId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DealerCreditHistoryDto>(
                "sp_dealer_credit_history",
                new { p_company_id = companyId, p_dealer_id = dealerId },
                commandType: CommandType.StoredProcedure);
        }

        public async Task<string> AddDealerLedgerEntryAsync(int companyId, AddDealerLedgerDto dto, int userId)
        {
            using var conn = CreateConnection();
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_dealer_id", dto.DealerId);
            p.Add("p_transaction_date", dto.TransactionDate);
            p.Add("p_transaction_type", dto.TransactionType);
            p.Add("p_reference_no", dto.ReferenceNo);
            p.Add("p_debit_amount", dto.DebitAmount);
            p.Add("p_credit_amount", dto.CreditAmount);
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_user_id", userId);
            
            await conn.ExecuteAsync("sp_dealer_ledger_add", p, commandType: CommandType.StoredProcedure);
            return null;
        }

        public async Task<IEnumerable<DealerLedgerDto>> GetDealerLedgerAsync(int companyId, int dealerId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DealerLedgerDto>("sp_dealer_ledger_list", new { p_company_id = companyId, p_dealer_id = dealerId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<DealerLedgerSummaryDto> GetDealerLedgerSummaryAsync(int companyId, int dealerId)
        {
            using var conn = CreateConnection();
            return await conn.QuerySingleOrDefaultAsync<DealerLedgerSummaryDto>("sp_dealer_ledger_summary", new { p_company_id = companyId, p_dealer_id = dealerId }, commandType: CommandType.StoredProcedure);
        }

        // ── OUTSTANDING TRACKING ─────────────────────────────────────────────

        public async Task<IEnumerable<OutstandingReportDto>> GetOutstandingReportAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<OutstandingReportDto>("sp_outstanding_report", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<OutstandingReportDto> GetDealerOutstandingDetailAsync(int companyId, int dealerId)
        {
            using var conn = CreateConnection();
            return await conn.QuerySingleOrDefaultAsync<OutstandingReportDto>("sp_dealer_outstanding_detail", new { p_company_id = companyId, p_dealer_id = dealerId }, commandType: CommandType.StoredProcedure);
        }

        // ── DASHBOARDS & REPORTS ─────────────────────────────────────────────

        public async Task<CommerceDashboardMetricsDto> GetDashboardMetricsAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QuerySingleOrDefaultAsync<CommerceDashboardMetricsDto>("sp_customer_dealer_dashboard", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DashboardChartDto>> GetCustomerGrowthChartAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DashboardChartDto>("sp_customer_growth_chart", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DashboardChartDto>> GetDealerGrowthChartAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DashboardChartDto>("sp_dealer_growth_chart", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DashboardChartDto>> GetOutstandingTrendChartAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DashboardChartDto>("sp_outstanding_trend", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<CommerceRankingDto>> GetTopDealersAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<CommerceRankingDto>("sp_top_dealers", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<CommerceRankingDto>> GetTopCustomersAsync(int companyId)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<CommerceRankingDto>("sp_top_customers", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<CustomerDto>> GetCustomerReportAsync(int companyId, CommerceReportFilterDto filter)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<CustomerDto>("sp_commerce_customer_report", new
            {
                p_company_id = companyId,
                p_customer_id = filter.CustomerId,
                p_status = filter.Status,
                p_city = filter.City,
                p_state = filter.State,
                p_from_date = filter.FromDate,
                p_to_date = filter.ToDate
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DealerDto>> GetDealerReportAsync(int companyId, CommerceReportFilterDto filter)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DealerDto>("sp_commerce_dealer_report", new
            {
                p_company_id = companyId,
                p_dealer_id = filter.DealerId,
                p_status = filter.Status,
                p_city = filter.City,
                p_state = filter.State,
                p_from_date = filter.FromDate,
                p_to_date = filter.ToDate
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<OutstandingReportDto>> GetOutstandingReportAsync(int companyId, CommerceReportFilterDto filter)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<OutstandingReportDto>("sp_commerce_outstanding_report", new
            {
                p_company_id = companyId,
                p_dealer_id = filter.DealerId,
                p_status = filter.Status,
                p_city = filter.City,
                p_state = filter.State,
                p_from_date = filter.FromDate,
                p_to_date = filter.ToDate
            }, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<DealerPricingDto>> GetDealerPricingReportAsync(int companyId, CommerceReportFilterDto filter)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<DealerPricingDto>("sp_commerce_dealer_pricing_report", new
            {
                p_company_id = companyId,
                p_dealer_id = filter.DealerId,
                p_from_date = filter.FromDate,
                p_to_date = filter.ToDate
            }, commandType: CommandType.StoredProcedure);
        }
    }
}
