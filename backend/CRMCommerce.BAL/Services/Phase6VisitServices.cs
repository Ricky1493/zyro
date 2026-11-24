#nullable disable

using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Services
{
    public class Phase6VisitServices : IPhase6VisitServices
    {
        private readonly IPhase6VisitRepositories _repo;

        public Phase6VisitServices(IPhase6VisitRepositories repo)
        {
            _repo = repo;
        }

        // ========================================================================
        // HIERARCHY & TEAM
        // ========================================================================

        public async Task<List<TeamEmployeeDto>> GetSubordinateUsersAsync(int companyId, int userId, bool isAdmin)
        {
            return await _repo.GetSubordinateUsersAsync(companyId, userId, isAdmin);
        }

        private async Task<string> ResolveAllowedUserIdsAsync(int companyId, int currentUserId, bool isAdmin)
        {
            if (isAdmin) return ""; // Blank means all company users allowed for Admin

            var subordinates = await _repo.GetSubordinateUsersAsync(companyId, currentUserId, false);
            if (subordinates == null || subordinates.Count == 0)
            {
                return currentUserId.ToString();
            }
            return string.Join(",", subordinates.Select(s => s.Id));
        }

        // ========================================================================
        // ROUTE MASTER
        // ========================================================================

        public async Task<(int Id, string Error)> SaveRouteAsync(int companyId, int id, SaveVisitRouteDto dto, int userId)
        {
            return await _repo.SaveRouteAsync(companyId, id, dto, userId);
        }

        public async Task<VisitRouteDto> GetRouteByIdAsync(int companyId, int id)
        {
            return await _repo.GetRouteByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<VisitRouteDto> Items, int TotalCount)> GetAllRoutesAsync(
            int companyId, string search, string status, int? stateId, int? cityId, int page, int pageSize)
        {
            return await _repo.GetAllRoutesAsync(companyId, search, status, stateId, cityId, page, pageSize);
        }

        public async Task<string> DeleteRouteAsync(int companyId, int id, int userId)
        {
            return await _repo.DeleteRouteAsync(companyId, id, userId);
        }

        // ========================================================================
        // VISIT CUSTOMERS
        // ========================================================================

        public async Task<(int Id, string Error)> SaveVisitCustomerAsync(int companyId, int id, SaveVisitCustomerDto dto, int userId)
        {
            return await _repo.SaveVisitCustomerAsync(companyId, id, dto, userId);
        }

        public async Task<VisitCustomerDto> GetVisitCustomerByIdAsync(int companyId, int id)
        {
            return await _repo.GetVisitCustomerByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<VisitCustomerDto> Items, int TotalCount)> GetAllVisitCustomersAsync(
            int companyId, int currentUserId, bool isAdmin, int filterEmployeeId, int routeId, string search, string status, string customerType, int stateId, int cityId, int page, int pageSize)
        {
            var allowedUserIds = await ResolveAllowedUserIdsAsync(companyId, currentUserId, isAdmin);
            return await _repo.GetAllVisitCustomersAsync(companyId, allowedUserIds, filterEmployeeId, routeId, search, status, customerType, stateId, cityId, page, pageSize);
        }

        public async Task<string> DeleteVisitCustomerAsync(int companyId, int id, int userId)
        {
            return await _repo.DeleteVisitCustomerAsync(companyId, id, userId);
        }

        // ========================================================================
        // BEAT PLANS
        // ========================================================================

        public async Task<(int Id, string Error)> SaveBeatPlanAsync(int companyId, int id, SaveBeatPlanDto dto, int userId)
        {
            return await _repo.SaveBeatPlanAsync(companyId, id, dto, userId);
        }

        public async Task<BeatPlanDto> GetBeatPlanByIdAsync(int companyId, int id)
        {
            return await _repo.GetBeatPlanByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<BeatPlanDto> Items, int TotalCount)> GetAllBeatPlansAsync(int companyId, string search, int page, int pageSize)
        {
            return await _repo.GetAllBeatPlansAsync(companyId, search, page, pageSize);
        }

        public async Task<string> DeleteBeatPlanAsync(int companyId, int id)
        {
            return await _repo.DeleteBeatPlanAsync(companyId, id);
        }

        // ========================================================================
        // VISITS
        // ========================================================================

        public async Task<(int Id, string VisitNumber, string Error)> SaveVisitAsync(int companyId, int id, SaveVisitDto dto, int userId)
        {
            if (string.IsNullOrEmpty(dto.Priority)) dto.Priority = "Medium";
            return await _repo.SaveVisitAsync(companyId, id, dto, userId);
        }

        public async Task<string> UpdateVisitStatusAsync(int companyId, int id, string status, int userId)
        {
            return await _repo.UpdateVisitStatusAsync(companyId, id, status, userId);
        }
        
        public async Task<string> CancelVisitAsync(int companyId, int id, int userId)
        {
            return await _repo.UpdateVisitStatusAsync(companyId, id, "Cancelled", userId);
        }

        public async Task<VisitDto> GetVisitByIdAsync(int companyId, int id)
        {
            return await _repo.GetVisitByIdAsync(companyId, id);
        }

        public async Task<(IEnumerable<VisitDto> Items, int TotalCount)> GetAllVisitsAsync(
            int companyId, int currentUserId, bool isAdmin, int? employeeId, int? routeId, int? dealerId, int? visitCustomerId, string status, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            var allowedUserIds = await ResolveAllowedUserIdsAsync(companyId, currentUserId, isAdmin);
            return await _repo.GetAllVisitsAsync(companyId, allowedUserIds, employeeId, routeId, dealerId, visitCustomerId, status, fromDate, toDate, page, pageSize);
        }

        // ========================================================================
        // ACTIONS
        // ========================================================================

        public async Task<string> CheckInAsync(int companyId, int visitId, VisitCheckInRequest req)
        {
            var err = await _repo.CheckInAsync(companyId, visitId, req);
            if (err == null)
            {
                await _repo.UpdateVisitStatusAsync(companyId, visitId, "In Progress", 0);
            }
            return err;
        }

        public async Task<string> CheckOutAsync(int companyId, int visitId, VisitCheckOutRequest req)
        {
            var err = await _repo.CheckOutAsync(companyId, visitId, req);
            if (err == null)
            {
                await _repo.UpdateVisitStatusAsync(companyId, visitId, "Completed", 0);
            }
            return err;
        }

        public async Task<(int Id, string Error)> SaveVisitNoteAsync(int companyId, int visitId, SaveVisitNoteRequest req, int userId)
        {
            return await _repo.SaveVisitNoteAsync(companyId, visitId, req, userId);
        }

        public async Task<(int Id, string Error)> SaveVisitOutcomeAsync(int companyId, int visitId, SaveVisitOutcomeRequest req)
        {
            return await _repo.SaveVisitOutcomeAsync(companyId, visitId, req);
        }

        public async Task<string> SaveVisitPhotoAsync(int companyId, int visitId, string photoType, string photoUrl, string description)
        {
            return await _repo.SaveVisitPhotoAsync(companyId, visitId, photoType, photoUrl, description);
        }

        // ========================================================================
        // REVAMPED DASHBOARD V2
        // ========================================================================

        public async Task<VisitDashboardV2Dto> GetVisitDashboardV2Async(
            int companyId, int currentUserId, bool isAdmin, int filterEmployeeId, int routeId, DateTime? fromDate, DateTime? toDate)
        {
            var allowedUserIds = await ResolveAllowedUserIdsAsync(companyId, currentUserId, isAdmin);
            return await _repo.GetVisitDashboardV2Async(companyId, allowedUserIds, filterEmployeeId, routeId, fromDate, toDate);
        }
    }
}
