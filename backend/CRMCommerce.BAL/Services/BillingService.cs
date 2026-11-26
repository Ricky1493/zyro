#nullable disable

using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Billing;

namespace CRMCommerce.BAL.Services
{
    public class BillingService : IBillingService
    {
        private readonly IBillingRepository _repo;

        public BillingService(IBillingRepository repo)
        {
            _repo = repo;
        }

        // ── SALES INVOICE & POS ──────────────────────────────────────────────
        public async Task<(int Id, string InvoiceNo, string Error)> SaveSalesInvoiceAsync(int companyId, SaveSalesInvoiceDto dto, int userId)
        {
            return await _repo.SaveSalesInvoiceAsync(companyId, dto, userId);
        }

        public async Task<(IEnumerable<SalesInvoiceDto> Items, int TotalCount)> GetAllSalesInvoicesAsync(int companyId, string search, string invoiceType, string paymentStatus, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            return await _repo.GetAllSalesInvoicesAsync(companyId, search, invoiceType, paymentStatus, fromDate, toDate, page, pageSize);
        }

        public async Task<SalesInvoiceDto> GetSalesInvoiceByIdAsync(int companyId, int id)
        {
            return await _repo.GetSalesInvoiceByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<SalesInvoiceDto> Items, int TotalCount)> GetCrmDealInvoicesAsync(int companyId, int? dealId, int? assignedToUserId, string search, string paymentStatus, string validationStatus, int page, int pageSize)
        {
            return await _repo.GetCrmDealInvoicesAsync(companyId, dealId, assignedToUserId, search, paymentStatus, validationStatus, page, pageSize);
        }

        public async Task<(bool Success, string Error)> SettleInvoicePaymentAsync(int companyId, int invoiceId, SettleInvoicePaymentDto dto, int userId)
        {
            return await _repo.SettleInvoicePaymentAsync(companyId, invoiceId, dto, userId);
        }

        public async Task<(bool Success, string Error)> ValidateInvoiceAsync(int companyId, int invoiceId, ValidateInvoiceDto dto, int userId)
        {
            return await _repo.ValidateInvoiceAsync(companyId, invoiceId, dto, userId);
        }

        public async Task<SalesInvoiceDto> GetPublicInvoiceByTokenAsync(string publicToken)
        {
            return await _repo.GetPublicInvoiceByTokenAsync(publicToken);
        }

        public async Task<(bool Success, string Error)> SubmitPublicInvoicePaymentAsync(string publicToken, SettleInvoicePaymentDto dto)
        {
            return await _repo.SubmitPublicInvoicePaymentAsync(publicToken, dto);
        }

        public async Task<(bool Success, string Error)> SendInvoiceAsync(int companyId, int invoiceId, SendInvoiceDto dto, int userId)
        {
            return await _repo.SendInvoiceAsync(companyId, invoiceId, dto, userId);
        }

        public async Task<(bool Success, string Error)> CancelInvoiceAsync(int companyId, int invoiceId, string reason, int userId)
        {
            return await _repo.CancelInvoiceAsync(companyId, invoiceId, reason, userId);
        }

        public async Task<(bool Success, string Error)> DeleteSalesInvoiceAsync(int companyId, int invoiceId, int userId)
        {
            return await _repo.DeleteSalesInvoiceAsync(companyId, invoiceId, userId);
        }

        public async Task<IEnumerable<InvoiceLogDto>> GetInvoiceLogsAsync(int companyId, int invoiceId)
        {
            return await _repo.GetInvoiceLogsAsync(companyId, invoiceId);
        }

        // ── PURCHASE BILLS ───────────────────────────────────────────────────
        public async Task<(int Id, string BillNo, string Error)> SavePurchaseBillAsync(int companyId, SavePurchaseBillDto dto, int userId)
        {
            return await _repo.SavePurchaseBillAsync(companyId, dto, userId);
        }

        public async Task<(IEnumerable<PurchaseBillDto> Items, int TotalCount)> GetAllPurchaseBillsAsync(int companyId, string search, string paymentStatus, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            return await _repo.GetAllPurchaseBillsAsync(companyId, search, paymentStatus, fromDate, toDate, page, pageSize);
        }

