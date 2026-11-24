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
}
