#nullable disable

using System;
using System.Collections.Generic;

namespace CRMCommerce.MODEL.DTOs
{
    // ========================================================================
    // BEAT PLANS
    // ========================================================================
    public class BeatPlanItemDto
    {
        public int Id { get; set; }
        public int BeatPlanId { get; set; }
        public int SequenceNumber { get; set; }
        public int? DealerId { get; set; }
        public int? CustomerId { get; set; }
        public int? VisitCustomerId { get; set; }
        public string VisitFrequency { get; set; }

        public string DealerName { get; set; }
        public string CustomerName { get; set; }
        public string VisitCustomerName { get; set; }
    }

    public class SaveBeatPlanItemDto
    {
        public int SequenceNumber { get; set; }
        public int? DealerId { get; set; }
        public int? CustomerId { get; set; }
        public int? VisitCustomerId { get; set; }
        public string VisitFrequency { get; set; }
    }

    public class BeatPlanDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string BeatName { get; set; }
        public int SalesExecutiveId { get; set; }
        public string Area { get; set; }
        public string Route { get; set; }
        public int? RouteId { get; set; }
        public string RouteName { get; set; }
        public string DayOfWeek { get; set; }
        public string Status { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime UpdatedAt { get; set; }
        public int? UpdatedBy { get; set; }

        public string SalesExecutiveName { get; set; }
        public List<BeatPlanItemDto> Items { get; set; } = new List<BeatPlanItemDto>();
    }

    public class SaveBeatPlanDto
    {
        public string BeatName { get; set; }
        public int SalesExecutiveId { get; set; }
        public string Area { get; set; }
        public string Route { get; set; }
        public int? RouteId { get; set; }
        public string DayOfWeek { get; set; }
        public string Status { get; set; }

        public List<SaveBeatPlanItemDto> Items { get; set; } = new List<SaveBeatPlanItemDto>();
    }

    // ========================================================================
    // VISITS
    // ========================================================================
    
    public class VisitCheckInCheckOutDto
    {
        public int Id { get; set; }
        public int VisitId { get; set; }
        public DateTime? CheckinTime { get; set; }
        public decimal? CheckinLat { get; set; }
        public decimal? CheckinLng { get; set; }
        public string CheckinAddress { get; set; }
        public string DeviceInfo { get; set; }
        
        public DateTime? CheckoutTime { get; set; }
        public decimal? CheckoutLat { get; set; }
        public decimal? CheckoutLng { get; set; }
        public string CheckoutAddress { get; set; }
        public int? DurationMinutes { get; set; }
    }

    public class VisitNoteDto
    {
        public int Id { get; set; }
        public int VisitId { get; set; }
        public string DiscussionSummary { get; set; }
        public string Requirements { get; set; }
        public string CompetitorInfo { get; set; }
        public string NextAction { get; set; }
        public DateTime? FollowUpDate { get; set; }
        public string Remarks { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? CreatedBy { get; set; }
    }

