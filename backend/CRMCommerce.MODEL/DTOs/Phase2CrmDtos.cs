#nullable disable

using System;
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs
{
    public class CrmLeadDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string? LeadCode { get; set; }
        public string? LeadName { get; set; }
        public string? Designation { get; set; }
        public string? CompanyName { get; set; }
        public string? ContactPerson { get; set; }
        public string? Mobile { get; set; }
        public string? AlternateMobile { get; set; }
        public string? Email { get; set; }
        public string? Industry { get; set; }
        public string? Website { get; set; }
        public string? Address { get; set; }
        public string? City { get; set; }
        public string? State { get; set; }
        public string? Requirement { get; set; }
        public string? Source { get; set; }
        public string? Status { get; set; }
        public string? Priority { get; set; }
        public int? AssignedEmployeeId { get; set; }
        public string? Remarks { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? UpdatedBy { get; set; }
        public DateTime UpdatedAt { get; set; }

        // Extra fields from joins
        public string? AssignedEmployeeName { get; set; }
        public string? CreatedByName { get; set; }
        public DateTime? NextFollowUpDate { get; set; }
        public int LeadAgeDays { get; set; }
        public string? AgingBucket { get; set; }
        public int LeadScore { get; set; }
        public string? LeadGrade { get; set; }

        // Quotation details
        public int? LatestQuoteId { get; set; }
        public string? LatestQuoteNumber { get; set; }
        public int? LatestQuoteRevision { get; set; }
        public string? LatestQuoteStatus { get; set; }
        public DateTime? LatestQuoteDate { get; set; }
        public decimal? LatestQuoteGrandTotal { get; set; }
    }

    public class CrmBulkAssignDto
    {
        public List<int> LeadIds { get; set; }
        public int EmployeeId { get; set; }
    }

    public class CrmLeadFollowUpDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int LeadId { get; set; }
        public string? FollowUpType { get; set; }
        public DateTime FollowUpDate { get; set; }
        public DateTime? NextFollowUpDate { get; set; }
        public string? Remarks { get; set; }
        public string? OutcomeStatus { get; set; } = "Pending";
        public string? OutcomeRemarks { get; set; }
        public DateTime? CompletedAt { get; set; }
        public string? Priority { get; set; } = "Medium";
        public int CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }

        // Join
        public string? CreatedByName { get; set; }
        public string? LeadName { get; set; }
        public string? LeadCode { get; set; }
        public string? CustomerCompanyName { get; set; }
        public string? ContactMobile { get; set; }
        public string? ContactEmail { get; set; }
        public string? LeadStatus { get; set; }
        public int? AssignedEmployeeId { get; set; }
        public string? AssignedEmployeeName { get; set; }
    }

    public class FollowUpSummaryDto
    {
        public int TodayCount { get; set; }
        public int OverdueCount { get; set; }
        public int UpcomingCount { get; set; }
        public int CompletedCount { get; set; }
        public int TotalCount { get; set; }
    }

    public class FollowUpWorkspaceResponseDto
    {
        public List<CrmLeadFollowUpDto> Items { get; set; } = new List<CrmLeadFollowUpDto>();
        public int TotalCount { get; set; }
        public FollowUpSummaryDto Summary { get; set; } = new FollowUpSummaryDto();
    }

    public class UpdateFollowUpOutcomeDto
    {
        public string OutcomeStatus { get; set; } = "Completed";
        public string OutcomeRemarks { get; set; }
        public string LeadStatus { get; set; }
        public bool ScheduleNext { get; set; }
        public string NextFollowUpType { get; set; } = "Call";
        public DateTime? NextFollowUpDate { get; set; }
        public string NextRemarks { get; set; }
    }

    public class LeadAgingSummaryDto
    {
        public int FreshCount { get; set; }
        public int ActiveCount { get; set; }
        public int StagnantCount { get; set; }
        public int RottenCount { get; set; }
        public int StalledQuotesCount { get; set; }
        public int TotalOpenLeads { get; set; }
        public List<CrmLeadTimelineDto> RecentUpdates { get; set; } = new List<CrmLeadTimelineDto>();
    }

    public class CrmLeadTimelineDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int LeadId { get; set; }
        public string ActionType { get; set; }
        public string OldValue { get; set; }
        public string NewValue { get; set; }
        public string Description { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }

        // Join
        public string CreatedByName { get; set; }
    }

    public class CrmLeadDetailsDto
    {
        public CrmLeadDto Lead { get; set; }
        public List<CrmLeadFollowUpDto> FollowUps { get; set; } = new List<CrmLeadFollowUpDto>();
        public List<CrmLeadTimelineDto> Timeline { get; set; } = new List<CrmLeadTimelineDto>();
        public List<CrmLeadNoteDto> Notes { get; set; } = new List<CrmLeadNoteDto>();
        public List<CrmLeadDocumentDto> Documents { get; set; } = new List<CrmLeadDocumentDto>();
    }

    public class CrmLeadNoteDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int LeadId { get; set; }
        public string Note { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public string CreatedByName { get; set; }
    }

    public class CrmLeadDocumentDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int LeadId { get; set; }
        public string FileName { get; set; }
        public string FileUrl { get; set; }
        public string FileType { get; set; }
        public int? FileSize { get; set; }
        public int? UploadedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public string UploadedByName { get; set; }
    }

    public class SaveCrmLeadNoteDto
    {
        public int CompanyId { get; set; }
        public int LeadId { get; set; }
        public string Note { get; set; }
    }

    public class CrmDashboardMetricsDto
    {
        public int TotalLeads { get; set; }
        public int NewLeads { get; set; }
        public int PendingLeads { get; set; }
        public int ConvertedLeads { get; set; }
        public int LostLeads { get; set; }
        public int ContactedLeads { get; set; }
        public int QualifiedLeads { get; set; }
        public int FollowUpDueLeads { get; set; }
        
        public List<ChartDataDto> Funnel { get; set; } = new List<ChartDataDto>();
        public List<ChartDataDto> SourceDistribution { get; set; } = new List<ChartDataDto>();
    }

    public class ChartDataDto
    {
        public string Label { get; set; }
        public int Value { get; set; }
    }

    public class CompanyStateDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string StateName { get; set; }
        public bool IsActive { get; set; }
    }

    public class CompanyCityDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int StateId { get; set; }
        public string StateName { get; set; }
        public string CityName { get; set; }
        public bool IsActive { get; set; }
    }

    public class SaveCompanyStateDto
    {
        public string StateName { get; set; }
        public bool IsActive { get; set; }
    }

    public class SaveCompanyCityDto
    {
        public int StateId { get; set; }
        public string CityName { get; set; }
        public bool IsActive { get; set; }
    }

    public class ImportLeadRowDto
    {
        public string LeadName { get; set; }
        public string Designation { get; set; }
        public string CompanyName { get; set; }
        public string ContactPerson { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string Industry { get; set; }
        public string Website { get; set; }
        public string Address { get; set; }
        public string City { get; set; }
        public string State { get; set; }
        public string Source { get; set; }
        public string Status { get; set; }
        public string Priority { get; set; }
        public string Requirement { get; set; }
        public string Remarks { get; set; }
        public string LeadDate { get; set; }
    }

    public class CrmSalesTargetDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeName { get; set; }
        public string PeriodType { get; set; } = "Monthly";
        public string PeriodKey { get; set; } // e.g. '2026-11' or '2026-Q4'
        public decimal TargetRevenue { get; set; }
        public int TargetLeads { get; set; }
        public int TargetDeals { get; set; }
        public string Notes { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }

        // Actual progress metrics
        public decimal ActualRevenue { get; set; }
        public int ActualLeads { get; set; }
        public int ActualDeals { get; set; }
        public decimal RevenueAchievementPercent { get; set; }
        public decimal DealsAchievementPercent { get; set; }
    }

    public class SaveSalesTargetDto
    {
        public int Id { get; set; }
        public int EmployeeId { get; set; }
        public string PeriodType { get; set; } = "Monthly";
        public string PeriodKey { get; set; }
        public decimal TargetRevenue { get; set; }
        public int TargetLeads { get; set; }
        public int TargetDeals { get; set; }
        public string Notes { get; set; }
    }

    public class PerformanceTrackingSummaryDto
    {
        public string PeriodKey { get; set; }
        public decimal TotalTargetRevenue { get; set; }
        public decimal TotalActualRevenue { get; set; }
        public decimal RevenueAchievementRate { get; set; }
        public int TotalTargetDeals { get; set; }
        public int TotalWonDeals { get; set; }
        public int TotalLostDeals { get; set; }
        public decimal WinLossRatio { get; set; }
        public int TotalNewLeads { get; set; }
        public List<CrmSalesTargetDto> RepAchievements { get; set; } = new List<CrmSalesTargetDto>();
        public List<ChartDataDto> TrendChart { get; set; } = new List<ChartDataDto>();
    }
}
