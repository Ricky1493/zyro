#nullable disable

using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Billing;
using Dapper;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class BillingRepository : IBillingRepository
    {
        private readonly string _connStr;
        private static readonly JsonSerializerOptions _jsonCamelCase = new() { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

        public BillingRepository(string connectionString)
        {
            _connStr = connectionString;
        }

        // ── SALES INVOICE & POS ──────────────────────────────────────────────
        public async Task<(int Id, string InvoiceNo, string Error)> SaveSalesInvoiceAsync(int companyId, SaveSalesInvoiceDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", dto.WarehouseId);
            p.Add("p_customer_id", dto.CustomerId > 0 ? dto.CustomerId : (int?)null);
            p.Add("p_customer_name", dto.CustomerName ?? "Walk-in Customer");
            p.Add("p_customer_mobile", dto.CustomerMobile);
            p.Add("p_customer_gstin", dto.CustomerGstin);
            p.Add("p_invoice_type", dto.InvoiceType ?? "Tax Invoice");
            p.Add("p_invoice_date", dto.InvoiceDate);
            p.Add("p_due_date", dto.DueDate);
            p.Add("p_place_of_supply", dto.PlaceOfSupply ?? "Local");
            p.Add("p_total_taxable_amount", dto.TotalTaxableAmount);
            p.Add("p_total_cgst", dto.TotalCgst);
            p.Add("p_total_sgst", dto.TotalSgst);
            p.Add("p_total_igst", dto.TotalIgst);
            p.Add("p_total_cess", dto.TotalCess);
            p.Add("p_discount_amount", dto.DiscountAmount);
            p.Add("p_round_off", dto.RoundOff);
            p.Add("p_grand_total", dto.GrandTotal);
            p.Add("p_paid_amount", dto.PaidAmount);
            p.Add("p_payment_method", dto.PaymentMethod ?? "Cash");
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_user_id", userId);
            p.Add("p_pos_shift_id", dto.PosShiftId);

            var itemsJson = JsonSerializer.Serialize(dto.Items ?? new List<SalesInvoiceItemDto>(), _jsonCamelCase);
            p.Add("p_items_json", itemsJson);

            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_invoice_no", dbType: DbType.String, size: 100, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_SalesInvoice_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, null, err);

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var invNo = p.Get<string>("p_invoice_no");
                return (newId, invNo, null);
            }
            catch (Exception ex)
            {
                return (0, null, ex.Message);
            }
        }

        public async Task<(IEnumerable<SalesInvoiceDto> Items, int TotalCount)> GetAllSalesInvoicesAsync(int companyId, string search, string invoiceType, string paymentStatus, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_invoice_type", invoiceType);
            p.Add("p_payment_status", paymentStatus);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_SalesInvoice_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<SalesInvoiceDto>();
            return (items, totalCount);
        }

        public async Task<SalesInvoiceDto> GetSalesInvoiceByIdAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_id", id);
            p.Add("p_invoice_id", id);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_SalesInvoice_GetById", p, commandType: CommandType.StoredProcedure);
            var invoice = await multi.ReadFirstOrDefaultAsync<SalesInvoiceDto>();
            if (invoice != null)
            {
                var items = await multi.ReadAsync<SalesInvoiceItemDto>();
                invoice.Items = items.ToList();
            }
            return invoice;
        }

        // ── PURCHASE BILLS ───────────────────────────────────────────────────
        public async Task<(int Id, string BillNo, string Error)> SavePurchaseBillAsync(int companyId, SavePurchaseBillDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", dto.WarehouseId);
            p.Add("p_supplier_id", dto.SupplierId > 0 ? dto.SupplierId : (int?)null);
            p.Add("p_supplier_name", dto.SupplierName);
            p.Add("p_supplier_bill_no", dto.SupplierBillNo);
            p.Add("p_bill_date", dto.BillDate);
            p.Add("p_due_date", dto.DueDate);
            p.Add("p_total_taxable_amount", dto.TotalTaxableAmount);
            p.Add("p_total_cgst", dto.TotalCgst);
            p.Add("p_total_sgst", dto.TotalSgst);
            p.Add("p_total_igst", dto.TotalIgst);
            p.Add("p_round_off", dto.RoundOff);
            p.Add("p_grand_total", dto.GrandTotal);
            p.Add("p_paid_amount", dto.PaidAmount);
            p.Add("p_payment_method", dto.PaymentMethod ?? "Cash");
            p.Add("p_remarks", dto.Remarks);
            p.Add("p_user_id", userId);

            var itemsJson = JsonSerializer.Serialize(dto.Items ?? new List<PurchaseBillItemDto>(), _jsonCamelCase);
            p.Add("p_items_json", itemsJson);

            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_bill_no", dbType: DbType.String, size: 100, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_PurchaseBill_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, null, err);

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var billNo = p.Get<string>("p_bill_no");
                return (newId, billNo, null);
            }
            catch (Exception ex)
            {
                return (0, null, ex.Message);
            }
        }

        public async Task<(IEnumerable<PurchaseBillDto> Items, int TotalCount)> GetAllPurchaseBillsAsync(int companyId, string search, string paymentStatus, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_payment_status", paymentStatus);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_PurchaseBill_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<PurchaseBillDto>();
            return (items, totalCount);
        }

        public async Task<PurchaseBillDto> GetPurchaseBillByIdAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_id", id);
            p.Add("p_bill_id", id);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_PurchaseBill_GetById", p, commandType: CommandType.StoredProcedure);
            var bill = await multi.ReadFirstOrDefaultAsync<PurchaseBillDto>();
            if (bill != null)
            {
                var items = await multi.ReadAsync<PurchaseBillItemDto>();
                bill.Items = items.ToList();
            }
            return bill;
        }

        // ── PARTIES (CUSTOMERS & SUPPLIERS) ──────────────────────────────────
        public async Task<(int Id, string Error)> SaveCustomerAsync(int companyId, int id, CustomerDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_customer_name", dto.CustomerName);
            p.Add("p_customer_type", dto.CustomerType ?? "Retail");
            p.Add("p_mobile", dto.Mobile);
            p.Add("p_email", dto.Email);
            p.Add("p_gstin", dto.Gstin);
            p.Add("p_pan", dto.Pan);
            p.Add("p_billing_addr", dto.BillingAddress);
            p.Add("p_shipping_addr", dto.ShippingAddress);
            p.Add("p_city", dto.City);
            p.Add("p_state_code", dto.StateCode);
            p.Add("p_credit_limit", dto.CreditLimit);
            p.Add("p_credit_days", dto.CreditDays);
            p.Add("p_opening_bal", dto.OpeningBalance);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_Customer_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, err);
                var newId = p.Get<int?>("p_new_id") ?? id;
                return (newId, null);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<(IEnumerable<CustomerDto> Items, int TotalCount)> GetAllCustomersAsync(int companyId, string search, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Customer_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<CustomerDto>();
            return (items, totalCount);
        }

        public async Task<(int Id, string Error)> SaveSupplierAsync(int companyId, int id, SupplierDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_id", id);
            p.Add("p_company_id", companyId);
            p.Add("p_supplier_name", dto.SupplierName);
            p.Add("p_contact_person", dto.ContactPerson);
            p.Add("p_mobile", dto.Mobile);
            p.Add("p_email", dto.Email);
            p.Add("p_gstin", dto.Gstin);
            p.Add("p_pan", dto.Pan);
            p.Add("p_address", dto.Address);
            p.Add("p_city", dto.City);
            p.Add("p_state_code", dto.StateCode);
            p.Add("p_bank_name", dto.BankName);
            p.Add("p_account_no", dto.AccountNo);
            p.Add("p_ifsc", dto.Ifsc);
            p.Add("p_payment_days", dto.PaymentTermsDays);
            p.Add("p_opening_bal", dto.OpeningBalance);
            p.Add("p_user_id", userId);
            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_Supplier_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, err);
                var newId = p.Get<int?>("p_new_id") ?? id;
                return (newId, null);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<(IEnumerable<SupplierDto> Items, int TotalCount)> GetAllSuppliersAsync(int companyId, string search, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Supplier_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<SupplierDto>();
            return (items, totalCount);
        }

        public async Task<IEnumerable<PartyLedgerItemDto>> GetPartyLedgerAsync(int companyId, string partyType, int partyId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_party_type", partyType);
            p.Add("p_party_id", partyId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);

            return await connection.QueryAsync<PartyLedgerItemDto>("sp_Bill_Party_GetLedger", p, commandType: CommandType.StoredProcedure);
        }

        // ── DOUBLE-ENTRY ACCOUNTING ──────────────────────────────────────────
        public async Task<(int Id, string VoucherNo, string Error)> SaveJournalVoucherAsync(int companyId, SaveJournalVoucherDto dto, int userId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_voucher_date", dto.VoucherDate);
            p.Add("p_narration", dto.Narration);
            p.Add("p_user_id", userId);

            var entriesJson = JsonSerializer.Serialize(dto.Entries ?? new List<JournalVoucherEntryDto>());
            p.Add("p_entries_json", entriesJson);

            p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_voucher_no", dbType: DbType.String, size: 100, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            try
            {
                await connection.ExecuteAsync("sp_Bill_JournalVoucher_Save", p, commandType: CommandType.StoredProcedure);
                var err = p.Get<string>("p_error");
                if (!string.IsNullOrEmpty(err)) return (0, null, err);

                var newId = p.Get<int?>("p_new_id") ?? 0;
                var vNo = p.Get<string>("p_voucher_no");
                return (newId, vNo, null);
            }
            catch (Exception ex)
            {
                return (0, null, ex.Message);
            }
        }

        public async Task<(IEnumerable<JournalVoucherDto> Items, int TotalCount)> GetAllVouchersAsync(int companyId, string search, string voucherType, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_search", search);
            p.Add("p_voucher_type", voucherType);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);
            p.Add("p_page", page);
            p.Add("p_page_size", pageSize);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Voucher_GetAll", p, commandType: CommandType.StoredProcedure);
            var totalCount = await multi.ReadFirstOrDefaultAsync<int>();
            var items = await multi.ReadAsync<JournalVoucherDto>();
            return (items, totalCount);
        }

        public async Task<JournalVoucherDto> GetVoucherByIdAsync(int companyId, int id)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_voucher_id", id);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Voucher_GetById", p, commandType: CommandType.StoredProcedure);
            var voucher = await multi.ReadFirstOrDefaultAsync<JournalVoucherDto>();
            if (voucher != null)
            {
                var entries = await multi.ReadAsync<JournalVoucherEntryDto>();
                voucher.Entries = entries.ToList();
            }
            return voucher;
        }

        public async Task<IEnumerable<ChartOfAccountDto>> GetAllChartOfAccountsAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);

            return await connection.QueryAsync<ChartOfAccountDto>("sp_Bill_ChartOfAccounts_GetAll", p, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<TrialBalanceItemDto>> GetTrialBalanceAsync(int companyId)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);

            return await connection.QueryAsync<TrialBalanceItemDto>("sp_Bill_TrialBalance_Get", p, commandType: CommandType.StoredProcedure);
        }

        // ── GST & DASHBOARD ──────────────────────────────────────────────────
        public async Task<GstReportDto> GetGstSummaryAsync(int companyId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Gst_GetSummary", p, commandType: CommandType.StoredProcedure);
            var report = new GstReportDto();
            report.RateSummary = (await multi.ReadAsync<GstRateSummaryDto>()).ToList();
            report.Summary3B = (await multi.ReadFirstOrDefaultAsync<Gstr3bSummaryDto>()) ?? new Gstr3bSummaryDto();
            report.HsnSummary = (await multi.ReadAsync<HsnSummaryDto>()).ToList();
            return report;
        }

        public async Task<BillingDashboardMetricsDto> GetDashboardMetricsAsync(int companyId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);

            using var multi = await connection.QueryMultipleAsync("sp_Bill_Dashboard_GetMetrics", p, commandType: CommandType.StoredProcedure);
            var metrics = await multi.ReadFirstOrDefaultAsync<BillingDashboardMetricsDto>() ?? new BillingDashboardMetricsDto();
            metrics.TenderBreakdown = (await multi.ReadAsync<KeyValueMetricDto>()).ToList();
            metrics.TopProducts = (await multi.ReadAsync<TopProductMetricDto>()).ToList();
            return metrics;
        }

        // ── STOCK BALANCES & MOVEMENTS ───────────────────────────────────────
        public async Task<IEnumerable<BillingStockItemDto>> GetStockSummaryAsync(int companyId, int warehouseId, bool lowStockOnly)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_warehouse_id", warehouseId);
            p.Add("p_low_stock_only", lowStockOnly ? 1 : 0);

            return await connection.QueryAsync<BillingStockItemDto>("sp_Bill_Stock_GetSummary", p, commandType: CommandType.StoredProcedure);
        }

        public async Task<IEnumerable<BillingStockMovementDto>> GetStockMovementsAsync(int companyId, int productId, int warehouseId, DateTime? fromDate, DateTime? toDate)
        {
            using var connection = new MySqlConnection(_connStr);
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId);
            p.Add("p_product_id", productId);
            p.Add("p_warehouse_id", warehouseId);
            p.Add("p_from_date", fromDate);
            p.Add("p_to_date", toDate);

            return await connection.QueryAsync<BillingStockMovementDto>("sp_Bill_Stock_GetMovements", p, commandType: CommandType.StoredProcedure);
        }
    }
}
