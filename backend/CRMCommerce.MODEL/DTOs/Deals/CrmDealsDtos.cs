using System.ComponentModel.DataAnnotations;

namespace CRMCommerce.MODEL.DTOs.Deals
{
    public class PipelineDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string PipelineName { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool IsDefault { get; set; }
        public bool IsActive { get; set; } = true;
        public List<PipelineStageDto> Stages { get; set; } = new();
    }

    public class PipelineStageDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int PipelineId { get; set; }
        public string StageName { get; set; } = string.Empty;
        public int WinProbability { get; set; } = 10;
        public int DisplayOrder { get; set; } = 1;
        public string StageColor { get; set; } = "#2563EB";
        public bool IsWon { get; set; }
        public bool IsLost { get; set; }
    }

    public class SavePipelineRequest
    {
        [Required]
        public string PipelineName { get; set; } = string.Empty;
        public string? Description { get; set; }
        public bool IsDefault { get; set; }
        public List<SavePipelineStageRequest> Stages { get; set; } = new();
    }

    public class SavePipelineStageRequest
    {
        public int Id { get; set; }
        [Required]
        public string StageName { get; set; } = string.Empty;
        public int WinProbability { get; set; } = 10;
        public int DisplayOrder { get; set; } = 1;
        public string StageColor { get; set; } = "#2563EB";
        public bool IsWon { get; set; }
        public bool IsLost { get; set; }
    }

    public class DealDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string DealCode { get; set; } = string.Empty;
        public string DealName { get; set; } = string.Empty;
        public int CustomerId { get; set; }
        public string? CustomerName { get; set; }
        public string? CustomerMobile { get; set; }
        public string? CustomerEmail { get; set; }
        public int? ContactId { get; set; }
        public string? ContactName { get; set; }
        public string? ContactMobile { get; set; }
        public string? ContactEmail { get; set; }
        public int PipelineId { get; set; }
        public string? PipelineName { get; set; }
        public int StageId { get; set; }
        public string? StageName { get; set; }
        public string? StageColor { get; set; }
        public decimal DealValue { get; set; }
        public int WinProbability { get; set; }
        public decimal WeightedValue { get; set; }
        public DateTime ExpectedCloseDate { get; set; }
        public int DealOwnerId { get; set; }
        public string? DealOwnerName { get; set; }
        public string LeadSourceId { get; set; } = "Manual";
        public int? LeadId { get; set; }
        public string Status { get; set; } = "Open";
        public string? LossReason { get; set; }
        public int? WonOrderId { get; set; }
        public string? CustomFields { get; set; }
        public string? Remarks { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public List<DealItemDto> Items { get; set; } = new();
        public List<DealStageHistoryDto> StageHistory { get; set; } = new();
    }

    public class DealItemDto
    {
        public int Id { get; set; }
        public int DealId { get; set; }
        public int? ProductId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public string? Sku { get; set; }
        public int Quantity { get; set; } = 1;
        public decimal UnitPrice { get; set; }
        public decimal DiscountPercent { get; set; }
        public decimal TaxPercent { get; set; } = 18.00m;
        public decimal TotalAmount { get; set; }
    }

    public class DealStageHistoryDto
    {
        public int Id { get; set; }
        public int DealId { get; set; }
        public int? FromStageId { get; set; }
        public string? FromStageName { get; set; }
        public int ToStageId { get; set; }
        public string? ToStageName { get; set; }
        public int ChangedBy { get; set; }
        public string? ChangedByName { get; set; }
        public string? Remarks { get; set; }
        public int DurationDays { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class CreateDealRequest
    {
        [Required]
        public string DealName { get; set; } = string.Empty;
        [Required]
        public int CustomerId { get; set; }
        public int? ContactId { get; set; }
        [Required]
        public int PipelineId { get; set; }
        [Required]
        public int StageId { get; set; }
        public decimal DealValue { get; set; }
        public int WinProbability { get; set; } = 10;
        [Required]
        public DateTime ExpectedCloseDate { get; set; }
        public int DealOwnerId { get; set; }
        public string? LeadSourceId { get; set; } = "Manual";
        public string? Remarks { get; set; }
        public string? CustomFields { get; set; }
        public List<DealItemDto>? Items { get; set; }
    }

    public class UpdateDealRequest
    {
        [Required]
        public string DealName { get; set; } = string.Empty;
        public int CustomerId { get; set; }
        public int? ContactId { get; set; }
        public int PipelineId { get; set; }
        public int StageId { get; set; }
        public decimal DealValue { get; set; }
        public int WinProbability { get; set; }
        public DateTime ExpectedCloseDate { get; set; }
        public int DealOwnerId { get; set; }
        public string? Status { get; set; } = "Open";
        public string? LossReason { get; set; }
        public string? Remarks { get; set; }
        public string? CustomFields { get; set; }
        public List<DealItemDto>? Items { get; set; }
    }

    public class MoveDealStageRequest
    {
        [Required]
        public int StageId { get; set; }
        public string? Remarks { get; set; }
        public string? Status { get; set; }
        public string? LossReason { get; set; }
    }

    public class DealKanbanColumnDto
    {
        public int StageId { get; set; }
        public string StageName { get; set; } = string.Empty;
        public int WinProbability { get; set; }
        public int DisplayOrder { get; set; }
        public string StageColor { get; set; } = "#2563EB";
        public bool IsWon { get; set; }
        public bool IsLost { get; set; }
        public int TotalDealsCount { get; set; }
        public decimal TotalDealValue { get; set; }
        public decimal TotalWeightedValue { get; set; }
        public List<DealDto> Deals { get; set; } = new();
    }

    public class DealKanbanBoardDto
    {
        public int PipelineId { get; set; }
        public string PipelineName { get; set; } = string.Empty;
        public List<DealKanbanColumnDto> Columns { get; set; } = new();
        public DealSummaryDto Summary { get; set; } = new();
    }

    public class DealSummaryDto
    {
        public int TotalOpenDealsCount { get; set; }
        public decimal TotalPipelineValue { get; set; }
        public decimal TotalWeightedForecast { get; set; }
        public decimal AvgWinProbability { get; set; }
    }

    public class DealForecastSummaryDto
    {
        public string PeriodKey { get; set; } = string.Empty;
        public int TotalOpenDeals { get; set; }
        public decimal TotalPipelineValue { get; set; }
        public decimal WeightedForecastValue { get; set; }
        public int DealsWonCount { get; set; }
        public decimal WonRevenue { get; set; }
        public int DealsLostCount { get; set; }
        public decimal WinRatePercent { get; set; }
    }

    public class ConvertLeadToDealRequest
    {
        [Required]
        public int LeadId { get; set; }
        [Required]
        public string DealName { get; set; } = string.Empty;
        public decimal DealValue { get; set; }
        public DateTime ExpectedCloseDate { get; set; } = DateTime.UtcNow.AddDays(30);
        public int DealOwnerId { get; set; }
        public int PipelineId { get; set; } = 1;
        public int? ExistingCustomerId { get; set; }
        public int? ExistingContactId { get; set; }
    }

    public class ConvertLeadToDealResponse
    {
        public int CustomerId { get; set; }
        public int DealId { get; set; }
        public string? CustomerCode { get; set; }
        public string? DealCode { get; set; }
        public string Message { get; set; } = "Lead successfully converted to Account and Deal";
    }

    public class AccountContactDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int CustomerId { get; set; }
        public string FullName { get; set; } = string.Empty;
        public string? Email { get; set; }
        public string Mobile { get; set; } = string.Empty;
        public string? Designation { get; set; }
        public string? Department { get; set; }
        public bool IsPrimary { get; set; }
    }

    public class SaveAccountContactRequest
    {
        [Required]
        public int CustomerId { get; set; }
        [Required]
        public string FullName { get; set; } = string.Empty;
        public string? Email { get; set; }
        [Required]
        public string Mobile { get; set; } = string.Empty;
        public string? Designation { get; set; }
        public string? Department { get; set; }
        public bool IsPrimary { get; set; }
    }

    public class DealProductDto
    {
        public int Id { get; set; }
        public int DealId { get; set; }
        public int? ProductId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public string? Sku { get; set; }
        public decimal ExpectedQuantity { get; set; } = 1;
        public string Unit { get; set; } = "Nos";
        public decimal TargetPrice { get; set; }
        public string? Notes { get; set; }
        public string? ImageUrl { get; set; }
        public decimal? TaxRate { get; set; }
    }

    public class LeadProductDto
    {
        public int Id { get; set; }
        public int LeadId { get; set; }
        public int? ProductId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public string? Sku { get; set; }
        public decimal ExpectedQuantity { get; set; } = 1;
        public string Unit { get; set; } = "Nos";
        public decimal TargetPrice { get; set; }
        public string? Notes { get; set; }
        public string? ImageUrl { get; set; }
        public decimal? TaxRate { get; set; }
    }

    public class CrmAdvancePaymentDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string ReceiptNumber { get; set; } = string.Empty;
        public int CustomerId { get; set; }
        public int DealId { get; set; }
        public int? QuotationId { get; set; }
        public int? InvoiceId { get; set; }
        public DateTime PaymentDate { get; set; }
        public decimal ExpectedAmount { get; set; }
        public decimal AdvanceAmount { get; set; }
        public decimal AdjustedAmount { get; set; }
        public decimal AvailableBalance => Math.Max(0m, AdvanceAmount - AdjustedAmount);
        public string PaymentMode { get; set; } = "Bank Transfer";
        public string? TransactionReference { get; set; }
        public string? BankDetails { get; set; }
        public string? PaymentProofUrl { get; set; }
        public string Status { get; set; } = "Pending";
        public string? VerifiedByName { get; set; }
        public DateTime? VerifiedAt { get; set; }
        public string? Remarks { get; set; }
        public DateTime CreatedAt { get; set; }
        public string? DealCode { get; set; }
        public string? DealName { get; set; }
        public string? CustomerName { get; set; }
    }

    public class CrmInvoicePaymentListDto
    {
        public int Id { get; set; }
        public int InvoiceId { get; set; }
        public string? InvoiceNo { get; set; }
        public int? DealId { get; set; }
        public string? DealCode { get; set; }
        public string? DealName { get; set; }
        public int? CustomerId { get; set; }
        public string? CustomerName { get; set; }
        public string? ReceiptNumber { get; set; }
        public decimal Amount { get; set; }
        public string? PaymentMode { get; set; }
        public string? TransactionNumber { get; set; }
        public string? PaymentType { get; set; }
        public string? ValidationStatus { get; set; }
        public string? Remarks { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class RecordAdvancePaymentRequest
    {
        [Required]
        public int CustomerId { get; set; }
        public int? QuotationId { get; set; }
        public int? InvoiceId { get; set; }
        public DateTime PaymentDate { get; set; } = DateTime.UtcNow.Date;
        public decimal ExpectedAmount { get; set; }
        [Required]
        public decimal AdvanceAmount { get; set; }
        public string PaymentMode { get; set; } = "Bank Transfer";
        public string? TransactionReference { get; set; }
        public string? BankDetails { get; set; }
        public string? PaymentProofUrl { get; set; }
        public string? Remarks { get; set; }
    }

    public class VerifyAdvancePaymentRequest
    {
        [Required]
        public string Status { get; set; } = "Verified"; // Verified, Rejected, Refunded
        public string? Remarks { get; set; }
    }

    public class AdjustAdvanceRequest
    {
        [Required]
        public int InvoiceId { get; set; }
        [Required]
        public decimal AdjustedAmount { get; set; }
        public string? Remarks { get; set; }
    }

    public class ReversePaymentRequest
    {
        [Required]
        public string ActionType { get; set; } = "Reversal"; // Reversal or Refund
        [Required]
        public string Reason { get; set; } = string.Empty;
    }

    public class DealFinancialSummaryDto
    {
        public int DealId { get; set; }
        public string DealStatus { get; set; } = "Open";
        public string PaymentSettlementStatus { get; set; } = "Pending";
        public decimal ExpectedDealValue { get; set; }
        public decimal AcceptedQuotationValue { get; set; }
        public decimal TotalInvoicedAmount { get; set; }
        public decimal AdvanceExpected { get; set; }
        public decimal AdvanceReceived { get; set; }
        public decimal AdvanceAdjusted { get; set; }
        public decimal TotalPaymentsReceived { get; set; }
        public decimal TotalOutstanding { get; set; }
        public List<CrmAdvancePaymentDto> AdvancePayments { get; set; } = new();
        public List<dynamic> Adjustments { get; set; } = new();
        public List<dynamic> InvoicePayments { get; set; } = new();
    }
}