        public async Task<PurchaseBillDto> GetPurchaseBillByIdAsync(int companyId, int id)
        {
            return await _repo.GetPurchaseBillByIdAsync(companyId, id);
        }

        // ── PARTIES ──────────────────────────────────────────────────────────
        public async Task<(int Id, string Error)> SaveCustomerAsync(int companyId, int id, CustomerDto dto, int userId)
        {
            return await _repo.SaveCustomerAsync(companyId, id, dto, userId);
        }

        public async Task<(IEnumerable<CustomerDto> Items, int TotalCount)> GetAllCustomersAsync(int companyId, string search, int page, int pageSize)
        {
            return await _repo.GetAllCustomersAsync(companyId, search, page, pageSize);
        }

        public async Task<(int Id, string Error)> SaveSupplierAsync(int companyId, int id, SupplierDto dto, int userId)
        {
            return await _repo.SaveSupplierAsync(companyId, id, dto, userId);
        }

        public async Task<(IEnumerable<SupplierDto> Items, int TotalCount)> GetAllSuppliersAsync(int companyId, string search, int page, int pageSize)
        {
            return await _repo.GetAllSuppliersAsync(companyId, search, page, pageSize);
        }

        public async Task<IEnumerable<PartyLedgerItemDto>> GetPartyLedgerAsync(int companyId, string partyType, int partyId, DateTime? fromDate, DateTime? toDate)
        {
            return await _repo.GetPartyLedgerAsync(companyId, partyType, partyId, fromDate, toDate);
        }

        // ── DOUBLE-ENTRY ACCOUNTING ──────────────────────────────────────────
        public async Task<(int Id, string VoucherNo, string Error)> SaveJournalVoucherAsync(int companyId, SaveJournalVoucherDto dto, int userId)
        {
            return await _repo.SaveJournalVoucherAsync(companyId, dto, userId);
        }

        public async Task<(IEnumerable<JournalVoucherDto> Items, int TotalCount)> GetAllVouchersAsync(int companyId, string search, string voucherType, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            return await _repo.GetAllVouchersAsync(companyId, search, voucherType, fromDate, toDate, page, pageSize);
        }

        public async Task<JournalVoucherDto> GetVoucherByIdAsync(int companyId, int id)
        {
            return await _repo.GetVoucherByIdAsync(companyId, id);
        }

        public async Task<IEnumerable<ChartOfAccountDto>> GetAllChartOfAccountsAsync(int companyId)
        {
            return await _repo.GetAllChartOfAccountsAsync(companyId);
        }

        public async Task<IEnumerable<TrialBalanceItemDto>> GetTrialBalanceAsync(int companyId)
        {
            return await _repo.GetTrialBalanceAsync(companyId);
        }

        // ── GST & DASHBOARD ──────────────────────────────────────────────────
        public async Task<GstReportDto> GetGstSummaryAsync(int companyId, DateTime? fromDate, DateTime? toDate)
        {
            return await _repo.GetGstSummaryAsync(companyId, fromDate, toDate);
        }

        public async Task<BillingDashboardMetricsDto> GetDashboardMetricsAsync(int companyId, DateTime? fromDate, DateTime? toDate)
        {
            return await _repo.GetDashboardMetricsAsync(companyId, fromDate, toDate);
        }

        // ── STOCK BALANCES & MOVEMENTS ───────────────────────────────────────
        public async Task<IEnumerable<BillingStockItemDto>> GetStockSummaryAsync(int companyId, int warehouseId, bool lowStockOnly)
        {
            return await _repo.GetStockSummaryAsync(companyId, warehouseId, lowStockOnly);
        }

        public async Task<IEnumerable<BillingStockMovementDto>> GetStockMovementsAsync(int companyId, int productId, int warehouseId, DateTime? fromDate, DateTime? toDate)
        {
            return await _repo.GetStockMovementsAsync(companyId, productId, warehouseId, fromDate, toDate);
        }
    }
}
