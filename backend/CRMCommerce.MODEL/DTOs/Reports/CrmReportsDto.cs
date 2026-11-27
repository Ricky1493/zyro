#nullable disable
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs.Reports
{
    public class CrmLeadReportDto
    {
        public string Status { get; set; }
        public long Count { get; set; }
    }

    public class CrmEmployeeReportDto
    {
        public string EmployeeName { get; set; }
        public long AssignedLeads { get; set; }
        public decimal ConvertedLeads { get; set; }
    }

    public class CrmLeadSourceReportDto
    {
        public string Source { get; set; }
        public long Count { get; set; }
    }

    public class CrmConversionReportDto
    {
        public string Month { get; set; }
        public long TotalLeads { get; set; }
        public decimal ConvertedLeads { get; set; }
        public decimal ConversionRate { get; set; }
    }

    public class CrmTopProductReportDto
    {
        public int? ProductId { get; set; }
        public string ProductName { get; set; }
        public string Sku { get; set; }
        public long DealCount { get; set; }
        public decimal TotalQuantity { get; set; }
        public decimal TotalRevenue { get; set; }
    }

    public class EmployeePerformanceDto
    {
        public int    TotalAssigned       { get; set; }
        public int    ConvertedThisMonth  { get; set; }
        public int    TotalThisMonth      { get; set; }
        public decimal ConversionRate     { get; set; }
        public int    OpenDeals           { get; set; }
        public decimal PipelineValue      { get; set; }
        public int    TotalFollowups      { get; set; }
        public int    MissedFollowups     { get; set; }
        public decimal FollowupAdherence  { get; set; }
    }

    public class EmployeeFollowupActivityDto
    {
        public int      Id              { get; set; }
        public int      LeadId          { get; set; }
        public string   LeadName        { get; set; }
        public string   LeadCode        { get; set; }
        public string   FollowupType    { get; set; }
        public DateTime FollowupDate    { get; set; }
        public DateTime? NextFollowupDate { get; set; }
        public string   Remarks         { get; set; }
        public string   LeadStatus      { get; set; }
    }
}
