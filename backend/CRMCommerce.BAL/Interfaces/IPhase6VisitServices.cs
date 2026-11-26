using System;
using System.Collections.Generic;
using System.Threading.Tasks;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Interfaces
{
    public interface IPhase6VisitServices
    {
        // ── HIERARCHY & TEAM ─────────────────────────────────────────────────
        Task<List<TeamEmployeeDto>> GetSubordinateUsersAsync(int companyId, int userId, bool isAdmin);

        // ── ROUTE MASTER ─────────────────────────────────────────────────────
        Task<(int Id, string Error)> SaveRouteAsync(int companyId, int id, SaveVisitRouteDto dto, int userId);
        Task<VisitRouteDto> GetRouteByIdAsync(int companyId, int id);
        Task<(IEnumerable<VisitRouteDto> Items, int TotalCount)> GetAllRoutesAsync(int companyId, string search, string status, int? stateId, int? cityId, int page, int pageSize);
        Task<string> DeleteRouteAsync(int companyId, int id, int userId);

        // ── VISIT CUSTOMERS ──────────────────────────────────────────────────
        Task<(int Id, string Error)> SaveVisitCustomerAsync(int companyId, int id, SaveVisitCustomerDto dto, int userId);
        Task<VisitCustomerDto> GetVisitCustomerByIdAsync(int companyId, int id);
        Task<(IEnumerable<VisitCustomerDto> Items, int TotalCount)> GetAllVisitCustomersAsync(
            int companyId, int currentUserId, bool isAdmin, int filterEmployeeId, int routeId, string search, string status, string customerType, int stateId, int cityId, int page, int pageSize);
        Task<string> DeleteVisitCustomerAsync(int companyId, int id, int userId);

        // ── BEAT PLANS ───────────────────────────────────────────────────────
        Task<(int Id, string Error)> SaveBeatPlanAsync(int companyId, int id, SaveBeatPlanDto dto, int userId);
        Task<BeatPlanDto> GetBeatPlanByIdAsync(int companyId, int id);
        Task<(IEnumerable<BeatPlanDto> Items, int TotalCount)> GetAllBeatPlansAsync(int companyId, string search, int page, int pageSize);
        Task<string> DeleteBeatPlanAsync(int companyId, int id);

        // ── VISITS ───────────────────────────────────────────────────────────
        Task<(int Id, string VisitNumber, string Error)> SaveVisitAsync(int companyId, int id, SaveVisitDto dto, int userId);
        Task<string> UpdateVisitStatusAsync(int companyId, int id, string status, int userId);
        Task<VisitDto> GetVisitByIdAsync(int companyId, int id);
        Task<(IEnumerable<VisitDto> Items, int TotalCount)> GetAllVisitsAsync(
            int companyId, int currentUserId, bool isAdmin, int? employeeId, int? routeId, int? dealerId, int? visitCustomerId, string status, DateTime? fromDate, DateTime? toDate, int page, int pageSize);
        Task<string> CancelVisitAsync(int companyId, int id, int userId);

        // ── ACTIONS ──────────────────────────────────────────────────────────
        Task<string> CheckInAsync(int companyId, int visitId, VisitCheckInRequest req);
        Task<string> CheckOutAsync(int companyId, int visitId, VisitCheckOutRequest req);
        Task<(int Id, string Error)> SaveVisitNoteAsync(int companyId, int visitId, SaveVisitNoteRequest req, int userId);
        Task<(int Id, string Error)> SaveVisitOutcomeAsync(int companyId, int visitId, SaveVisitOutcomeRequest req);
        Task<string> SaveVisitPhotoAsync(int companyId, int visitId, string photoType, string photoUrl, string description);

        // ── REVAMPED DASHBOARD V2 ─────────────────────────────────────────────
        Task<VisitDashboardV2Dto> GetVisitDashboardV2Async(int companyId, int currentUserId, bool isAdmin, int filterEmployeeId, int routeId, DateTime? fromDate, DateTime? toDate);

        // ── FSO SHIFT ATTENDANCE ──────────────────────────────────────────────
        Task<(int Id, string Error)> PunchInAsync(int companyId, int employeeId, FsoPunchInRequest req);
        Task<(decimal TotalKm, string Error)> PunchOutAsync(int companyId, int employeeId, FsoPunchOutRequest req);
        Task<FsoAttendanceDto> GetTodayAttendanceAsync(int companyId, int employeeId);
        Task<IEnumerable<FsoAttendanceDto>> GetAttendanceHistoryAsync(int companyId, int employeeId, DateTime? fromDate, DateTime? toDate);

        // ── FSO PAYMENTS & AUDIT ──────────────────────────────────────────────
        Task<(int Id, string Error)> SaveFieldPaymentAsync(int companyId, int employeeId, SaveFieldPaymentCollectionDto dto);
        Task<IEnumerable<FieldPaymentCollectionDto>> GetFieldPaymentsAsync(int companyId, int? employeeId, int? visitId, DateTime? fromDate, DateTime? toDate);
        Task<(int Id, string Error)> SaveVisitAuditAsync(int companyId, int visitId, SaveVisitInStoreAuditDto dto);
        Task<VisitInStoreAuditDto> GetVisitAuditAsync(int companyId, int visitId);

        // ── FSO EOD & MANAGER TELEMETRY ───────────────────────────────────────
        Task<FsoEodSummaryDto> GetEODSummaryAsync(int companyId, int employeeId, DateTime? date);
        Task<IEnumerable<FsoManagerTelemetryDto>> GetManagerTelemetryAsync(int companyId, DateTime? date);
        Task<(int OrderId, string OrderNumber, string Error)> SaveFieldOrderAsync(int companyId, int employeeId, SaveFieldOrderDto dto);
        Task<string> ApproveFieldOrderAsync(int companyId, int orderId, int managerId, string notes);
        Task<(int CreatedCount, string Error)> BulkSaveVisitsAsync(int companyId, BulkSaveVisitDto dto, int userId);
    }
}
