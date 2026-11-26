#nullable disable

using System;
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs.Billing
{
    // ── SALES INVOICE & POS ──────────────────────────────────────────────────
    public class SalesInvoiceItemDto
    {
        public int? ProductId { get; set; }
        public string ItemName { get; set; }
        public string Sku { get; set; }
        public string Barcode { get; set; }
        public string HsnCode { get; set; }
        public decimal Quantity { get; set; }
        public string Unit { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal DiscountPercent { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal TaxableValue { get; set; }
        public decimal GstRate { get; set; }
        public decimal CgstRate { get; set; }
        public decimal CgstAmount { get; set; }
        public decimal SgstRate { get; set; }
        public decimal SgstAmount { get; set; }
        public decimal IgstRate { get; set; }
        public decimal IgstAmount { get; set; }
        public decimal CessAmount { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class SaveSalesInvoiceDto
    {
        public int Id { get; set; }
        public int WarehouseId { get; set; }
        public string Status { get; set; } // 'Draft' | 'Posted'
        public bool IsDraft { get; set; }
        public int CustomerId { get; set; }
        public string CustomerName { get; set; }
        public string CustomerMobile { get; set; }
        public string CustomerGstin { get; set; }
        public string InvoiceType { get; set; } = "Tax Invoice"; // 'Tax Invoice', 'Retail POS', 'Bill of Supply'
        public DateTime InvoiceDate { get; set; } = DateTime.Today;
        public DateTime DueDate { get; set; } = DateTime.Today;
        public string PlaceOfSupply { get; set; }
        public decimal TotalTaxableAmount { get; set; }
        public decimal TotalCgst { get; set; }
        public decimal TotalSgst { get; set; }
        public decimal TotalIgst { get; set; }
        public decimal TotalCess { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal RoundOff { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }
        public string PaymentMethod { get; set; } = "Cash"; // 'Cash', 'UPI', 'Card', 'Credit Limit', 'Due'
        public string Remarks { get; set; }
        public int PosShiftId { get; set; }
        public int? DealId { get; set; }
        public int? QuoteId { get; set; }
        public int? LeadId { get; set; }
        public int? AssignedTo { get; set; }
        public string TransactionNumber { get; set; }
        public bool UseCreditLimit { get; set; }
        public bool ClientApprovedCredit { get; set; }
        public List<SalesInvoiceItemDto> Items { get; set; } = new();
    }

    public class InvoicePaymentDto
    {
        public int Id { get; set; }
        public int InvoiceId { get; set; }
        public decimal Amount { get; set; }
        public string PaymentMode { get; set; }
        public string TransactionNumber { get; set; }
        public bool UsedCreditLimit { get; set; }
        public string SubmittedByType { get; set; }
        public int? SubmittedById { get; set; }
        public string ValidationStatus { get; set; }
        public int? ValidatedBy { get; set; }
        public DateTime? ValidatedAt { get; set; }
        public string Remarks { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class SettleInvoicePaymentDto
    {
        public decimal Amount { get; set; }
        public string PaymentMode { get; set; } = "UPI";
        public string TransactionNumber { get; set; }
        public bool UseCreditLimit { get; set; }
        public bool ClientApprovedCredit { get; set; }
        public string Remarks { get; set; }
        public string SubmittedByType { get; set; } = "CRM";
    }

    public class ValidateInvoiceDto
    {
        public string ValidationStatus { get; set; } = "Verified"; // 'Verified' | 'Rejected'
        public string Remarks { get; set; }
    }

    public class InvoiceLogDto
    {
        public int Id { get; set; }
        public int InvoiceId { get; set; }
        public string ActionType { get; set; }
        public string Description { get; set; }
        public string ActorType { get; set; }
        public string ActorName { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class SendInvoiceDto
    {
        public string Channel { get; set; } = "Email"; // 'Email' | 'WhatsApp' | 'Link'
        public string Recipient { get; set; }
    }

    public class CancelInvoiceDto
    {
        public string Reason { get; set; }
    }

    public class SalesInvoiceDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int WarehouseId { get; set; }
        public string WarehouseName { get; set; }
        public string InvoiceNo { get; set; }
        public int CustomerId { get; set; }
        public string CustomerName { get; set; }
        public string CustomerMobile { get; set; }
        public string CustomerEmail { get; set; }
        public string CustomerGstin { get; set; }
        public string InvoiceType { get; set; }
        public DateTime InvoiceDate { get; set; }
        public DateTime DueDate { get; set; }
        public string PlaceOfSupply { get; set; }
        public decimal TotalTaxableAmount { get; set; }
        public decimal TotalCgst { get; set; }
        public decimal TotalSgst { get; set; }
        public decimal TotalIgst { get; set; }
        public decimal TotalCess { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal RoundOff { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal BalanceAmount { get; set; }
        public string PaymentStatus { get; set; }
        public string PaymentMethod { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
        public string BillingAddress { get; set; }
        public string ShippingAddress { get; set; }
        public string City { get; set; }
        public string StateCode { get; set; }
        public int ItemsCount { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? DealId { get; set; }
        public string DealName { get; set; }
        public string DealCode { get; set; }
        public int? QuoteId { get; set; }
        public int? LeadId { get; set; }
        public int? AssignedTo { get; set; }
        public string AssignedToName { get; set; }
        public string TransactionNumber { get; set; }
        public string PublicToken { get; set; }
        public decimal CreditLimitUsed { get; set; }
        public decimal CustomerCreditLimit { get; set; }
        public decimal CustomerCreditUsed { get; set; }
        public string ValidationStatus { get; set; }
        public int? ValidatedBy { get; set; }
        public string ValidatedByName { get; set; }
        public DateTime? ValidatedAt { get; set; }
        public string ValidationRemarks { get; set; }
        public List<SalesInvoiceItemDto> Items { get; set; } = new();
        public List<InvoicePaymentDto> Payments { get; set; } = new();
        public List<InvoiceLogDto> Logs { get; set; } = new();
    }

    // ── PURCHASE BILLS ───────────────────────────────────────────────────────
    public class PurchaseBillItemDto
    {
        public int? ProductId { get; set; }
        public string ItemName { get; set; }
        public string HsnCode { get; set; }
        public decimal Quantity { get; set; }
        public string Unit { get; set; }
        public decimal PurchaseRate { get; set; }
        public decimal TaxableValue { get; set; }
        public decimal GstRate { get; set; }
        public decimal CgstRate { get; set; }
        public decimal CgstAmount { get; set; }
        public decimal SgstRate { get; set; }
        public decimal SgstAmount { get; set; }
        public decimal IgstRate { get; set; }
        public decimal IgstAmount { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class SavePurchaseBillDto
    {
        public int WarehouseId { get; set; }
        public int SupplierId { get; set; }
        public string SupplierName { get; set; }
        public string SupplierBillNo { get; set; }
        public DateTime BillDate { get; set; } = DateTime.Today;
        public DateTime DueDate { get; set; } = DateTime.Today;
        public decimal TotalTaxableAmount { get; set; }
        public decimal TotalCgst { get; set; }
        public decimal TotalSgst { get; set; }
        public decimal TotalIgst { get; set; }
        public decimal RoundOff { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }
        public string PaymentMethod { get; set; } = "Cash";
        public string Remarks { get; set; }
        public List<PurchaseBillItemDto> Items { get; set; } = new();
    }

    public class PurchaseBillDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int WarehouseId { get; set; }
        public string WarehouseName { get; set; }
        public string BillNo { get; set; }
        public string SupplierBillNo { get; set; }
        public int SupplierId { get; set; }
        public string SupplierName { get; set; }
        public DateTime BillDate { get; set; }
        public DateTime DueDate { get; set; }
        public decimal TotalTaxableAmount { get; set; }
        public decimal TotalCgst { get; set; }
        public decimal TotalSgst { get; set; }
        public decimal TotalIgst { get; set; }
        public decimal RoundOff { get; set; }
        public decimal GrandTotal { get; set; }
        public decimal PaidAmount { get; set; }
        public decimal BalanceAmount { get; set; }
        public string PaymentStatus { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
        public string SupplierGstin { get; set; }
        public string SupplierMobile { get; set; }
        public string BillingAddress { get; set; }
        public string City { get; set; }
        public string StateCode { get; set; }
        public string PaymentMethod { get; set; }
        public int ItemsCount { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<PurchaseBillItemDto> Items { get; set; } = new();
    }

    // ── PARTIES (CUSTOMERS & SUPPLIERS) ──────────────────────────────────────
    public class CustomerDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string CustomerCode { get; set; }
        public string CustomerName { get; set; }
        public string CustomerType { get; set; } = "Retail";
        public string Mobile { get; set; }
        public string Email { get; set; }
        public string Gstin { get; set; }
        public string Pan { get; set; }
        public string BillingAddress { get; set; }
        public string ShippingAddress { get; set; }
        public string City { get; set; }
        public string StateCode { get; set; }
        public decimal CreditLimit { get; set; }
        public int CreditDays { get; set; }
        public decimal OpeningBalance { get; set; }
        public decimal CurrentBalance { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class SupplierDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string SupplierCode { get; set; }
        public string SupplierName { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string Email { get; set; }
        public string Gstin { get; set; }
        public string Pan { get; set; }
        public string Address { get; set; }
        public string City { get; set; }
        public string StateCode { get; set; }
        public string BankName { get; set; }
        public string AccountNo { get; set; }
        public string Ifsc { get; set; }
        public int PaymentTermsDays { get; set; }
        public decimal OpeningBalance { get; set; }
        public decimal CurrentBalance { get; set; }
        public bool IsActive { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class PartyLedgerItemDto
    {
        public string TxnType { get; set; }
        public int RefId { get; set; }
        public string RefNo { get; set; }
        public DateTime TxnDate { get; set; }
        public string Particulars { get; set; }
        public decimal DebitAmount { get; set; }
        public decimal CreditAmount { get; set; }
        public decimal DueAmount { get; set; }
        public string PaymentStatus { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    // ── DOUBLE-ENTRY ACCOUNTING ──────────────────────────────────────────────
    public class JournalVoucherEntryDto
    {
        public int Id { get; set; }
        public int VoucherId { get; set; }
        public int AccountId { get; set; }
        public string AccountCode { get; set; }
        public string AccountName { get; set; }
        public string GroupName { get; set; }
        public decimal DebitAmount { get; set; }
        public decimal CreditAmount { get; set; }
        public string EntryNarration { get; set; }
    }

    public class SaveJournalVoucherDto
    {
        public DateTime VoucherDate { get; set; } = DateTime.Today;
        public string Narration { get; set; }
        public List<JournalVoucherEntryDto> Entries { get; set; } = new();
    }

    public class JournalVoucherDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string VoucherNo { get; set; }
        public string VoucherType { get; set; }
        public DateTime VoucherDate { get; set; }
        public string ReferenceType { get; set; }
        public int ReferenceId { get; set; }
        public string Narration { get; set; }
        public decimal TotalAmount { get; set; }
        public bool IsPosted { get; set; }
        public int EntriesCount { get; set; }
        public DateTime CreatedAt { get; set; }
        public List<JournalVoucherEntryDto> Entries { get; set; } = new();
    }

    public class ChartOfAccountDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string AccountCode { get; set; }
        public string AccountName { get; set; }
        public string AccountType { get; set; }
        public int? ParentId { get; set; }
        public int GroupId { get; set; }
        public string GroupName { get; set; }
        public string Classification { get; set; }
        public decimal OpeningDebit { get; set; }
        public decimal OpeningCredit { get; set; }
        public decimal CurrentDebit { get; set; }
        public decimal CurrentCredit { get; set; }
        public bool IsReconciled { get; set; }
        public bool IsSystem { get; set; }
        public bool IsActive { get; set; }
    }

    public class TrialBalanceItemDto
    {
        public int Id { get; set; }
        public string AccountCode { get; set; }
        public string AccountName { get; set; }
        public string AccountType { get; set; }
        public string GroupName { get; set; }
        public string Classification { get; set; }
        public decimal TotalDebit { get; set; }
        public decimal TotalCredit { get; set; }
        public decimal NetDebit { get; set; }
        public decimal NetCredit { get; set; }
    }

    // ── GST & DASHBOARD ──────────────────────────────────────────────────────
    public class GstRateSummaryDto
    {
        public decimal GstRate { get; set; }
        public decimal TaxableValue { get; set; }
        public decimal CgstAmount { get; set; }
        public decimal SgstAmount { get; set; }
        public decimal IgstAmount { get; set; }
        public decimal CessAmount { get; set; }
        public decimal TotalAmount { get; set; }
        public int InvoiceCount { get; set; }
    }

    public class Gstr3bSummaryDto
    {
        public decimal OutwardTaxable { get; set; }
        public decimal OutwardTax { get; set; }
        public decimal InwardTaxable { get; set; }
        public decimal EligibleItc { get; set; }
        public decimal NetTaxPayable => Math.Max(0, OutwardTax - EligibleItc);
    }

    public class HsnSummaryDto
    {
        public string HsnCode { get; set; }
        public string Unit { get; set; }
        public decimal TotalQty { get; set; }
        public decimal TaxableValue { get; set; }
        public decimal GstRate { get; set; }
        public decimal CgstAmount { get; set; }
        public decimal SgstAmount { get; set; }
        public decimal IgstAmount { get; set; }
        public decimal TotalAmount { get; set; }
    }

    public class GstReportDto
    {
        public List<GstRateSummaryDto> RateSummary { get; set; } = new();
        public Gstr3bSummaryDto Summary3B { get; set; } = new();
        public List<HsnSummaryDto> HsnSummary { get; set; } = new();
    }

    public class KeyValueMetricDto
    {
        public string Label { get; set; }
        public decimal Value { get; set; }
    }

    public class TopProductMetricDto
    {
        public int ProductId { get; set; }
        public string ItemName { get; set; }
        public decimal TotalSoldQty { get; set; }
        public decimal TotalSoldValue { get; set; }
    }

    public class BillingDashboardMetricsDto
    {
        public decimal TotalRevenue { get; set; }
        public decimal TotalCollected { get; set; }
        public decimal TotalReceivable { get; set; }
        public int TotalInvoices { get; set; }
        public decimal TotalPayable { get; set; }
        public decimal TodaySales { get; set; }
        public List<KeyValueMetricDto> TenderBreakdown { get; set; } = new();
        public List<TopProductMetricDto> TopProducts { get; set; } = new();
    }

    // ── LIVE STOCK ───────────────────────────────────────────────────────────
    public class BillingStockItemDto
    {
        public int ProductId { get; set; }
        public string ProductName { get; set; }
        public string Sku { get; set; }
        public string Barcode { get; set; }
        public string HsnCode { get; set; }
        public string Unit { get; set; }
        public decimal PurchasePrice { get; set; }
        public decimal SellingPrice { get; set; }
        public decimal Mrp { get; set; }
        public decimal MinSellingPrice { get; set; }
        public decimal GstRate { get; set; }
        public string WarehouseName { get; set; }
        public int? WarehouseId { get; set; }
        public decimal AvailableQty { get; set; }
        public decimal ReservedQty { get; set; }
        public decimal ValuationAmount { get; set; }
        public bool IsLowStock { get; set; }
    }

    public class BillingStockMovementDto
    {
        public int Id { get; set; }
        public DateTime TransactionDate { get; set; }
        public int WarehouseId { get; set; }
        public string WarehouseName { get; set; }
        public int ProductId { get; set; }
        public string ProductName { get; set; }
        public string Sku { get; set; }
        public string TransactionType { get; set; }
        public string ReferenceNumber { get; set; }
        public decimal InQty { get; set; }
        public decimal OutQty { get; set; }
        public decimal BalanceQty { get; set; }
        public decimal Rate { get; set; }
        public string Remarks { get; set; }
        public DateTime CreatedAt { get; set; }
    }
}