    public class VisitPhotoDto
    {
        public int Id { get; set; }
        public int VisitId { get; set; }
        public string PhotoType { get; set; }
        public string PhotoUrl { get; set; }
        public string Description { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class VisitOutcomeDto
    {
        public int Id { get; set; }
        public int VisitId { get; set; }
        public string Outcome { get; set; }
        public int? OrderId { get; set; }
        public string Notes { get; set; }
        public DateTime CreatedAt { get; set; }
        
        // Joined details
        public string OrderNumber { get; set; }
        public decimal? NetAmount { get; set; }
    }

    public class VisitDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string VisitNumber { get; set; }
        public int EmployeeId { get; set; }
        public DateTime VisitDate { get; set; }
        public TimeSpan? VisitTime { get; set; }
        
        public string VisitType { get; set; }
        public int? LeadId { get; set; }
        public int? CustomerId { get; set; }
        public int? VisitCustomerId { get; set; }
        public int? DealerId { get; set; }
        public int? RouteId { get; set; }
        
        public string Purpose { get; set; }
        public string Priority { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
        
        public DateTime CreatedAt { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime UpdatedAt { get; set; }
        public int? UpdatedBy { get; set; }

        // Joined Details
        public string EmployeeName { get; set; }
        public string LeadFirstName { get; set; }
        public string LeadLastName { get; set; }
        public string CustomerName { get; set; }
        public string VisitCustomerName { get; set; }
        public string ShopOrCompanyName { get; set; }
        public string DealerName { get; set; }
        public string RouteName { get; set; }
        public string RouteCode { get; set; }
        public string VisitCustomerMobile { get; set; }
        public string VisitCustomerAddress { get; set; }
        public decimal? CustomerLatitude { get; set; }
        public decimal? CustomerLongitude { get; set; }
        public decimal? CheckinLat { get; set; }
        public decimal? CheckinLng { get; set; }
        public string CheckinAddress { get; set; }
        public DateTime? CheckinTime { get; set; }
        public DateTime? CheckoutTime { get; set; }
        public int? DurationMinutes { get; set; }
        
        // Navigation Properties
        public VisitCheckInCheckOutDto CheckInOutDetails { get; set; }
        public List<VisitNoteDto> Notes { get; set; } = new List<VisitNoteDto>();
        public List<VisitPhotoDto> Photos { get; set; } = new List<VisitPhotoDto>();
        public VisitOutcomeDto Outcome { get; set; }
    }

    // ========================================================================
    // SAVE / UPDATE REQUESTS
    // ========================================================================

    public class SaveVisitDto
    {
        public int EmployeeId { get; set; }
        public DateTime VisitDate { get; set; }
        public TimeSpan? VisitTime { get; set; }
        public string VisitType { get; set; }
        public int? LeadId { get; set; }
        public int? CustomerId { get; set; }
        public int? VisitCustomerId { get; set; }
        public int? DealerId { get; set; }
        public int? RouteId { get; set; }
        public string Purpose { get; set; }
        public string Priority { get; set; }
        public string Status { get; set; }
        public string Remarks { get; set; }
    }

    public class VisitCheckInRequest
    {
        public decimal Lat { get; set; }
        public decimal Lng { get; set; }
        public string Address { get; set; }
        public string DeviceInfo { get; set; }
    }

    public class VisitCheckOutRequest
    {
        public decimal Lat { get; set; }
        public decimal Lng { get; set; }
        public string Address { get; set; }
    }

    public class SaveVisitNoteRequest
    {
        public string DiscussionSummary { get; set; }
        public string Requirements { get; set; }
        public string CompetitorInfo { get; set; }
        public string NextAction { get; set; }
        public DateTime? FollowUpDate { get; set; }
        public string Remarks { get; set; }
    }

    public class SaveVisitOutcomeRequest
    {
        public string Outcome { get; set; }
        public int? OrderId { get; set; }
        public string Notes { get; set; }
    }

    public class SaveVisitPhotoRequest
    {
        public string PhotoType { get; set; }
        public string PhotoUrl { get; set; }
        public string Description { get; set; }
    }

    // ========================================================================
    // ROUTE MASTER DTOs
    // ========================================================================

    public class VisitRouteDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string RouteCode { get; set; }
        public string RouteName { get; set; }
        public string Description { get; set; }
        public string StartLocation { get; set; }
        public string EndLocation { get; set; }
        public int? StateId { get; set; }
        public int? CityId { get; set; }
        public decimal? DistanceKm { get; set; }
        public decimal? EstimatedDurationHours { get; set; }
        public int? AssignedEmployeeId { get; set; }
        public string Status { get; set; }
        public DateTime CreatedAt { get; set; }
        public int? CreatedBy { get; set; }
        public DateTime UpdatedAt { get; set; }
        public int? UpdatedBy { get; set; }

        public string AssignedEmployeeName { get; set; }
        public string StateName { get; set; }
        public string CityName { get; set; }
        public int TotalCustomers { get; set; }
        public int TotalVisits { get; set; }
    }

    public class SaveVisitRouteDto
    {
        public string RouteCode { get; set; }
        public string RouteName { get; set; }
        public string Description { get; set; }
        public string StartLocation { get; set; }
        public string EndLocation { get; set; }
        public int? StateId { get; set; }
        public int? CityId { get; set; }
        public decimal? DistanceKm { get; set; }
        public decimal? EstimatedDurationHours { get; set; }
        public int? AssignedEmployeeId { get; set; }
        public string Status { get; set; }
    }

    // ========================================================================
    // VISIT CUSTOMER DTOs
    // ========================================================================

    public class VisitCustomerDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string CustomerCode { get; set; }
        public string CustomerName { get; set; }
        public string ShopOrCompanyName { get; set; }
        public string CustomerType { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string Address { get; set; }
        public string Landmark { get; set; }
        public int? StateId { get; set; }
        public int? CityId { get; set; }
        public string Pincode { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
        public int? RouteId { get; set; }
        public int? AssignedEmployeeId { get; set; }
        public int CreatedBy { get; set; }
        public string Status { get; set; }
        public string GstNumber { get; set; }
        public decimal CreditLimit { get; set; }
        public string Notes { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public int? UpdatedBy { get; set; }

        public string RouteName { get; set; }
        public string RouteCode { get; set; }
        public string AssignedEmployeeName { get; set; }
        public string CreatedByName { get; set; }
        public string StateName { get; set; }
        public string CityName { get; set; }
        public int TotalVisitsCount { get; set; }
        public DateTime? LastVisitDate { get; set; }
    }

    public class SaveVisitCustomerDto
    {
        public string CustomerCode { get; set; }
        public string CustomerName { get; set; }
        public string ShopOrCompanyName { get; set; }
        public string CustomerType { get; set; }
        public string Mobile { get; set; }
        public string AlternateMobile { get; set; }
        public string Email { get; set; }
        public string Address { get; set; }
        public string Landmark { get; set; }
        public int? StateId { get; set; }
        public int? CityId { get; set; }
        public string Pincode { get; set; }
        public decimal? Latitude { get; set; }
        public decimal? Longitude { get; set; }
        public int? RouteId { get; set; }
        public int? AssignedEmployeeId { get; set; }
        public string Status { get; set; }
        public string GstNumber { get; set; }
        public decimal? CreditLimit { get; set; }
        public string Notes { get; set; }
    }

    // ========================================================================
    // HIERARCHY & TEAM DTOs
    // ========================================================================

    public class TeamEmployeeDto
    {
        public int Id { get; set; }
        public string FirstName { get; set; }
        public string LastName { get; set; }
        public string EmployeeCode { get; set; }
        public string Designation { get; set; }
        public int? RoleId { get; set; }
        public string RoleName { get; set; }
        public int IsSelf { get; set; }
        public string FullName => $"{FirstName} {LastName}".Trim();
    }

    // ========================================================================
    // REVAMPED DASHBOARD V2 DTOs
    // ========================================================================

    public class VisitDashboardKpisDto
    {
        public int TotalVisits { get; set; }
        public int TodaysScheduled { get; set; }
        public int TodaysCompleted { get; set; }
        public int TotalCompleted { get; set; }
        public int TotalInProgress { get; set; }
        public int TotalPlanned { get; set; }
        public int TotalMissed { get; set; }
        public int TotalCancelled { get; set; }
        public int ProductiveVisits { get; set; }
        public int NewCustomersAdded { get; set; }
    }

    public class VisitDailyTrendDto
    {
        public DateTime VisitDate { get; set; }
        public int TotalPlanned { get; set; }
        public int CompletedCount { get; set; }
    }

    public class VisitRoutePerformanceDto
    {
        public string RouteName { get; set; }
        public int TotalVisits { get; set; }
        public int CompletedVisits { get; set; }
    }

    public class VisitOutcomeStatDto
    {
        public string Outcome { get; set; }
        public int Count { get; set; }
    }

    public class VisitRecentActivityDto
    {
        public int VisitId { get; set; }
        public string VisitNumber { get; set; }
        public DateTime VisitDate { get; set; }
        public TimeSpan? VisitTime { get; set; }
        public string Status { get; set; }
        public string Purpose { get; set; }
        public string EmployeeName { get; set; }
        public string TargetName { get; set; }
        public string RouteName { get; set; }
        public DateTime? CheckinTime { get; set; }
        public string CheckinAddress { get; set; }
        public DateTime? CheckoutTime { get; set; }
        public int? DurationMinutes { get; set; }
    }

    public class VisitTeamLeaderboardDto
    {
        public int EmployeeId { get; set; }
        public string EmployeeName { get; set; }
        public string EmployeeCode { get; set; }
        public string Designation { get; set; }
        public int TotalAssignedVisits { get; set; }
        public int CompletedVisits { get; set; }
        public int InProgressVisits { get; set; }
        public int MissedVisits { get; set; }
        public int OrdersCollected { get; set; }
        public decimal AvgDurationMinutes { get; set; }
    }

    public class VisitDashboardV2Dto
    {
        public VisitDashboardKpisDto Kpis { get; set; } = new VisitDashboardKpisDto();
        public List<VisitDailyTrendDto> DailyTrend { get; set; } = new List<VisitDailyTrendDto>();
        public List<VisitRoutePerformanceDto> RoutePerformance { get; set; } = new List<VisitRoutePerformanceDto>();
        public List<VisitOutcomeStatDto> OutcomeStats { get; set; } = new List<VisitOutcomeStatDto>();
        public List<VisitRecentActivityDto> RecentActivities { get; set; } = new List<VisitRecentActivityDto>();
        public List<VisitTeamLeaderboardDto> TeamLeaderboard { get; set; } = new List<VisitTeamLeaderboardDto>();
    }

    // ========================================================================
    // FSO SHIFT ATTENDANCE, COLLECTIONS & AUDIT DTOS
    // ========================================================================

    public class FsoPunchInRequest
    {
        public decimal? Lat { get; set; }
        public decimal? Lng { get; set; }
        public string Address { get; set; }
        public decimal? StartOdometerKm { get; set; }
        public string StartOdometerPhotoUrl { get; set; }
    }

    public class FsoPunchOutRequest
    {
        public decimal? Lat { get; set; }
        public decimal? Lng { get; set; }
        public string Address { get; set; }
        public decimal? EndOdometerKm { get; set; }
        public string EndOdometerPhotoUrl { get; set; }
    }

    public class FsoAttendanceDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int EmployeeId { get; set; }
        public DateTime AttendanceDate { get; set; }
        public DateTime PunchInTime { get; set; }
        public decimal? PunchInLat { get; set; }
        public decimal? PunchInLng { get; set; }
        public string PunchInAddress { get; set; }
        public decimal? StartOdometerKm { get; set; }
        public string StartOdometerPhotoUrl { get; set; }

        public DateTime? PunchOutTime { get; set; }
        public decimal? PunchOutLat { get; set; }
        public decimal? PunchOutLng { get; set; }
        public string PunchOutAddress { get; set; }
        public decimal? EndOdometerKm { get; set; }
        public string EndOdometerPhotoUrl { get; set; }

        public decimal? TotalKmTraveled { get; set; }
        public decimal TaDaClaimAmount { get; set; }
        public string Status { get; set; }
        public string ManagerRemarks { get; set; }
    }

    public class SaveFieldPaymentCollectionDto
    {
        public int? VisitId { get; set; }
        public string CustomerType { get; set; } = "Outlet";
        public int? VisitCustomerId { get; set; }
        public int? DealerId { get; set; }
        public int? CustomerId { get; set; }
        public decimal Amount { get; set; }
        public string PaymentMode { get; set; } = "Cash";
        public string ReferenceNumber { get; set; }
        public DateTime? ChequeDate { get; set; }
        public string BankName { get; set; }
        public string ProofPhotoUrl { get; set; }
        public string Notes { get; set; }
    }

    public class FieldPaymentCollectionDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public int? VisitId { get; set; }
        public int EmployeeId { get; set; }
        public string EmployeeName { get; set; }
        public string CustomerType { get; set; }
        public int? VisitCustomerId { get; set; }
        public string CustomerName { get; set; }
        public decimal Amount { get; set; }
        public string PaymentMode { get; set; }
        public string ReferenceNumber { get; set; }
        public DateTime? ChequeDate { get; set; }
        public string BankName { get; set; }
        public string ProofPhotoUrl { get; set; }
        public string Notes { get; set; }
        public DateTime CollectionDate { get; set; }
        public string Status { get; set; }
    }

    public class SaveVisitInStoreAuditDto
    {
        public bool StockCheckCompleted { get; set; }
        public int StockUnitsObserved { get; set; }
        public string ShelfDisplayCleanliness { get; set; } = "Good";
        public string CompetitorBrandObserved { get; set; }
        public decimal? CompetitorPriceNoted { get; set; }
        public string CustomerFeedback { get; set; }
        public string AuditPhotoUrl { get; set; }
    }

    public class VisitInStoreAuditDto
    {
        public int Id { get; set; }
        public int VisitId { get; set; }
        public int CompanyId { get; set; }
        public bool StockCheckCompleted { get; set; }
        public int StockUnitsObserved { get; set; }
        public string ShelfDisplayCleanliness { get; set; }
        public string CompetitorBrandObserved { get; set; }
        public decimal? CompetitorPriceNoted { get; set; }
        public string CustomerFeedback { get; set; }
        public string AuditPhotoUrl { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    public class FsoVisitsScorecardDto
    {
        public int TotalPlannedVisits { get; set; }
        public int CompletedVisits { get; set; }
        public int InProgressVisits { get; set; }
        public int MissedVisits { get; set; }
        public int ProductiveVisits { get; set; }
    }

    public class FsoOrdersScorecardDto
    {
        public int TotalOrders { get; set; }
        public decimal TotalOrderValue { get; set; }
        public int PendingApprovals { get; set; }
    }

    public class FsoCollectionsScorecardDto
    {
        public int TotalCollections { get; set; }
        public decimal TotalCollectionValue { get; set; }
        public decimal CashCollected { get; set; }
        public decimal ChequeCollected { get; set; }
        public decimal UpiCollected { get; set; }
    }

    public class FsoEodSummaryDto
    {
        public FsoAttendanceDto Attendance { get; set; }
        public FsoVisitsScorecardDto Visits { get; set; } = new FsoVisitsScorecardDto();
        public FsoOrdersScorecardDto Orders { get; set; } = new FsoOrdersScorecardDto();
        public FsoCollectionsScorecardDto Collections { get; set; } = new FsoCollectionsScorecardDto();
    }

    public class FsoManagerTelemetryDto
    {
        public int EmployeeId { get; set; }
        public string FullName { get; set; }
        public string Email { get; set; }
        public string Mobile { get; set; }
        public DateTime? PunchInTime { get; set; }
        public DateTime? PunchOutTime { get; set; }
        public decimal? TotalKmTraveled { get; set; }
        public string AttendanceStatus { get; set; }
        public int PlannedVisits { get; set; }
        public int CompletedVisits { get; set; }
        public decimal BookedVolume { get; set; }
        public decimal CollectedVolume { get; set; }
        public string CurrentActiveOutlet { get; set; }
        public decimal? PunchInLat { get; set; }
        public decimal? PunchInLng { get; set; }
        public string PunchInAddress { get; set; }
        public decimal? PunchOutLat { get; set; }
        public decimal? PunchOutLng { get; set; }
        public decimal? LastCheckinLat { get; set; }
        public decimal? LastCheckinLng { get; set; }
        public string LastCheckinAddress { get; set; }
    }

    public class BulkSaveVisitDto
    {
        public int EmployeeId { get; set; }
        public List<BulkVisitItemDto> Visits { get; set; } = new List<BulkVisitItemDto>();
    }

    public class BulkVisitItemDto
    {
        public DateTime VisitDate { get; set; }
        public TimeSpan? VisitTime { get; set; }
        public string VisitType { get; set; } = "Visit Customer";
        public int? LeadId { get; set; }
        public int? CustomerId { get; set; }
        public int? VisitCustomerId { get; set; }
        public int? DealerId { get; set; }
        public int? RouteId { get; set; }
        public string Purpose { get; set; }
        public string Priority { get; set; } = "Medium";
        public string Status { get; set; } = "Planned";
        public string Remarks { get; set; }
    }

    public class FieldOrderItemDto
    {
        public int ProductId { get; set; }
        public int Quantity { get; set; }
        public decimal UnitPrice { get; set; }
        public decimal DiscountPercent { get; set; }
        public decimal TaxPercent { get; set; }
    }

    public class SaveFieldOrderDto
    {
        public int? VisitId { get; set; }
        public int? VisitCustomerId { get; set; }
        public int? DealerId { get; set; }
        public decimal DiscountPercent { get; set; }
        public string Notes { get; set; }
        public List<FieldOrderItemDto> Items { get; set; } = new List<FieldOrderItemDto>();
    }
}
