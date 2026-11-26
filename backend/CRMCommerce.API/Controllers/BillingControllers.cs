#nullable disable

using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.Billing;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/companies/{companyId:int}/billing")]
    [Route("api/billing/{companyId:int}")]
    [Authorize(Roles = AppConstants.AllCompanyRoles)]
    public class BillingControllers : ControllerBase
    {
        private readonly IBillingService _svc;

        public BillingControllers(IBillingService svc)
        {
            _svc = svc;
        }

        private int GetUserId() => int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier) ?? "0");

        private bool IsManagerOrAdmin()
        {
            var role = User.FindFirstValue(ClaimTypes.Role) ?? User.FindFirstValue("role") ?? "";
            return role.Equals("Company Admin", StringComparison.OrdinalIgnoreCase)
                || role.Equals("Super Admin", StringComparison.OrdinalIgnoreCase)
                || role.Equals("Sales Manager", StringComparison.OrdinalIgnoreCase)
                || role.Equals("Field Sales Manager", StringComparison.OrdinalIgnoreCase);
        }

        // ── DASHBOARD ────────────────────────────────────────────────────────
        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboardMetrics(int companyId, [FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null)
        {
            var data = await _svc.GetDashboardMetricsAsync(companyId, fromDate, toDate);
            return Ok(ApiResponse<BillingDashboardMetricsDto>.Ok(data));
        }

        // ── SALES INVOICES & POS ──────────────────────────────────────────────
        [HttpGet("sales")]
        public async Task<IActionResult> GetAllSalesInvoices(
            int companyId,
            [FromQuery] string search = "",
            [FromQuery] string invoiceType = "",
            [FromQuery] string paymentStatus = "",
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            var (items, totalCount) = await _svc.GetAllSalesInvoicesAsync(companyId, search, invoiceType, paymentStatus, fromDate, toDate, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpGet("sales/{id:int}")]
        public async Task<IActionResult> GetSalesInvoiceById(int companyId, int id)
        {
            var invoice = await _svc.GetSalesInvoiceByIdAsync(companyId, id);
            if (invoice == null) return NotFound(ApiResponse<string>.Fail("Sales invoice not found."));
            return Ok(ApiResponse<SalesInvoiceDto>.Ok(invoice));
        }

        [HttpPost("sales")]
        public async Task<IActionResult> CreateSalesInvoice(int companyId, [FromBody] SaveSalesInvoiceDto dto)
        {
            dto.InvoiceType ??= "Tax Invoice";
            var (newId, invNo, err) = await _svc.SaveSalesInvoiceAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            var created = await _svc.GetSalesInvoiceByIdAsync(companyId, newId);
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId, invoiceNo = invNo, publicToken = created?.PublicToken, status = created?.Status }, "Tax invoice saved successfully."));
        }

        [HttpPut("sales/{id:int}")]
        public async Task<IActionResult> UpdateSalesInvoice(int companyId, int id, [FromBody] SaveSalesInvoiceDto dto)
        {
            dto.Id = id;
            dto.InvoiceType ??= "Tax Invoice";
            var (savedId, invNo, err) = await _svc.SaveSalesInvoiceAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            var updated = await _svc.GetSalesInvoiceByIdAsync(companyId, savedId);
            return Ok(ApiResponse<dynamic>.Ok(new { id = savedId, invoiceNo = invNo, publicToken = updated?.PublicToken, status = updated?.Status }, "Tax invoice updated successfully."));
        }

        [HttpPost("sales/{id:int}/send")]
        public async Task<IActionResult> SendInvoice(int companyId, int id, [FromBody] SendInvoiceDto dto)
        {
            var (ok, err) = await _svc.SendInvoiceAsync(companyId, id, dto ?? new SendInvoiceDto(), GetUserId());
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Invoice marked as sent."));
        }

        [HttpPost("sales/{id:int}/cancel")]
        public async Task<IActionResult> CancelInvoice(int companyId, int id, [FromBody] CancelInvoiceDto dto)
        {
            var (ok, err) = await _svc.CancelInvoiceAsync(companyId, id, dto?.Reason, GetUserId());
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Invoice cancelled successfully."));
        }

        [HttpDelete("sales/{id:int}")]
        public async Task<IActionResult> DeleteSalesInvoice(int companyId, int id)
        {
            var (ok, err) = await _svc.DeleteSalesInvoiceAsync(companyId, id, GetUserId());
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Invoice deleted successfully."));
        }

        [HttpGet("sales/{id:int}/logs")]
        public async Task<IActionResult> GetInvoiceLogs(int companyId, int id)
        {
            var logs = await _svc.GetInvoiceLogsAsync(companyId, id);
            return Ok(ApiResponse<dynamic>.Ok(logs));
        }

        [HttpGet("crm-invoices")]
        public async Task<IActionResult> GetCrmDealInvoices(
            int companyId,
            [FromQuery] int? dealId = null,
            [FromQuery] string search = "",
            [FromQuery] string paymentStatus = "",
            [FromQuery] string validationStatus = "",
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            int? assignedTo = IsManagerOrAdmin() ? null : GetUserId();
            var (items, totalCount) = await _svc.GetCrmDealInvoicesAsync(companyId, dealId, assignedTo, search, paymentStatus, validationStatus, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpPost("sales/{id:int}/settle")]
        public async Task<IActionResult> SettleInvoicePayment(int companyId, int id, [FromBody] SettleInvoicePaymentDto dto)
        {
            var (ok, err) = await _svc.SettleInvoicePaymentAsync(companyId, id, dto, GetUserId());
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Payment recorded and queued for accounts verification."));
        }

        [HttpPatch("sales/{id:int}/validate")]
        public async Task<IActionResult> ValidateInvoice(int companyId, int id, [FromBody] ValidateInvoiceDto dto)
        {
            var (ok, err) = await _svc.ValidateInvoiceAsync(companyId, id, dto, GetUserId());
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok($"Invoice validation updated to {dto.ValidationStatus}."));
        }

        [HttpPost("pos/sale")]
        public async Task<IActionResult> CreatePosSale(int companyId, [FromBody] SaveSalesInvoiceDto dto)
        {
            dto.InvoiceType = "Retail POS";
            var (newId, invNo, err) = await _svc.SaveSalesInvoiceAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId, invoiceNo = invNo }, "POS sale recorded successfully."));
        }

        // ── PURCHASE BILLS ───────────────────────────────────────────────────
        [HttpGet("purchases")]
        public async Task<IActionResult> GetAllPurchaseBills(
            int companyId,
            [FromQuery] string search = "",
            [FromQuery] string paymentStatus = "",
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            var (items, totalCount) = await _svc.GetAllPurchaseBillsAsync(companyId, search, paymentStatus, fromDate, toDate, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpPost("purchases")]
        public async Task<IActionResult> CreatePurchaseBill(int companyId, [FromBody] SavePurchaseBillDto dto)
        {
            var (newId, billNo, err) = await _svc.SavePurchaseBillAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId, billNo }, "Purchase bill recorded successfully."));
        }

        [HttpGet("purchases/{id:int}")]
        public async Task<IActionResult> GetPurchaseBillById(int companyId, int id)
        {
            var bill = await _svc.GetPurchaseBillByIdAsync(companyId, id);
            if (bill == null) return NotFound(ApiResponse<string>.Fail("Purchase bill not found."));
            return Ok(ApiResponse<PurchaseBillDto>.Ok(bill));
        }

        // ── PARTIES (CUSTOMERS & SUPPLIERS) ──────────────────────────────────
        [HttpGet("customers")]
        public async Task<IActionResult> GetAllCustomers(int companyId, [FromQuery] string search = "", [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        {
            var (items, totalCount) = await _svc.GetAllCustomersAsync(companyId, search, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpPost("customers")]
        public async Task<IActionResult> SaveCustomer(int companyId, [FromBody] CustomerDto dto)
        {
            var (newId, err) = await _svc.SaveCustomerAsync(companyId, dto.Id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId }, "Customer saved successfully."));
        }

        [HttpGet("suppliers")]
        public async Task<IActionResult> GetAllSuppliers(int companyId, [FromQuery] string search = "", [FromQuery] int page = 1, [FromQuery] int pageSize = 50)
        {
            var (items, totalCount) = await _svc.GetAllSuppliersAsync(companyId, search, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpPost("suppliers")]
        public async Task<IActionResult> SaveSupplier(int companyId, [FromBody] SupplierDto dto)
        {
            var (newId, err) = await _svc.SaveSupplierAsync(companyId, dto.Id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId }, "Supplier saved successfully."));
        }

        [HttpGet("parties/ledger")]
        public async Task<IActionResult> GetPartyLedger(
            int companyId,
            [FromQuery] string partyType,
            [FromQuery] int partyId,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            var items = await _svc.GetPartyLedgerAsync(companyId, partyType, partyId, fromDate, toDate);
            return Ok(ApiResponse<IEnumerable<PartyLedgerItemDto>>.Ok(items));
        }

        // ── DOUBLE-ENTRY ACCOUNTING ──────────────────────────────────────────
        [HttpGet("vouchers")]
        public async Task<IActionResult> GetAllVouchers(
            int companyId,
            [FromQuery] string search = "",
            [FromQuery] string voucherType = "",
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            var (items, totalCount) = await _svc.GetAllVouchersAsync(companyId, search, voucherType, fromDate, toDate, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount, page, pageSize }));
        }

        [HttpGet("vouchers/{id:int}")]
        public async Task<IActionResult> GetVoucherById(int companyId, int id)
        {
            var voucher = await _svc.GetVoucherByIdAsync(companyId, id);
            if (voucher == null) return NotFound(ApiResponse<string>.Fail("Voucher not found."));
            return Ok(ApiResponse<JournalVoucherDto>.Ok(voucher));
        }

        [HttpPost("vouchers")]
        public async Task<IActionResult> CreateJournalVoucher(int companyId, [FromBody] SaveJournalVoucherDto dto)
        {
            var (newId, voucherNo, err) = await _svc.SaveJournalVoucherAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId, voucherNo }, "Journal voucher posted successfully."));
        }

        [HttpGet("chart-of-accounts")]
        public async Task<IActionResult> GetAllChartOfAccounts(int companyId)
        {
            var accounts = await _svc.GetAllChartOfAccountsAsync(companyId);
            return Ok(ApiResponse<IEnumerable<ChartOfAccountDto>>.Ok(accounts));
        }

        [HttpGet("trial-balance")]
        public async Task<IActionResult> GetTrialBalance(int companyId)
        {
            var rows = await _svc.GetTrialBalanceAsync(companyId);
            return Ok(ApiResponse<IEnumerable<TrialBalanceItemDto>>.Ok(rows));
        }

        // ── GST REPORTS ──────────────────────────────────────────────────────
        [HttpGet("gst/summary")]
        public async Task<IActionResult> GetGstSummary(int companyId, [FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null)
        {
            var report = await _svc.GetGstSummaryAsync(companyId, fromDate, toDate);
            return Ok(ApiResponse<GstReportDto>.Ok(report));
        }

        // ── STOCK BALANCES & MOVEMENTS ───────────────────────────────────────
        [HttpGet("stock")]
        public async Task<IActionResult> GetStockSummary(int companyId, [FromQuery] int warehouseId = 0, [FromQuery] bool lowStockOnly = false)
        {
            var items = await _svc.GetStockSummaryAsync(companyId, warehouseId, lowStockOnly);
            return Ok(ApiResponse<IEnumerable<BillingStockItemDto>>.Ok(items));
        }

        [HttpGet("stock/movements")]
        public async Task<IActionResult> GetStockMovements(
            int companyId,
            [FromQuery] int productId = 0,
            [FromQuery] int warehouseId = 0,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            var items = await _svc.GetStockMovementsAsync(companyId, productId, warehouseId, fromDate, toDate);
            return Ok(ApiResponse<IEnumerable<BillingStockMovementDto>>.Ok(items));
        }
    }

    [ApiController]
    [Route("api/public/invoices")]
    [AllowAnonymous]
    public class PublicInvoicesController : ControllerBase
    {
        private readonly IBillingService _svc;
        public PublicInvoicesController(IBillingService svc) => _svc = svc;

        [HttpGet("{publicToken}")]
        public async Task<IActionResult> GetPublicInvoice(string publicToken)
        {
            var inv = await _svc.GetPublicInvoiceByTokenAsync(publicToken);
            if (inv == null) return NotFound(ApiResponse<string>.Fail("Invoice link not found."));
            return Ok(ApiResponse<SalesInvoiceDto>.Ok(inv));
        }

        [HttpPost("{publicToken}/pay")]
        public async Task<IActionResult> SubmitPublicPayment(string publicToken, [FromBody] SettleInvoicePaymentDto dto)
        {
            var (ok, err) = await _svc.SubmitPublicInvoicePaymentAsync(publicToken, dto);
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Payment submitted successfully. Pending Billing/Accounts verification."));
        }
    }
}
