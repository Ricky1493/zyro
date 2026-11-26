#nullable disable

using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Threading.Tasks;
using Dapper;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class Phase6VisitRepositories : IPhase6VisitRepositories
    {
        private readonly string _connectionString;

        public Phase6VisitRepositories(string connectionString)
        {
            _connectionString = connectionString;
        }

        private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

        // ========================================================================
        // HIERARCHY & TEAM
        // ========================================================================

        public async Task<List<TeamEmployeeDto>> GetSubordinateUsersAsync(int companyId, int userId, bool isAdmin)
        {
            using var conn = CreateConnection();
            var list = await conn.QueryAsync<TeamEmployeeDto>(
                "sp_GetSubordinateUserIds",
                new { p_company_id = companyId, p_user_id = userId, p_is_admin = isAdmin ? 1 : 0 },
                commandType: CommandType.StoredProcedure
            );
            return list.ToList();
        }

        // ========================================================================
        // ROUTE MASTER
        // ========================================================================

        public async Task<(int Id, string Error)> SaveRouteAsync(int companyId, int id, SaveVisitRouteDto dto, int userId)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_id", id);
                p.Add("p_company_id", companyId);
                p.Add("p_route_code", dto.RouteCode);
                p.Add("p_route_name", dto.RouteName);
                p.Add("p_description", dto.Description);
                p.Add("p_start_location", dto.StartLocation);
                p.Add("p_end_location", dto.EndLocation);
                p.Add("p_state_id", dto.StateId ?? 0);
                p.Add("p_city_id", dto.CityId ?? 0);
                p.Add("p_distance_km", dto.DistanceKm);
                p.Add("p_estimated_duration_hours", dto.EstimatedDurationHours);
                p.Add("p_assigned_employee_id", dto.AssignedEmployeeId ?? 0);
                p.Add("p_status", dto.Status ?? "Active");
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_VisitRoute_Save", p, commandType: CommandType.StoredProcedure);

                var error = p.Get<string>("p_error");
                var newId = p.Get<int?>("p_new_id") ?? 0;
                return (newId, error);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<VisitRouteDto> GetRouteByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            return await conn.QuerySingleOrDefaultAsync<VisitRouteDto>(
                "sp_VisitRoute_GetById",
                new { p_company_id = companyId, p_id = id },
                commandType: CommandType.StoredProcedure
            );
        }

        public async Task<(IEnumerable<VisitRouteDto> Items, int TotalCount)> GetAllRoutesAsync(
            int companyId, string search, string status, int? stateId, int? cityId, int page, int pageSize)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync(
                "sp_VisitRoute_GetAll",
                new
                {
                    p_company_id = companyId,
                    p_search = search ?? "",
                    p_status = status ?? "",
                    p_state_id = stateId ?? 0,
                    p_city_id = cityId ?? 0,
                    p_page = page,
                    p_page_size = pageSize
                },
                commandType: CommandType.StoredProcedure
            );

            var countResult = await multi.ReadSingleOrDefaultAsync<dynamic>();
            int totalCount = countResult != null ? (int)countResult.total_count : 0;
            var items = await multi.ReadAsync<VisitRouteDto>();

            return (items, totalCount);
        }

        public async Task<string> DeleteRouteAsync(int companyId, int id, int userId)
        {
            using var conn = CreateConnection();
            try
            {
                await conn.ExecuteAsync(
                    "sp_VisitRoute_Delete",
                    new { p_company_id = companyId, p_id = id, p_user_id = userId },
                    commandType: CommandType.StoredProcedure
                );
                return null;
            }
            catch (Exception ex)
            {
                return ex.Message;
            }
        }

        // ========================================================================
        // VISIT CUSTOMERS
        // ========================================================================

        public async Task<(int Id, string Error)> SaveVisitCustomerAsync(int companyId, int id, SaveVisitCustomerDto dto, int userId)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_id", id);
                p.Add("p_company_id", companyId);
                p.Add("p_customer_code", dto.CustomerCode);
                p.Add("p_customer_name", dto.CustomerName);
                p.Add("p_shop_or_company_name", dto.ShopOrCompanyName);
                p.Add("p_customer_type", dto.CustomerType ?? "Retailer");
                p.Add("p_mobile", dto.Mobile);
                p.Add("p_alternate_mobile", dto.AlternateMobile);
                p.Add("p_email", dto.Email);
                p.Add("p_address", dto.Address);
                p.Add("p_landmark", dto.Landmark);
                p.Add("p_state_id", dto.StateId ?? 0);
                p.Add("p_city_id", dto.CityId ?? 0);
                p.Add("p_pincode", dto.Pincode);
                p.Add("p_latitude", dto.Latitude);
                p.Add("p_longitude", dto.Longitude);
                p.Add("p_route_id", dto.RouteId ?? 0);
                p.Add("p_assigned_employee_id", dto.AssignedEmployeeId ?? 0);
                p.Add("p_status", dto.Status ?? "Active");
                p.Add("p_gst_number", dto.GstNumber);
                p.Add("p_credit_limit", dto.CreditLimit ?? 0.00m);
                p.Add("p_notes", dto.Notes);
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_VisitCustomer_Save", p, commandType: CommandType.StoredProcedure);

                var error = p.Get<string>("p_error");
                var newId = p.Get<int?>("p_new_id") ?? 0;
                return (newId, error);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<VisitCustomerDto> GetVisitCustomerByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            return await conn.QuerySingleOrDefaultAsync<VisitCustomerDto>(
                "sp_VisitCustomer_GetById",
                new { p_company_id = companyId, p_id = id },
                commandType: CommandType.StoredProcedure
            );
        }

        public async Task<(IEnumerable<VisitCustomerDto> Items, int TotalCount)> GetAllVisitCustomersAsync(
            int companyId, string allowedUserIds, int filterEmployeeId, int routeId, string search, string status, string customerType, int stateId, int cityId, int page, int pageSize)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync(
                "sp_VisitCustomer_GetAll",
                new
                {
                    p_company_id = companyId,
                    p_allowed_user_ids = allowedUserIds ?? "",
                    p_filter_employee_id = filterEmployeeId,
                    p_route_id = routeId,
                    p_search = search ?? "",
                    p_status = status ?? "",
                    p_customer_type = customerType ?? "",
                    p_state_id = stateId,
                    p_city_id = cityId,
                    p_page = page,
                    p_page_size = pageSize
                },
                commandType: CommandType.StoredProcedure
            );

            var countResult = await multi.ReadSingleOrDefaultAsync<dynamic>();
            int totalCount = countResult != null ? (int)countResult.total_count : 0;
            var items = await multi.ReadAsync<VisitCustomerDto>();

            return (items, totalCount);
        }

        public async Task<string> DeleteVisitCustomerAsync(int companyId, int id, int userId)
        {
            using var conn = CreateConnection();
            try
            {
                await conn.ExecuteAsync(
                    "sp_VisitCustomer_Delete",
                    new { p_company_id = companyId, p_id = id, p_user_id = userId },
                    commandType: CommandType.StoredProcedure
                );
                return null;
            }
            catch (Exception ex)
            {
                return ex.Message;
            }
        }

        // ========================================================================
        // BEAT PLANS
        // ========================================================================
        
        public async Task<(int Id, string Error)> SaveBeatPlanAsync(int companyId, int id, SaveBeatPlanDto dto, int userId)
        {
            using var conn = CreateConnection();
            if (conn.State == ConnectionState.Closed) conn.Open();
            using var transaction = conn.BeginTransaction();

            try
            {
                var p = new DynamicParameters();
                p.Add("p_id", id);
                p.Add("p_company_id", companyId);
                p.Add("p_beat_name", dto.BeatName);
                p.Add("p_sales_executive_id", dto.SalesExecutiveId);
                p.Add("p_area", dto.Area);
                p.Add("p_route", dto.Route);
                p.Add("p_route_id", dto.RouteId ?? 0);
                p.Add("p_day_of_week", dto.DayOfWeek);
                p.Add("p_status", dto.Status);
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_BeatPlan_Save", p, transaction, commandType: CommandType.StoredProcedure);
                
                var newId = p.Get<int?>("p_new_id") ?? 0;

                // Save line items
                await conn.ExecuteAsync("sp_BeatPlanItems_Clear", new { p_beat_plan_id = newId }, transaction, commandType: CommandType.StoredProcedure);

                if (dto.Items != null)
                {
                    foreach (var item in dto.Items)
                    {
                        var ip = new DynamicParameters();
                        ip.Add("p_beat_plan_id", newId);
                        ip.Add("p_sequence_number", item.SequenceNumber);
                        ip.Add("p_dealer_id", item.DealerId);
                        ip.Add("p_customer_id", item.CustomerId);
                        ip.Add("p_visit_customer_id", item.VisitCustomerId);
                        ip.Add("p_visit_frequency", item.VisitFrequency);

                        await conn.ExecuteAsync("sp_BeatPlanItem_Save", ip, transaction, commandType: CommandType.StoredProcedure);
                    }
                }

                transaction.Commit();
                return (newId, null);
            }
            catch (Exception ex)
            {
                transaction.Rollback();
                return (0, ex.Message);
            }
        }

        public async Task<BeatPlanDto> GetBeatPlanByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            var query = @"
                SELECT b.*, CONCAT(u.first_name, ' ', u.last_name) AS SalesExecutiveName, vr.route_name AS RouteName
                FROM beat_plans b 
                LEFT JOIN company_users u ON b.sales_executive_id = u.id 
                LEFT JOIN visit_routes vr ON b.route_id = vr.id
                WHERE b.id = @id AND b.company_id = @companyId";
            var plan = await conn.QuerySingleOrDefaultAsync<BeatPlanDto>(query, new { id, companyId });
            
            if (plan != null)
            {
                var itemQuery = @"
                    SELECT i.*, d.dealer_name, c.customer_name, vc.customer_name AS visit_customer_name
                    FROM beat_plan_items i 
                    LEFT JOIN dealers d ON i.dealer_id = d.id 
                    LEFT JOIN customers c ON i.customer_id = c.id 
                    LEFT JOIN visit_customers vc ON i.visit_customer_id = vc.id
                    WHERE i.beat_plan_id = @id 
                    ORDER BY i.sequence_number";
                plan.Items = (await conn.QueryAsync<BeatPlanItemDto>(itemQuery, new { id })).ToList();
            }
            return plan;
        }

        public async Task<(IEnumerable<BeatPlanDto> Items, int TotalCount)> GetAllBeatPlansAsync(int companyId, string search, int page, int pageSize)
        {
            using var conn = CreateConnection();
            var offset = (page - 1) * pageSize;
            var searchFilter = string.IsNullOrEmpty(search) ? "" : $"AND (beat_name LIKE '%{search}%')";
            
            var countQuery = $"SELECT COUNT(*) FROM beat_plans WHERE company_id = @companyId {searchFilter}";
            var totalCount = await conn.ExecuteScalarAsync<int>(countQuery, new { companyId });

            var query = $@"
                SELECT b.*, CONCAT(u.first_name, ' ', u.last_name) AS SalesExecutiveName, vr.route_name AS RouteName
                FROM beat_plans b 
                LEFT JOIN company_users u ON b.sales_executive_id = u.id 
                LEFT JOIN visit_routes vr ON b.route_id = vr.id
                WHERE b.company_id = @companyId {searchFilter} 
                ORDER BY b.id DESC 
                LIMIT @pageSize OFFSET @offset";
            
            var items = await conn.QueryAsync<BeatPlanDto>(query, new { companyId, pageSize, offset });
            return (items, totalCount);
        }

        public async Task<string> DeleteBeatPlanAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            try {
                await conn.ExecuteAsync("DELETE FROM beat_plans WHERE id = @id AND company_id = @companyId", new { id, companyId });
                return null;
            } catch(Exception ex) {
                return ex.Message;
            }
        }

        // ========================================================================
        // VISITS
        // ========================================================================

        public async Task<(int Id, string VisitNumber, string Error)> SaveVisitAsync(int companyId, int id, SaveVisitDto dto, int userId)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_id", id);
                p.Add("p_company_id", companyId);
                p.Add("p_employee_id", dto.EmployeeId);
                p.Add("p_visit_date", dto.VisitDate);
                p.Add("p_visit_time", dto.VisitTime);
                p.Add("p_visit_type", dto.VisitType);
                p.Add("p_lead_id", dto.LeadId);
                p.Add("p_customer_id", dto.CustomerId);
                p.Add("p_visit_customer_id", dto.VisitCustomerId);
                p.Add("p_dealer_id", dto.DealerId);
                p.Add("p_route_id", dto.RouteId);
                p.Add("p_purpose", dto.Purpose);
                p.Add("p_priority", dto.Priority);
                p.Add("p_status", dto.Status);
                p.Add("p_remarks", dto.Remarks);
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_visit_number", dbType: DbType.String, size: 50, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_Visit_Save", p, commandType: CommandType.StoredProcedure);

                return (p.Get<int?>("p_new_id") ?? 0, p.Get<string>("p_visit_number"), null);
            }
            catch (Exception ex)
            {
                return (0, null, ex.Message);
            }
        }

        public async Task<string> UpdateVisitStatusAsync(int companyId, int id, string status, int userId)
        {
            using var conn = CreateConnection();
            try
            {
                await conn.ExecuteAsync("sp_Visit_UpdateStatus", new { p_company_id = companyId, p_id = id, p_status = status, p_user_id = userId }, commandType: CommandType.StoredProcedure);
                return null;
            }
            catch (Exception ex)
            {
                return ex.Message;
            }
        }

        public async Task<VisitDto> GetVisitByIdAsync(int companyId, int id)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Visit_GetById", new { p_company_id = companyId, p_id = id }, commandType: CommandType.StoredProcedure);

            var visit = await multi.ReadSingleOrDefaultAsync<VisitDto>();
            if (visit == null) return null;

            visit.CheckInOutDetails = await multi.ReadSingleOrDefaultAsync<VisitCheckInCheckOutDto>();
            visit.Notes = (await multi.ReadAsync<VisitNoteDto>()).ToList();
            visit.Photos = (await multi.ReadAsync<VisitPhotoDto>()).ToList();
            visit.Outcome = await multi.ReadSingleOrDefaultAsync<VisitOutcomeDto>();

            return visit;
        }

        public async Task<(IEnumerable<VisitDto> Items, int TotalCount)> GetAllVisitsAsync(
            int companyId, string allowedUserIds, int? employeeId, int? routeId, int? dealerId, int? visitCustomerId, string status, DateTime? fromDate, DateTime? toDate, int page, int pageSize)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync("sp_Visit_GetAll", new
            {
                p_company_id = companyId,
                p_allowed_user_ids = allowedUserIds ?? "",
                p_employee_id = employeeId ?? 0,
                p_route_id = routeId ?? 0,
                p_dealer_id = dealerId ?? 0,
                p_visit_customer_id = visitCustomerId ?? 0,
                p_status = status ?? "",
                p_from_date = fromDate,
                p_to_date = toDate,
                p_page = page,
                p_page_size = pageSize
            }, commandType: CommandType.StoredProcedure);

            var countResult = await multi.ReadSingleOrDefaultAsync<dynamic>();
            int totalCount = countResult != null ? (int)countResult.total_count : 0;
            var items = await multi.ReadAsync<VisitDto>();

            return (items, totalCount);
        }

        // ========================================================================
        // ACTIONS
        // ========================================================================

        public async Task<string> CheckInAsync(int companyId, int visitId, VisitCheckInRequest req)
        {
            using var conn = CreateConnection();
            try
            {
                await conn.ExecuteAsync("sp_Visit_CheckIn", new
                {
                    p_visit_id = visitId,
                    p_lat = req.Lat,
                    p_lng = req.Lng,
                    p_address = req.Address,
                    p_device_info = req.DeviceInfo
                }, commandType: CommandType.StoredProcedure);
                return null;
            }
            catch (Exception ex)
            {
                return ex.Message;
            }
        }

        public async Task<string> CheckOutAsync(int companyId, int visitId, VisitCheckOutRequest req)
        {
            using var conn = CreateConnection();
            try
            {
                await conn.ExecuteAsync("sp_Visit_CheckOut", new
                {
                    p_visit_id = visitId,
                    p_lat = req.Lat,
                    p_lng = req.Lng,
                    p_address = req.Address
                }, commandType: CommandType.StoredProcedure);
                return null;
            }
            catch (Exception ex)
            {
                return ex.Message;
            }
        }

        public async Task<(int Id, string Error)> SaveVisitNoteAsync(int companyId, int visitId, SaveVisitNoteRequest req, int userId)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_visit_id", visitId);
                p.Add("p_discussion_summary", req.DiscussionSummary);
                p.Add("p_requirements", req.Requirements);
                p.Add("p_competitor_info", req.CompetitorInfo);
                p.Add("p_next_action", req.NextAction);
                p.Add("p_follow_up_date", req.FollowUpDate);
                p.Add("p_remarks", req.Remarks);
                p.Add("p_user_id", userId);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_VisitNote_Save", p, commandType: CommandType.StoredProcedure);
                return (p.Get<int?>("p_new_id") ?? 0, null);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<(int Id, string Error)> SaveVisitOutcomeAsync(int companyId, int visitId, SaveVisitOutcomeRequest req)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_visit_id", visitId);
                p.Add("p_outcome", req.Outcome);
                p.Add("p_order_id", req.OrderId);
                p.Add("p_notes", req.Notes);
                p.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_VisitOutcome_Save", p, commandType: CommandType.StoredProcedure);
                return (p.Get<int?>("p_new_id") ?? 0, null);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<string> SaveVisitPhotoAsync(int companyId, int visitId, string photoType, string photoUrl, string description)
        {
            using var conn = CreateConnection();
            try
            {
                await conn.ExecuteAsync("INSERT INTO visit_photos (visit_id, photo_type, photo_url, description) VALUES (@visitId, @photoType, @photoUrl, @description)", 
                    new { visitId, photoType, photoUrl, description });
                return null;
            }
            catch (Exception ex)
            {
                return ex.Message;
            }
        }

        // ========================================================================
        // REVAMPED DASHBOARD V2
        // ========================================================================

        public async Task<VisitDashboardV2Dto> GetVisitDashboardV2Async(
            int companyId, string allowedUserIds, int filterEmployeeId, int routeId, DateTime? fromDate, DateTime? toDate)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync(
                "sp_Visit_Dashboard_V2",
                new
                {
                    p_company_id = companyId,
                    p_allowed_user_ids = allowedUserIds ?? "",
                    p_filter_employee_id = filterEmployeeId,
                    p_route_id = routeId,
                    p_from_date = fromDate,
                    p_to_date = toDate
                },
                commandType: CommandType.StoredProcedure
            );

            var dashboard = new VisitDashboardV2Dto();

            dashboard.Kpis = (await multi.ReadSingleOrDefaultAsync<VisitDashboardKpisDto>()) ?? new VisitDashboardKpisDto();
            dashboard.DailyTrend = (await multi.ReadAsync<VisitDailyTrendDto>()).ToList();
            dashboard.RoutePerformance = (await multi.ReadAsync<VisitRoutePerformanceDto>()).ToList();
            dashboard.OutcomeStats = (await multi.ReadAsync<VisitOutcomeStatDto>()).ToList();
            dashboard.RecentActivities = (await multi.ReadAsync<VisitRecentActivityDto>()).ToList();
            dashboard.TeamLeaderboard = (await multi.ReadAsync<VisitTeamLeaderboardDto>()).ToList();

            return dashboard;
        }

        // ========================================================================
        // FSO SHIFT ATTENDANCE
        // ========================================================================

        public async Task<(int Id, string Error)> PunchInAsync(int companyId, int employeeId, FsoPunchInRequest req)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_employee_id", employeeId);
                p.Add("p_lat", req.Lat);
                p.Add("p_lng", req.Lng);
                p.Add("p_address", req.Address);
                p.Add("p_start_km", req.StartOdometerKm);
                p.Add("p_start_photo_url", req.StartOdometerPhotoUrl);
                p.Add("p_attendance_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
                p.Add("p_err", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_FSO_PunchIn", p, commandType: CommandType.StoredProcedure);

                var err = p.Get<string>("p_err");
                var id = p.Get<int>("p_attendance_id");
                return (id, err);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<(decimal TotalKm, string Error)> PunchOutAsync(int companyId, int employeeId, FsoPunchOutRequest req)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_employee_id", employeeId);
                p.Add("p_lat", req.Lat);
                p.Add("p_lng", req.Lng);
                p.Add("p_address", req.Address);
                p.Add("p_end_km", req.EndOdometerKm);
                p.Add("p_end_photo_url", req.EndOdometerPhotoUrl);
                p.Add("p_total_km", dbType: DbType.Decimal, direction: ParameterDirection.Output);
                p.Add("p_err", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_FSO_PunchOut", p, commandType: CommandType.StoredProcedure);

                var err = p.Get<string>("p_err");
                var totalKm = p.Get<decimal>("p_total_km");
                return (totalKm, err);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<FsoAttendanceDto> GetTodayAttendanceAsync(int companyId, int employeeId)
        {
            using var conn = CreateConnection();
            return await conn.QueryFirstOrDefaultAsync<FsoAttendanceDto>(
                "sp_FSO_GetTodayAttendance",
                new { p_company_id = companyId, p_employee_id = employeeId },
                commandType: CommandType.StoredProcedure
            );
        }

        public async Task<IEnumerable<FsoAttendanceDto>> GetAttendanceHistoryAsync(int companyId, int employeeId, DateTime? fromDate, DateTime? toDate)
        {
            using var conn = CreateConnection();
            string sql = @"
                SELECT * FROM fso_attendance 
                WHERE company_id = @CompanyId 
                  AND (@EmployeeId = 0 OR employee_id = @EmployeeId)
                  AND (@FromDate IS NULL OR attendance_date >= @FromDate)
                  AND (@ToDate IS NULL OR attendance_date <= @ToDate)
                ORDER BY attendance_date DESC, id DESC";

            return await conn.QueryAsync<FsoAttendanceDto>(sql, new { CompanyId = companyId, EmployeeId = employeeId, FromDate = fromDate, ToDate = toDate });
        }

        // ========================================================================
        // FSO PAYMENTS & AUDIT
        // ========================================================================

        public async Task<(int Id, string Error)> SaveFieldPaymentAsync(int companyId, int employeeId, SaveFieldPaymentCollectionDto dto)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_company_id", companyId);
                p.Add("p_employee_id", employeeId);
                p.Add("p_visit_id", dto.VisitId ?? 0);
                p.Add("p_customer_type", dto.CustomerType ?? "Outlet");
                p.Add("p_visit_customer_id", dto.VisitCustomerId ?? 0);
                p.Add("p_dealer_id", dto.DealerId ?? 0);
                p.Add("p_amount", dto.Amount);
                p.Add("p_payment_mode", dto.PaymentMode ?? "Cash");
                p.Add("p_reference_number", dto.ReferenceNumber);
                p.Add("p_cheque_date", dto.ChequeDate);
                p.Add("p_bank_name", dto.BankName);
                p.Add("p_proof_photo_url", dto.ProofPhotoUrl);
                p.Add("p_notes", dto.Notes);
                p.Add("p_collection_id", dbType: DbType.Int32, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_FieldPayment_Save", p, commandType: CommandType.StoredProcedure);

                var newId = p.Get<int>("p_collection_id");
                return (newId, null);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<IEnumerable<FieldPaymentCollectionDto>> GetFieldPaymentsAsync(int companyId, int? employeeId, int? visitId, DateTime? fromDate, DateTime? toDate)
        {
            using var conn = CreateConnection();
            string sql = @"
                SELECT 
                    fpc.*,
                    TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS EmployeeName,
                    COALESCE(vc.customer_name, d.dealer_name, c.customer_name, 'Unknown') AS CustomerName
                FROM field_payment_collections fpc
                LEFT JOIN company_users u ON u.id = fpc.employee_id
                LEFT JOIN visit_customers vc ON vc.id = fpc.visit_customer_id
                LEFT JOIN dealers d ON d.id = fpc.dealer_id
                LEFT JOIN customers c ON c.id = fpc.customer_id
                WHERE fpc.company_id = @CompanyId
                  AND (@EmployeeId IS NULL OR fpc.employee_id = @EmployeeId)
                  AND (@VisitId IS NULL OR fpc.visit_id = @VisitId)
                  AND (@FromDate IS NULL OR DATE(fpc.collection_date) >= @FromDate)
                  AND (@ToDate IS NULL OR DATE(fpc.collection_date) <= @ToDate)
                ORDER BY fpc.collection_date DESC";

            return await conn.QueryAsync<FieldPaymentCollectionDto>(sql, new { CompanyId = companyId, EmployeeId = employeeId, VisitId = visitId, FromDate = fromDate, ToDate = toDate });
        }

        public async Task<(int Id, string Error)> SaveVisitAuditAsync(int companyId, int visitId, SaveVisitInStoreAuditDto dto)
        {
            using var conn = CreateConnection();
            try
            {
                var p = new DynamicParameters();
                p.Add("p_visit_id", visitId);
                p.Add("p_company_id", companyId);
                p.Add("p_stock_check_completed", dto.StockCheckCompleted ? 1 : 0);
                p.Add("p_stock_units_observed", dto.StockUnitsObserved);
                p.Add("p_shelf_display", dto.ShelfDisplayCleanliness ?? "Good");
                p.Add("p_competitor_brand", dto.CompetitorBrandObserved);
                p.Add("p_competitor_price", dto.CompetitorPriceNoted);
                p.Add("p_feedback", dto.CustomerFeedback);
                p.Add("p_photo_url", dto.AuditPhotoUrl);
                p.Add("p_audit_id", dbType: DbType.Int32, direction: ParameterDirection.Output);

                await conn.ExecuteAsync("sp_VisitAudit_Save", p, commandType: CommandType.StoredProcedure);

                var newId = p.Get<int>("p_audit_id");
                return (newId, null);
            }
            catch (Exception ex)
            {
                return (0, ex.Message);
            }
        }

        public async Task<VisitInStoreAuditDto> GetVisitAuditAsync(int companyId, int visitId)
        {
            using var conn = CreateConnection();
            string sql = "SELECT * FROM visit_in_store_audits WHERE company_id = @CompanyId AND visit_id = @VisitId ORDER BY id DESC LIMIT 1";
            return await conn.QueryFirstOrDefaultAsync<VisitInStoreAuditDto>(sql, new { CompanyId = companyId, VisitId = visitId });
        }

        // ========================================================================
        // FSO EOD & MANAGER TELEMETRY
        // ========================================================================

        public async Task<FsoEodSummaryDto> GetEODSummaryAsync(int companyId, int employeeId, DateTime? date)
        {
            using var conn = CreateConnection();
            using var multi = await conn.QueryMultipleAsync(
                "sp_FSO_GetEODSummary",
                new { p_company_id = companyId, p_employee_id = employeeId, p_date = date },
                commandType: CommandType.StoredProcedure
            );

            var summary = new FsoEodSummaryDto();
            summary.Attendance = await multi.ReadFirstOrDefaultAsync<FsoAttendanceDto>();
            summary.Visits = (await multi.ReadFirstOrDefaultAsync<FsoVisitsScorecardDto>()) ?? new FsoVisitsScorecardDto();
            summary.Orders = (await multi.ReadFirstOrDefaultAsync<FsoOrdersScorecardDto>()) ?? new FsoOrdersScorecardDto();
            summary.Collections = (await multi.ReadFirstOrDefaultAsync<FsoCollectionsScorecardDto>()) ?? new FsoCollectionsScorecardDto();

            return summary;
        }

        public async Task<IEnumerable<FsoManagerTelemetryDto>> GetManagerTelemetryAsync(int companyId, DateTime? date)
        {
            using var conn = CreateConnection();
            return await conn.QueryAsync<FsoManagerTelemetryDto>(
                "sp_FSO_GetManagerTelemetry",
                new { p_company_id = companyId, p_date = date },
                commandType: CommandType.StoredProcedure
            );
        }

        // ========================================================================
        // FIELD SALES ORDER BOOKING & APPROVAL
        // ========================================================================

        public async Task<(int OrderId, string OrderNumber, string Error)> SaveFieldOrderAsync(int companyId, int employeeId, SaveFieldOrderDto dto)
        {
            using var conn = CreateConnection();
            if (conn.State == ConnectionState.Closed) conn.Open();
            using var tx = conn.BeginTransaction();

            try
            {
                string orderNumber = $"ORD-FLD-{DateTime.UtcNow:yyyyMMdd}-{new Random().Next(1000, 9999)}";
                decimal totalQty = dto.Items.Sum(i => i.Quantity);
                decimal subtotal = dto.Items.Sum(i => i.Quantity * i.UnitPrice);
                decimal discountAmt = subtotal * (dto.DiscountPercent / 100m);
                decimal taxAmt = (subtotal - discountAmt) * 0.18m; // Default 18% GST
                decimal netAmount = (subtotal - discountAmt) + taxAmt;

                bool requiresApproval = dto.DiscountPercent > 5.0m;
                string approvalStatus = requiresApproval ? "PendingApproval" : "AutoApproved";

                string insertOrderSql = @"
                    INSERT INTO orders (
                        company_id, order_number, order_source, visit_id, order_date,
                        order_type, dealer_id, customer_id, sales_executive_id,
                        order_status, total_qty, total_amount, discount_percent,
                        discount_amount, tax_amount, net_amount, requires_approval,
                        approval_status, remarks, created_by, created_at
                    ) VALUES (
                        @CompanyId, @OrderNumber, 'FIELD_SALES', @VisitId, CURDATE(),
                        'B2B', @DealerId, @VisitCustomerId, @EmployeeId,
                        @OrderStatus, @TotalQty, @TotalAmount, @DiscountPercent,
                        @DiscountAmount, @TaxAmount, @NetAmount, @RequiresApproval,
                        @ApprovalStatus, @Remarks, @EmployeeId, NOW()
                    );
                    SELECT LAST_INSERT_ID();";

                int orderId = await conn.ExecuteScalarAsync<int>(insertOrderSql, new
                {
                    CompanyId = companyId,
                    OrderNumber = orderNumber,
                    VisitId = dto.VisitId,
                    DealerId = dto.DealerId,
                    VisitCustomerId = dto.VisitCustomerId,
                    EmployeeId = employeeId,
                    OrderStatus = requiresApproval ? "Draft" : "Confirmed",
                    TotalQty = totalQty,
                    TotalAmount = subtotal,
                    DiscountPercent = dto.DiscountPercent,
                    DiscountAmount = discountAmt,
                    TaxAmount = taxAmt,
                    NetAmount = netAmount,
                    RequiresApproval = requiresApproval ? 1 : 0,
                    ApprovalStatus = approvalStatus,
                    Remarks = $"[FIELD SALES SPOT ORDER] {dto.Notes}"
                }, tx);

                // Insert Items
                string insertItemSql = @"
                    INSERT INTO order_items (
                        order_id, product_id, quantity, unit_price, discount_percent,
                        discount_amount, tax_percent, tax_amount, total_price, net_price
                    ) VALUES (
                        @OrderId, @ProductId, @Quantity, @UnitPrice, @DiscountPercent,
                        @DiscountAmount, @TaxPercent, @TaxAmount, @TotalPrice, @NetPrice
                    );";

                foreach (var item in dto.Items)
                {
                    decimal lineTotal = item.Quantity * item.UnitPrice;
                    decimal lineDisc = lineTotal * (item.DiscountPercent / 100m);
                    decimal lineTax = (lineTotal - lineDisc) * (item.TaxPercent / 100m);
                    decimal lineNet = (lineTotal - lineDisc) + lineTax;

                    await conn.ExecuteAsync(insertItemSql, new
                    {
                        OrderId = orderId,
                        ProductId = item.ProductId,
                        Quantity = item.Quantity,
                        UnitPrice = item.UnitPrice,
                        DiscountPercent = item.DiscountPercent,
                        DiscountAmount = lineDisc,
                        TaxPercent = item.TaxPercent,
                        TaxAmount = lineTax,
                        TotalPrice = lineTotal,
                        NetPrice = lineNet
                    }, tx);
                }

                tx.Commit();
                return (orderId, orderNumber, null);
            }
            catch (Exception ex)
            {
                tx.Rollback();
                return (0, null, ex.Message);
            }
        }

        public async Task<string> ApproveFieldOrderAsync(int companyId, int orderId, int managerId, string notes)
        {
            using var conn = CreateConnection();
            try
            {
                string sql = @"
                    UPDATE orders SET
                        approval_status = 'Approved',
                        approved_by = @ManagerId,
                        approved_at = NOW(),
                        approval_notes = @Notes,
                        order_status = 'Confirmed'
                    WHERE id = @OrderId AND company_id = @CompanyId";

                int affected = await conn.ExecuteAsync(sql, new { CompanyId = companyId, OrderId = orderId, ManagerId = managerId, Notes = notes });
                return affected > 0 ? null : "Order not found or update failed.";
            }
            catch (Exception ex)
            {
                return ex.Message;
            }
        }

        public async Task<(int CreatedCount, string Error)> BulkSaveVisitsAsync(int companyId, BulkSaveVisitDto dto, int userId)
        {
            if (dto == null || dto.Visits == null || !dto.Visits.Any())
            {
                return (0, "No visits provided.");
            }

            using var conn = CreateConnection();
            conn.Open();
            using var trans = conn.BeginTransaction();
            try
            {
                int created = 0;
                var random = new Random();

                foreach (var item in dto.Visits)
                {
                    var visitNumber = $"VIS-{item.VisitDate:yyyyMMdd}-{random.Next(10000, 99999)}";
                    var query = @"
                        INSERT INTO visits (
                            company_id, visit_number, employee_id, visit_date, visit_time,
                            visit_type, lead_id, customer_id, visit_customer_id, dealer_id,
                            route_id, purpose, priority, status, remarks, created_by, updated_by
                        ) VALUES (
                            @companyId, @visitNumber, @employeeId, @visitDate, @visitTime,
                            @visitType, @leadId, @customerId, @visitCustomerId, @dealerId,
                            @routeId, @purpose, @priority, @status, @remarks, @userId, @userId
                        )";

                    await conn.ExecuteAsync(query, new
                    {
                        companyId,
                        visitNumber,
                        employeeId = dto.EmployeeId > 0 ? dto.EmployeeId : userId,
                        visitDate = item.VisitDate.Date,
                        visitTime = item.VisitTime,
                        visitType = string.IsNullOrEmpty(item.VisitType) ? "Visit Customer" : item.VisitType,
                        leadId = item.LeadId,
                        customerId = item.CustomerId,
                        visitCustomerId = item.VisitCustomerId,
                        dealerId = item.DealerId,
                        routeId = item.RouteId,
                        purpose = item.Purpose ?? "Order Collection & Relationship",
                        priority = string.IsNullOrEmpty(item.Priority) ? "Medium" : item.Priority,
                        status = string.IsNullOrEmpty(item.Status) ? "Planned" : item.Status,
                        remarks = item.Remarks ?? "Bulk planned visit",
                        userId
                    }, trans);

                    created++;
                }

                trans.Commit();
                return (created, null);
            }
            catch (Exception ex)
            {
                trans.Rollback();
                return (0, ex.Message);
            }
        }
    }
}
