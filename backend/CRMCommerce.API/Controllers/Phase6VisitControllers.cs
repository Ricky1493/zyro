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
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.API.Controllers
{
    [Authorize(Roles = AppConstants.AllCompanyRoles)]
    [ApiController]
    [Route("api/companies/{companyId:int}")]
    public class Phase6VisitControllers : ControllerBase
    {
        private readonly IPhase6VisitServices _svc;

        public Phase6VisitControllers(IPhase6VisitServices svc)
        {
            _svc = svc;
        }

        private int GetUserId() => int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out var id) ? id : 0;
        private bool IsUserAdmin()
        {
            var roleName = User.FindFirst("role_name")?.Value;
            if (string.IsNullOrEmpty(roleName))
            {
                roleName = User.FindFirstValue(ClaimTypes.Role);
            }
            return roleName == "Company Admin" || roleName == "SuperAdmin" || roleName == "Super Admin";
        }

        // ====================================================================
        // ROUTE MASTER
        // ====================================================================

        [HttpGet("routes")]
        public async Task<IActionResult> GetAllRoutes(
            int companyId,
            [FromQuery] string search,
            [FromQuery] string status,
            [FromQuery] int? stateId,
            [FromQuery] int? cityId,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var (items, totalCount) = await _svc.GetAllRoutesAsync(companyId, search, status, stateId, cityId, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount }));
        }

        [HttpGet("routes/{id:int}")]
        public async Task<IActionResult> GetRouteById(int companyId, int id)
        {
            var route = await _svc.GetRouteByIdAsync(companyId, id);
            if (route == null) return NotFound(ApiResponse<string>.Fail("Route not found."));
            return Ok(ApiResponse<VisitRouteDto>.Ok(route));
        }

        [HttpPost("routes")]
        public async Task<IActionResult> CreateRoute(int companyId, [FromBody] SaveVisitRouteDto dto)
        {
            var (newId, err) = await _svc.SaveRouteAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId }, "Route created successfully."));
        }

        [HttpPut("routes/{id:int}")]
        public async Task<IActionResult> UpdateRoute(int companyId, int id, [FromBody] SaveVisitRouteDto dto)
        {
            var (newId, err) = await _svc.SaveRouteAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Route updated successfully."));
        }

        [HttpDelete("routes/{id:int}")]
        public async Task<IActionResult> DeleteRoute(int companyId, int id)
        {
            var err = await _svc.DeleteRouteAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Route deleted successfully."));
        }

        // ====================================================================
        // VISIT CUSTOMERS
        // ====================================================================

        [HttpGet("visit-customers/team-employees")]
        public async Task<IActionResult> GetTeamEmployees(int companyId)
        {
            var employees = await _svc.GetSubordinateUsersAsync(companyId, GetUserId(), IsUserAdmin());
            return Ok(ApiResponse<List<TeamEmployeeDto>>.Ok(employees));
        }

        [HttpGet("visit-customers")]
        public async Task<IActionResult> GetAllVisitCustomers(
            int companyId,
            [FromQuery] int filterEmployeeId = 0,
            [FromQuery] int routeId = 0,
            [FromQuery] string search = null,
            [FromQuery] string status = null,
            [FromQuery] string customerType = null,
            [FromQuery] int stateId = 0,
            [FromQuery] int cityId = 0,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var (items, totalCount) = await _svc.GetAllVisitCustomersAsync(
                companyId, GetUserId(), IsUserAdmin(), filterEmployeeId, routeId, search, status, customerType, stateId, cityId, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount }));
        }

        [HttpGet("visit-customers/{id:int}")]
        public async Task<IActionResult> GetVisitCustomerById(int companyId, int id)
        {
            var customer = await _svc.GetVisitCustomerByIdAsync(companyId, id);
            if (customer == null) return NotFound(ApiResponse<string>.Fail("Visit customer not found."));
            return Ok(ApiResponse<VisitCustomerDto>.Ok(customer));
        }

        [HttpPost("visit-customers")]
        public async Task<IActionResult> CreateVisitCustomer(int companyId, [FromBody] SaveVisitCustomerDto dto)
        {
            var (newId, err) = await _svc.SaveVisitCustomerAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId }, "Visit customer created successfully."));
        }

        [HttpPut("visit-customers/{id:int}")]
        public async Task<IActionResult> UpdateVisitCustomer(int companyId, int id, [FromBody] SaveVisitCustomerDto dto)
        {
            var (newId, err) = await _svc.SaveVisitCustomerAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Visit customer updated successfully."));
        }

        [HttpDelete("visit-customers/{id:int}")]
        public async Task<IActionResult> DeleteVisitCustomer(int companyId, int id)
        {
            var err = await _svc.DeleteVisitCustomerAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Visit customer deleted successfully."));
        }

        // ====================================================================
        // BEAT PLANS
        // ====================================================================

        [HttpGet("beatplans")]
        public async Task<IActionResult> GetAllBeatPlans(int companyId, [FromQuery] string search, [FromQuery] int page = 1, [FromQuery] int pageSize = 10)
        {
            var (items, totalCount) = await _svc.GetAllBeatPlansAsync(companyId, search, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount }));
        }

        [HttpGet("beatplans/{id:int}")]
        public async Task<IActionResult> GetBeatPlanById(int companyId, int id)
        {
            var plan = await _svc.GetBeatPlanByIdAsync(companyId, id);
            if (plan == null) return NotFound(ApiResponse<string>.Fail("Beat plan not found."));
            return Ok(ApiResponse<BeatPlanDto>.Ok(plan));
        }

        [HttpPost("beatplans")]
        public async Task<IActionResult> CreateBeatPlan(int companyId, [FromBody] SaveBeatPlanDto dto)
        {
            var (newId, err) = await _svc.SaveBeatPlanAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId }, "Beat plan created successfully."));
        }

        [HttpPut("beatplans/{id:int}")]
        public async Task<IActionResult> UpdateBeatPlan(int companyId, int id, [FromBody] SaveBeatPlanDto dto)
        {
            var (newId, err) = await _svc.SaveBeatPlanAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Beat plan updated successfully."));
        }

        [HttpDelete("beatplans/{id:int}")]
        public async Task<IActionResult> DeleteBeatPlan(int companyId, int id)
        {
            var err = await _svc.DeleteBeatPlanAsync(companyId, id);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Beat plan deleted successfully."));
        }

        // ====================================================================
        // VISITS
        // ====================================================================

        [HttpGet("visits")]
        public async Task<IActionResult> GetAllVisits(
            int companyId,
            [FromQuery] int? employeeId,
            [FromQuery] int? routeId,
            [FromQuery] int? dealerId,
            [FromQuery] int? visitCustomerId,
            [FromQuery] string status,
            [FromQuery] DateTime? fromDate,
            [FromQuery] DateTime? toDate,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 10)
        {
            var (items, totalCount) = await _svc.GetAllVisitsAsync(
                companyId, GetUserId(), IsUserAdmin(), employeeId, routeId, dealerId, visitCustomerId, status, fromDate, toDate, page, pageSize);
            return Ok(ApiResponse<dynamic>.Ok(new { items, totalCount }));
        }

        [HttpGet("visits/{id:int}")]
        public async Task<IActionResult> GetVisitById(int companyId, int id)
        {
            var visit = await _svc.GetVisitByIdAsync(companyId, id);
            if (visit == null) return NotFound(ApiResponse<string>.Fail("Visit not found."));
            return Ok(ApiResponse<VisitDto>.Ok(visit));
        }

        [HttpPost("visits")]
        public async Task<IActionResult> CreateVisit(int companyId, [FromBody] SaveVisitDto dto)
        {
            var (newId, vNum, err) = await _svc.SaveVisitAsync(companyId, 0, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { id = newId, visitNumber = vNum }, "Visit created successfully."));
        }

        [HttpPut("visits/{id:int}")]
        public async Task<IActionResult> UpdateVisit(int companyId, int id, [FromBody] SaveVisitDto dto)
        {
            var (newId, vNum, err) = await _svc.SaveVisitAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Visit updated successfully."));
        }

        [HttpPost("visits/{id:int}/cancel")]
        public async Task<IActionResult> CancelVisit(int companyId, int id)
        {
            var err = await _svc.CancelVisitAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Visit cancelled successfully."));
        }

        [HttpPost("visits/bulk")]
        public async Task<IActionResult> BulkCreateVisits(int companyId, [FromBody] BulkSaveVisitDto dto)
        {
            var (count, err) = await _svc.BulkSaveVisitsAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { createdCount = count }, $"{count} visits scheduled successfully."));
        }

        // ====================================================================
        // REVAMPED DASHBOARD V2
        // ====================================================================

        [HttpGet("visits/dashboard-v2")]
        public async Task<IActionResult> GetVisitDashboardV2(
            int companyId,
            [FromQuery] int filterEmployeeId = 0,
            [FromQuery] int routeId = 0,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            var dashboard = await _svc.GetVisitDashboardV2Async(
                companyId, GetUserId(), IsUserAdmin(), filterEmployeeId, routeId, fromDate, toDate);
            return Ok(ApiResponse<VisitDashboardV2Dto>.Ok(dashboard));
        }

        // ====================================================================
        // VISIT ACTIONS (CHECK-IN/OUT, NOTES, OUTCOMES, PHOTOS)
        // ====================================================================

        [HttpPost("visits/{id:int}/checkin")]
        public async Task<IActionResult> CheckInVisit(int companyId, int id, [FromBody] VisitCheckInRequest req)
        {
            var err = await _svc.CheckInAsync(companyId, id, req);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Check-in successful."));
        }

        [HttpPost("visits/{id:int}/checkout")]
        public async Task<IActionResult> CheckOutVisit(int companyId, int id, [FromBody] VisitCheckOutRequest req)
        {
            var err = await _svc.CheckOutAsync(companyId, id, req);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Check-out successful."));
        }

        [HttpPost("visits/{id:int}/notes")]
        public async Task<IActionResult> SaveVisitNotes(int companyId, int id, [FromBody] SaveVisitNoteRequest req)
        {
            var (newId, err) = await _svc.SaveVisitNoteAsync(companyId, id, req, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { noteId = newId }, "Visit notes saved successfully."));
        }

        [HttpPost("visits/{id:int}/outcomes")]
        public async Task<IActionResult> SaveVisitOutcome(int companyId, int id, [FromBody] SaveVisitOutcomeRequest req)
        {
            var (newId, err) = await _svc.SaveVisitOutcomeAsync(companyId, id, req);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { outcomeId = newId }, "Visit outcome saved successfully."));
        }

        [HttpPost("visits/{id:int}/photos")]
        public async Task<IActionResult> SaveVisitPhoto(int companyId, int id, [FromBody] SaveVisitPhotoRequest req)
        {
            var err = await _svc.SaveVisitPhotoAsync(companyId, id, req.PhotoType, req.PhotoUrl, req.Description);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Photo saved successfully."));
        }

        // ====================================================================
        // FSO SHIFT ATTENDANCE
        // ====================================================================

        [HttpPost("attendance/punch-in")]
        public async Task<IActionResult> PunchIn(int companyId, [FromBody] FsoPunchInRequest req)
        {
            var (newId, err) = await _svc.PunchInAsync(companyId, GetUserId(), req);
            if (!string.IsNullOrEmpty(err) && newId == 0) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { attendanceId = newId }, err ?? "Punched in successfully."));
        }

        [HttpPost("attendance/punch-out")]
        public async Task<IActionResult> PunchOut(int companyId, [FromBody] FsoPunchOutRequest req)
        {
            var (totalKm, err) = await _svc.PunchOutAsync(companyId, GetUserId(), req);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { totalKmTraveled = totalKm }, "Punched out successfully."));
        }

        [HttpGet("attendance/today")]
        public async Task<IActionResult> GetTodayAttendance(int companyId)
        {
            var record = await _svc.GetTodayAttendanceAsync(companyId, GetUserId());
            return Ok(ApiResponse<FsoAttendanceDto>.Ok(record));
        }

        [HttpGet("attendance/history")]
        public async Task<IActionResult> GetAttendanceHistory(
            int companyId,
            [FromQuery] int employeeId = 0,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            int targetEmpId = IsUserAdmin() ? employeeId : GetUserId();
            var list = await _svc.GetAttendanceHistoryAsync(companyId, targetEmpId, fromDate, toDate);
            return Ok(ApiResponse<IEnumerable<FsoAttendanceDto>>.Ok(list));
        }

        // ====================================================================
        // FSO COLLECTIONS & IN-STORE AUDIT
        // ====================================================================

        [HttpPost("collections")]
        public async Task<IActionResult> SaveFieldPayment(int companyId, [FromBody] SaveFieldPaymentCollectionDto dto)
        {
            var (newId, err) = await _svc.SaveFieldPaymentAsync(companyId, GetUserId(), dto);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { collectionId = newId }, "Payment collection recorded successfully."));
        }

        [HttpGet("collections")]
        public async Task<IActionResult> GetFieldPayments(
            int companyId,
            [FromQuery] int? employeeId = null,
            [FromQuery] int? visitId = null,
            [FromQuery] DateTime? fromDate = null,
            [FromQuery] DateTime? toDate = null)
        {
            int? targetEmpId = IsUserAdmin() ? employeeId : GetUserId();
            var list = await _svc.GetFieldPaymentsAsync(companyId, targetEmpId, visitId, fromDate, toDate);
            return Ok(ApiResponse<IEnumerable<FieldPaymentCollectionDto>>.Ok(list));
        }

        [HttpPost("visits/{id:int}/audit")]
        public async Task<IActionResult> SaveVisitAudit(int companyId, int id, [FromBody] SaveVisitInStoreAuditDto dto)
        {
            var (newId, err) = await _svc.SaveVisitAuditAsync(companyId, id, dto);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { auditId = newId }, "In-store audit saved successfully."));
        }

        [HttpGet("visits/{id:int}/audit")]
        public async Task<IActionResult> GetVisitAudit(int companyId, int id)
        {
            var audit = await _svc.GetVisitAuditAsync(companyId, id);
            return Ok(ApiResponse<VisitInStoreAuditDto>.Ok(audit));
        }

        // ====================================================================
        // FSO EOD SCORECARD & MANAGER TELEMETRY
        // ====================================================================

        [HttpGet("reports/eod-summary")]
        public async Task<IActionResult> GetEODSummary(int companyId, [FromQuery] int employeeId = 0, [FromQuery] DateTime? date = null)
        {
            int targetEmpId = (employeeId > 0 && IsUserAdmin()) ? employeeId : GetUserId();
            var summary = await _svc.GetEODSummaryAsync(companyId, targetEmpId, date);
            return Ok(ApiResponse<FsoEodSummaryDto>.Ok(summary));
        }

        [HttpGet("telemetry/manager")]
        public async Task<IActionResult> GetManagerTelemetry(int companyId, [FromQuery] DateTime? date = null)
        {
            if (!IsUserAdmin()) return Forbid();
            var telemetry = await _svc.GetManagerTelemetryAsync(companyId, date);
            return Ok(ApiResponse<IEnumerable<FsoManagerTelemetryDto>>.Ok(telemetry));
        }

        // ====================================================================
        // FIELD SALES ORDER BOOKING & APPROVAL
        // ====================================================================

        [HttpPost("field-orders")]
        public async Task<IActionResult> CreateFieldOrder(int companyId, [FromBody] SaveFieldOrderDto dto)
        {
            var (orderId, orderNum, err) = await _svc.SaveFieldOrderAsync(companyId, GetUserId(), dto);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<dynamic>.Ok(new { orderId, orderNumber = orderNum }, "Field sales order placed successfully."));
        }

        [HttpPost("field-orders/{id:int}/approve")]
        public async Task<IActionResult> ApproveFieldOrder(int companyId, int id, [FromBody] dynamic req)
        {
            if (!IsUserAdmin()) return Forbid();
            string notes = req?.notes ?? "Approved by manager";
            var err = await _svc.ApproveFieldOrderAsync(companyId, id, GetUserId(), notes);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Field order approved successfully."));
        }
    }
}
