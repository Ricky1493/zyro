#nullable disable

using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs.Billing;

namespace CRMCommerce.DAL.Interfaces
{
    public interface IBillingRepository
    {
        // Sales Invoices & POS
        Task<(int Id, string InvoiceNo, string Error)> SaveSalesInvoiceAsync(int companyId, SaveSalesInvoiceDto dto, int userId);
        Task<(IEnumerable<SalesInvoiceDto> Items, int TotalCount)> GetAllSalesInvoicesAsync(int companyId, string search, string invoiceType, string paymentStatus, DateTime? fromDate, DateTime? toDate, int page, int pageSize);
        Task<SalesInvoiceDto> GetSalesInvoiceByIdAsync(int companyId, int id);
        Task<(IEnumerable<SalesInvoiceDto> Items, int TotalCount)> GetCrmDealInvoicesAsync(int companyId, int? dealId, int? assignedToUserId, string search, string paymentStatus, string validationStatus, int page, int pageSize);
        Task<(bool Success, string Error)> SettleInvoicePaymentAsync(int companyId, int invoiceId, SettleInvoicePaymentDto dto, int userId);
        Task<(bool Success, string Error)> ValidateInvoiceAsync(int companyId, int invoiceId, ValidateInvoiceDto dto, int userId);
        Task<SalesInvoiceDto> GetPublicInvoiceByTokenAsync(string publicToken);
        Task<(bool Success, string Error)> SubmitPublicInvoicePaymentAsync(string publicToken, SettleInvoicePaymentDto dto);
        Task<(bool Success, string Error)> SendInvoiceAsync(int companyId, int invoiceId, SendInvoiceDto dto, int userId);
        Task<(bool Success, string Error)> CancelInvoiceAsync(int companyId, int invoiceId, string reason, int userId);
        Task<(bool Success, string Error)> DeleteSalesInvoiceAsync(int companyId, int invoiceId, int userId);
        Task<IEnumerable<InvoiceLogDto>> GetInvoiceLogsAsync(int companyId, int invoiceId);

        // Purchase Bills
        Task<(int Id, string BillNo, string Error)> SavePurchaseBillAsync(int companyId, SavePurchaseBillDto dto, int userId);
        Task<(IEnumerable<PurchaseBillDto> Items, int TotalCount)> GetAllPurchaseBillsAsync(int companyId, string search, string paymentStatus, DateTime? fromDate, DateTime? toDate, int page, int pageSize);
        Task<PurchaseBillDto> GetPurchaseBillByIdAsync(int companyId, int id);

        // Parties
        Task<(int Id, string Error)> SaveCustomerAsync(int companyId, int id, CustomerDto dto, int userId);
        Task<(IEnumerable<CustomerDto> Items, int TotalCount)> GetAllCustomersAsync(int companyId, string search, int page, int pageSize);
        Task<(int Id, string Error)> SaveSupplierAsync(int companyId, int id, SupplierDto dto, int userId);
        Task<(IEnumerable<SupplierDto> Items, int TotalCount)> GetAllSuppliersAsync(int companyId, string search, int page, int pageSize);
        Task<IEnumerable<PartyLedgerItemDto>> GetPartyLedgerAsync(int companyId, string partyType, int partyId, DateTime? fromDate, DateTime? toDate);

        // Double-Entry Accounting
        Task<(int Id, string VoucherNo, string Error)> SaveJournalVoucherAsync(int companyId, SaveJournalVoucherDto dto, int userId);
        Task<(IEnumerable<JournalVoucherDto> Items, int TotalCount)> GetAllVouchersAsync(int companyId, string search, string voucherType, DateTime? fromDate, DateTime? toDate, int page, int pageSize);
        Task<JournalVoucherDto> GetVoucherByIdAsync(int companyId, int id);
        Task<IEnumerable<ChartOfAccountDto>> GetAllChartOfAccountsAsync(int companyId);
        Task<IEnumerable<TrialBalanceItemDto>> GetTrialBalanceAsync(int companyId);

        // GST & Dashboard
        Task<GstReportDto> GetGstSummaryAsync(int companyId, DateTime? fromDate, DateTime? toDate);
        Task<BillingDashboardMetricsDto> GetDashboardMetricsAsync(int companyId, DateTime? fromDate, DateTime? toDate);

        // Stock Balances & Movements
        Task<IEnumerable<BillingStockItemDto>> GetStockSummaryAsync(int companyId, int warehouseId, bool lowStockOnly);
        Task<IEnumerable<BillingStockMovementDto>> GetStockMovementsAsync(int companyId, int productId, int warehouseId, DateTime? fromDate, DateTime? toDate);
    }
}
