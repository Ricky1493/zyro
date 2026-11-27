#nullable disable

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
    public class Phase2CrmRepositories : IPhase2CrmRepositories
    {
        private readonly string _connectionString;

        public Phase2CrmRepositories(string connectionString)
        {
            _connectionString = connectionString;
            Dapper.DefaultTypeMap.MatchNamesWithUnderscores = true;
        }

        private IDbConnection CreateConnection()
        {
            return new MySqlConnection(_connectionString);
        }

        public async Task<(int Id, string Error)> SaveLeadAsync(CrmLeadDto dto, int userId)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_id", dto.Id);
            parameters.Add("p_company_id", dto.CompanyId);
            parameters.Add("p_lead_code", dto.LeadCode);
            parameters.Add("p_lead_name", dto.LeadName);
            parameters.Add("p_designation", dto.Designation);
            parameters.Add("p_company_name", dto.CompanyName);
            parameters.Add("p_contact_person", dto.ContactPerson);
            parameters.Add("p_mobile", dto.Mobile);
            parameters.Add("p_alternate_mobile", dto.AlternateMobile);
            parameters.Add("p_email", dto.Email);
            parameters.Add("p_industry", dto.Industry);
            parameters.Add("p_website", dto.Website);
            parameters.Add("p_address", dto.Address);
            parameters.Add("p_city", dto.City);
            parameters.Add("p_state", dto.State);
            parameters.Add("p_requirement", dto.Requirement);
            parameters.Add("p_source", dto.Source);
            parameters.Add("p_status", dto.Status);
            parameters.Add("p_assigned_employee_id", dto.AssignedEmployeeId);
            parameters.Add("p_remarks", dto.Remarks);
            parameters.Add("p_user_id", userId);
            
            if (dto.CreatedAt > DateTime.MinValue)
                parameters.Add("p_created_at", dto.CreatedAt);
            else
                parameters.Add("p_created_at", null);
            
            parameters.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_Crm_Lead_Save", parameters, commandType: CommandType.StoredProcedure);

            int newId = parameters.Get<int?>("p_new_id") ?? 0;
            string error = parameters.Get<string>("p_error");

            if (newId > 0 && string.IsNullOrEmpty(error))
            {
                const string qualSql = @"
                    UPDATE crm_leads
                    SET budget_amount = @BudgetAmount,
                        purchase_timeline = @PurchaseTimeline,
                        decision_maker_name = @DecisionMakerName,
                        decision_maker_role = @DecisionMakerRole,
                        product_interests = @ProductInterests
                    WHERE id = @Id AND company_id = @CompanyId";
                await connection.ExecuteAsync(qualSql, new
                {
                    Id = newId,
                    CompanyId = dto.CompanyId,
                    dto.BudgetAmount,
                    dto.PurchaseTimeline,
                    dto.DecisionMakerName,
                    dto.DecisionMakerRole,
                    dto.ProductInterests
                });
            }

            return (newId, error);
        }

        public async Task<CrmLeadDetailsDto> GetLeadByIdAsync(int companyId, int leadId)
        {
            using var connection = CreateConnection();
            var parameters = new { p_company_id = companyId, p_id = leadId };

            using var multi = await connection.QueryMultipleAsync("sp_Crm_Lead_GetById", parameters, commandType: CommandType.StoredProcedure);
            
            var details = new CrmLeadDetailsDto();
            details.Lead = await multi.ReadSingleOrDefaultAsync<CrmLeadDto>();
            
            if (details.Lead != null)
            {
                details.FollowUps = (await multi.ReadAsync<CrmLeadFollowUpDto>()).ToList();
                details.Timeline = (await multi.ReadAsync<CrmLeadTimelineDto>()).ToList();

                // Notes (result set 4)
                if (!multi.IsConsumed)
                    details.Notes = (await multi.ReadAsync<CrmLeadNoteDto>()).ToList();

                // Documents (result set 5)
                if (!multi.IsConsumed)
                    details.Documents = (await multi.ReadAsync<CrmLeadDocumentDto>()).ToList();

                // Populate NextFollowUpDate on Lead DTO from upcoming/latest follow-up if not set by SP
                if (details.Lead.NextFollowUpDate == null && details.FollowUps.Any())
                {
                    details.Lead.NextFollowUpDate = details.FollowUps
                        .Where(f => f.NextFollowUpDate.HasValue && (string.IsNullOrEmpty(f.OutcomeStatus) || f.OutcomeStatus == "Pending"))
                        .OrderByDescending(f => f.Id)
                        .Select(f => f.NextFollowUpDate)
                        .FirstOrDefault()
                        ?? details.FollowUps
                            .Where(f => f.NextFollowUpDate.HasValue)
                            .OrderByDescending(f => f.Id)
                            .Select(f => f.NextFollowUpDate)
                            .FirstOrDefault();
                }
            }

            return details;
        }

        public async Task<(IEnumerable<CrmLeadDto> Items, int TotalCount)> GetAllLeadsAsync(int companyId, string search, string status, int assignedEmployeeId, int page, int pageSize, string source = "", DateTime? fromDate = null, DateTime? toDate = null)
        {
            using var connection = CreateConnection();
            var parameters = new { 
                p_company_id = companyId, 
                p_search = search,
                p_status = status,
                p_assigned_employee_id = assignedEmployeeId,
                p_page = page,
                p_page_size = pageSize,
                p_source = source,
                p_from_date = fromDate,
                p_to_date = toDate
            };

            using var multi = await connection.QueryMultipleAsync("sp_Crm_Lead_GetAll", parameters, commandType: CommandType.StoredProcedure);
            
            int totalCount = await multi.ReadSingleOrDefaultAsync<int>();
            var items = (await multi.ReadAsync<CrmLeadDto>()).ToList();

            foreach (var lead in items)
            {
                lead.LeadAgeDays = Math.Max(0, (DateTime.UtcNow.Date - lead.CreatedAt.Date).Days);
                lead.AgingBucket = lead.LeadAgeDays <= 7 ? "fresh" : lead.LeadAgeDays <= 15 ? "active" : lead.LeadAgeDays <= 30 ? "stagnant" : "rotten";

                int score = 30; // base score
                if (!string.IsNullOrWhiteSpace(lead.Mobile)) score += 15;
                if (!string.IsNullOrWhiteSpace(lead.Email)) score += 15;
                if (!string.IsNullOrWhiteSpace(lead.CompanyName)) score += 10;
                if (!string.IsNullOrWhiteSpace(lead.Requirement)) score += 10;
                if (lead.Status == "Interested") score += 10;
                else if (lead.Status == "Follow-Up") score += 15;
                else if (lead.Status == "Quotation Sent") score += 20;
                else if (lead.Status == "Convert to Deal" || lead.Status == "Converted") score += 30;
                else if (lead.Status == "Lost") score = 10;

                lead.LeadScore = Math.Min(100, Math.Max(0, score));
                lead.LeadGrade = lead.LeadScore >= 70 ? "Hot" : lead.LeadScore >= 45 ? "Warm" : "Cold";
            }

            return (items, totalCount);
        }

        public async Task<string> UpdateLeadStatusAsync(int companyId, int leadId, string status, int userId)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_company_id", companyId);
            parameters.Add("p_lead_id", leadId);
            parameters.Add("p_status", status);
            parameters.Add("p_user_id", userId);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_Crm_Lead_UpdateStatus", parameters, commandType: CommandType.StoredProcedure);
            var err = parameters.Get<string>("p_error");

            // Auto-sync associated deals when lead is marked Won or Converted
            if (string.IsNullOrEmpty(err) && (status == "Won" || status == "Convert to Deal" || status == "Converted"))
            {
                try
                {
                    await connection.ExecuteAsync(@"
                        UPDATE crm_deals d
                        JOIN crm_pipeline_stages s ON s.company_id = d.company_id AND s.is_won = 1
                        SET d.stage_id = s.id, d.status = 'Won', d.win_probability = 100
                        WHERE d.company_id = @companyId AND d.lead_id = @leadId AND d.status != 'Won';
                    ", new { companyId, leadId });
                }
                catch { }
            }

            return err;
        }

        public async Task<string> AssignLeadAsync(int companyId, int leadId, int employeeId, int userId)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_company_id", companyId);
            parameters.Add("p_lead_id", leadId);
            parameters.Add("p_employee_id", employeeId);
            parameters.Add("p_user_id", userId);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_Crm_Lead_Assign", parameters, commandType: CommandType.StoredProcedure);
            return parameters.Get<string>("p_error");
        }

        public async Task<string> SaveFollowUpAsync(CrmLeadFollowUpDto dto, int userId)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_company_id", dto.CompanyId);
            parameters.Add("p_lead_id", dto.LeadId);
            parameters.Add("p_followup_type", dto.FollowUpType);
            parameters.Add("p_followup_date", dto.FollowUpDate);
            parameters.Add("p_next_followup_date", dto.NextFollowUpDate);
            parameters.Add("p_remarks", dto.Remarks);
            parameters.Add("p_user_id", userId);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_Crm_FollowUp_Save", parameters, commandType: CommandType.StoredProcedure);
            return parameters.Get<string>("p_error");
        }

        public async Task<CrmDashboardMetricsDto> GetDashboardMetricsAsync(int companyId, int employeeId)
        {
            using var connection = CreateConnection();
            var parameters = new { p_company_id = companyId, p_employee_id = employeeId };

            using var multi = await connection.QueryMultipleAsync("sp_Crm_Dashboard_GetMetrics", parameters, commandType: CommandType.StoredProcedure);
            
            var metrics = await multi.ReadSingleOrDefaultAsync<CrmDashboardMetricsDto>() ?? new CrmDashboardMetricsDto();
            
            metrics.Funnel = (await multi.ReadAsync<ChartDataDto>()).ToList();
            metrics.SourceDistribution = (await multi.ReadAsync<ChartDataDto>()).ToList();

            return metrics;
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmLeadReportDto>> GetLeadReportAsync(int companyId)
        {
            using var connection = CreateConnection();
            var sql = "SELECT status AS Status, COUNT(*) AS Count FROM crm_leads WHERE company_id = @CompanyId GROUP BY status";
            return await connection.QueryAsync<CRMCommerce.MODEL.DTOs.Reports.CrmLeadReportDto>(sql, new { CompanyId = companyId });
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmEmployeeReportDto>> GetEmployeeReportAsync(int companyId)
        {
            using var connection = CreateConnection();
            var sql = @"
                SELECT 
                    CONCAT(cu.first_name, ' ', cu.last_name) AS EmployeeName, 
                    COUNT(l.id) AS AssignedLeads,
                    SUM(CASE WHEN l.status IN ('Convert to Deal', 'Converted') THEN 1 ELSE 0 END) AS ConvertedLeads
                FROM company_users cu
                LEFT JOIN crm_leads l ON cu.id = l.assigned_employee_id AND l.company_id = @CompanyId
                WHERE cu.company_id = @CompanyId
                GROUP BY cu.id
                HAVING AssignedLeads > 0
                ORDER BY AssignedLeads DESC";
            return await connection.QueryAsync<CRMCommerce.MODEL.DTOs.Reports.CrmEmployeeReportDto>(sql, new { CompanyId = companyId });
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmLeadSourceReportDto>> GetLeadSourceReportAsync(int companyId)
        {
            using var connection = CreateConnection();
            var sql = "SELECT source AS Source, COUNT(*) AS Count FROM crm_leads WHERE company_id = @CompanyId GROUP BY source";
            return await connection.QueryAsync<CRMCommerce.MODEL.DTOs.Reports.CrmLeadSourceReportDto>(sql, new { CompanyId = companyId });
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmConversionReportDto>> GetConversionReportAsync(int companyId)
        {
            using var connection = CreateConnection();
            var sql = @"
                SELECT 
                    DATE_FORMAT(created_at, '%Y-%m') AS Month,
                    COUNT(*) AS TotalLeads,
                    SUM(CASE WHEN status IN ('Convert to Deal', 'Converted') THEN 1 ELSE 0 END) AS ConvertedLeads,
                    (SUM(CASE WHEN status IN ('Convert to Deal', 'Converted') THEN 1 ELSE 0 END) / COUNT(*)) * 100 AS ConversionRate
                FROM crm_leads 
                WHERE company_id = @CompanyId
                GROUP BY DATE_FORMAT(created_at, '%Y-%m')
                ORDER BY Month DESC
                LIMIT 12";
            return await connection.QueryAsync<CRMCommerce.MODEL.DTOs.Reports.CrmConversionReportDto>(sql, new { CompanyId = companyId });
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmTopProductReportDto>> GetTopProductsReportAsync(int companyId)
        {
            using var connection = CreateConnection();
            var sql = @"
                SELECT
                    MAX(product_id) AS ProductId,
                    item_name AS ProductName,
                    MAX(COALESCE(sku, '')) AS Sku,
                    COUNT(DISTINCT ref_id) AS DealCount,
                    SUM(qty) AS TotalQuantity,
                    SUM(rev) AS TotalRevenue
                FROM (
                    SELECT
                        qi.product_id,
                        CONVERT(TRIM(qi.item_name) USING utf8mb4) COLLATE utf8mb4_unicode_ci AS item_name,
                        CONVERT(COALESCE(qi.sku, '') USING utf8mb4) COLLATE utf8mb4_unicode_ci AS sku,
                        CONVERT(CONCAT('Q-', q.id) USING utf8mb4) COLLATE utf8mb4_unicode_ci AS ref_id,
                        COALESCE(qi.quantity, 0) AS qty,
                        COALESCE(qi.line_total, qi.quantity * qi.unit_price) AS rev
                    FROM crm_quotation_items qi
                    JOIN crm_quotations q ON qi.quotation_id = q.id
                    WHERE q.company_id = @CompanyId
                      AND q.status IN ('Accepted', 'Approved', 'Sent')
                      AND NULLIF(TRIM(qi.item_name), '') IS NOT NULL
                    UNION ALL
                    SELECT
                        dp.product_id,
                        CONVERT(TRIM(dp.item_name) USING utf8mb4) COLLATE utf8mb4_unicode_ci AS item_name,
                        CONVERT(COALESCE(dp.sku, '') USING utf8mb4) COLLATE utf8mb4_unicode_ci AS sku,
                        CONVERT(CONCAT('D-', d.id) USING utf8mb4) COLLATE utf8mb4_unicode_ci AS ref_id,
                        COALESCE(dp.expected_quantity, 0) AS qty,
                        COALESCE(dp.expected_quantity * dp.target_price, 0) AS rev
                    FROM crm_deal_products dp
                    JOIN crm_deals d ON dp.deal_id = d.id
                    WHERE d.company_id = @CompanyId
                      AND d.status = 'Won'
                      AND NULLIF(TRIM(dp.item_name), '') IS NOT NULL
                      AND NOT EXISTS (
                          SELECT 1 FROM crm_quotations q2
                          WHERE q2.deal_id = d.id AND q2.status IN ('Accepted', 'Approved', 'Sent')
                      )
                ) combined
                GROUP BY item_name
                ORDER BY TotalRevenue DESC, TotalQuantity DESC
                LIMIT 50";
            return await connection.QueryAsync<CRMCommerce.MODEL.DTOs.Reports.CrmTopProductReportDto>(sql, new { CompanyId = companyId });
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto>> GetLeadProductsAsync(int companyId, int leadId)
        {
            using var connection = CreateConnection();
            const string sql = @"
                SELECT lp.id AS Id,
                       lp.lead_id AS LeadId,
                       lp.product_id AS ProductId,
                       COALESCE(NULLIF(TRIM(lp.item_name), ''), p.product_name, '') AS ItemName,
                       COALESCE(NULLIF(TRIM(lp.sku), ''), p.sku, '') AS Sku,
                       lp.expected_quantity AS ExpectedQuantity,
                       lp.unit AS Unit,
                       CASE WHEN lp.target_price > 0 THEN lp.target_price ELSE COALESCE(p.selling_price, 0) END AS TargetPrice,
                       lp.notes AS Notes,
                       (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = lp.product_id ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS ImageUrl,
                       COALESCE(p.gst_rate, 18) AS TaxRate
                FROM crm_lead_products lp
                LEFT JOIN products p ON p.id = lp.product_id
                WHERE lp.company_id = @CompanyId AND lp.lead_id = @LeadId
                ORDER BY lp.id ASC";
            return await connection.QueryAsync<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto>(sql, new { CompanyId = companyId, LeadId = leadId });
        }

        public async Task<int> SaveLeadProductAsync(int companyId, int leadId, CRMCommerce.MODEL.DTOs.Deals.LeadProductDto req)
        {
            using var connection = CreateConnection();
            const string sql = @"
                INSERT INTO crm_lead_products (company_id, lead_id, product_id, item_name, sku, expected_quantity, unit, target_price, notes, created_at)
                VALUES (@CompanyId, @LeadId, @ProductId, @ItemName, @Sku, @ExpectedQuantity, @Unit, @TargetPrice, @Notes, NOW());
                SELECT LAST_INSERT_ID();";
            return await connection.ExecuteScalarAsync<int>(sql, new
            {
                CompanyId = companyId,
                LeadId = leadId,
                req.ProductId,
                req.ItemName,
                Sku = req.Sku ?? string.Empty,
                ExpectedQuantity = req.ExpectedQuantity > 0 ? req.ExpectedQuantity : 1,
                Unit = string.IsNullOrWhiteSpace(req.Unit) ? "Nos" : req.Unit,
                req.TargetPrice,
                Notes = req.Notes ?? "Linked product"
            });
        }

        public async Task SyncLeadProductsAsync(int companyId, int leadId, List<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto> items)
        {
            using var connection = CreateConnection();
            await connection.ExecuteAsync("DELETE FROM crm_lead_products WHERE company_id = @CompanyId AND lead_id = @LeadId", new { CompanyId = companyId, LeadId = leadId });
            if (items == null || items.Count == 0) return;
            const string sql = @"
                INSERT INTO crm_lead_products (company_id, lead_id, product_id, item_name, sku, expected_quantity, unit, target_price, notes, created_at)
                VALUES (@CompanyId, @LeadId, @ProductId, @ItemName, @Sku, @ExpectedQuantity, @Unit, @TargetPrice, @Notes, NOW());";
            foreach (var req in items)
            {
                if (string.IsNullOrWhiteSpace(req.ItemName)) continue;
                await connection.ExecuteAsync(sql, new
                {
                    CompanyId = companyId,
                    LeadId = leadId,
                    req.ProductId,
                    req.ItemName,
                    Sku = req.Sku ?? string.Empty,
                    ExpectedQuantity = req.ExpectedQuantity > 0 ? req.ExpectedQuantity : 1,
                    Unit = string.IsNullOrWhiteSpace(req.Unit) ? "Nos" : req.Unit,
                    req.TargetPrice,
                    Notes = req.Notes ?? "Linked product"
                });
            }
        }

        public async Task<bool> DeleteLeadProductAsync(int companyId, int leadId, int rowId)
        {
            using var connection = CreateConnection();
            var rows = await connection.ExecuteAsync("DELETE FROM crm_lead_products WHERE id = @RowId AND company_id = @CompanyId AND lead_id = @LeadId", new { RowId = rowId, CompanyId = companyId, LeadId = leadId });
            return rows > 0;
        }

        public async Task<string> DeleteLeadAsync(int companyId, int leadId)
        {
            try
            {
                using var connection = CreateConnection();
                var sql = "DELETE FROM crm_leads WHERE id = @LeadId AND company_id = @CompanyId";
                var rows = await connection.ExecuteAsync(sql, new { LeadId = leadId, CompanyId = companyId });
                if (rows == 0) return "Lead not found or already deleted.";
                return null;
            }
            catch (System.Exception ex)
            {
                return "Failed to delete lead. Note: If this lead has related data (like follow-ups), it cannot be deleted.";
            }
        }

        public async Task<(int Id, string Error)> SaveLeadNoteAsync(SaveCrmLeadNoteDto dto, int userId)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_company_id", dto.CompanyId);
            parameters.Add("p_lead_id", dto.LeadId);
            parameters.Add("p_note", dto.Note);
            parameters.Add("p_user_id", userId);
            parameters.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_CrmNote_Save", parameters, commandType: CommandType.StoredProcedure);

            int newId = parameters.Get<int?>("p_new_id") ?? 0;
            string error = parameters.Get<string>("p_error");
            return (newId, error);
        }

        public async Task<string> DeleteLeadNoteAsync(int companyId, int noteId)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_company_id", companyId);
            parameters.Add("p_note_id", noteId);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_CrmNote_Delete", parameters, commandType: CommandType.StoredProcedure);
            return parameters.Get<string>("p_error");
        }

        public async Task<(int Id, string Error)> UploadLeadDocumentAsync(int companyId, int leadId, string fileName, string fileUrl, string fileType, int fileSize, int userId)
        {
            using var connection = CreateConnection();
            var sql = @"INSERT INTO crm_lead_documents 
                        (company_id, lead_id, file_name, file_url, file_type, file_size, uploaded_by)
                        VALUES (@CompanyId, @LeadId, @FileName, @FileUrl, @FileType, @FileSize, @UserId);
                        SELECT LAST_INSERT_ID();";
            var newId = await connection.ExecuteScalarAsync<int>(sql, new
            {
                CompanyId = companyId,
                LeadId = leadId,
                FileName = fileName,
                FileUrl = fileUrl,
                FileType = fileType,
                FileSize = fileSize,
                UserId = userId
            });
            return (newId, null);
        }

        public async Task<string> DeleteLeadDocumentAsync(int companyId, int docId)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_company_id", companyId);
            parameters.Add("p_doc_id", docId);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_CrmDoc_Delete", parameters, commandType: CommandType.StoredProcedure);
            return parameters.Get<string>("p_error");
        }

        public async Task<(int Id, string Error)> SaveStateAsync(CompanyStateDto dto)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_id", dto.Id);
            parameters.Add("p_company_id", dto.CompanyId);
            parameters.Add("p_state_name", dto.StateName);
            parameters.Add("p_is_active", dto.IsActive);
            parameters.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_State_Save", parameters, commandType: CommandType.StoredProcedure);

            int newId = parameters.Get<int?>("p_new_id") ?? 0;
            string error = parameters.Get<string>("p_error");
            return (newId, error);
        }

        public async Task<IEnumerable<CompanyStateDto>> GetAllStatesAsync(int companyId)
        {
            using var connection = CreateConnection();
            return await connection.QueryAsync<CompanyStateDto>("sp_State_GetAll", new { p_company_id = companyId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<string> DeleteStateAsync(int companyId, int id)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_id", id);
            parameters.Add("p_company_id", companyId);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_State_Delete", parameters, commandType: CommandType.StoredProcedure);
            return parameters.Get<string>("p_error");
        }

        public async Task<(int Id, string Error)> SaveCityAsync(CompanyCityDto dto)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_id", dto.Id);
            parameters.Add("p_company_id", dto.CompanyId);
            parameters.Add("p_state_id", dto.StateId);
            parameters.Add("p_city_name", dto.CityName);
            parameters.Add("p_is_active", dto.IsActive);
            parameters.Add("p_new_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_City_Save", parameters, commandType: CommandType.StoredProcedure);

            int newId = parameters.Get<int?>("p_new_id") ?? 0;
            string error = parameters.Get<string>("p_error");
            return (newId, error);
        }

        public async Task<IEnumerable<CompanyCityDto>> GetAllCitiesAsync(int companyId, int? stateId = null)
        {
            using var connection = CreateConnection();
            return await connection.QueryAsync<CompanyCityDto>("sp_City_GetAll", new { p_company_id = companyId, p_state_id = stateId }, commandType: CommandType.StoredProcedure);
        }

        public async Task<string> DeleteCityAsync(int companyId, int id)
        {
            using var connection = CreateConnection();
            var parameters = new DynamicParameters();
            parameters.Add("p_id", id);
            parameters.Add("p_company_id", companyId);
            parameters.Add("p_error", dbType: DbType.String, size: 255, direction: ParameterDirection.Output);

            await connection.ExecuteAsync("sp_City_Delete", parameters, commandType: CommandType.StoredProcedure);
            return parameters.Get<string>("p_error");
        }

        public async Task<CRMCommerce.MODEL.DTOs.Reports.EmployeePerformanceDto> GetEmployeePerformanceAsync(int companyId, int employeeId)
        {
            using var connection = CreateConnection();
            var sql = @"
                SELECT
                    COUNT(l.id) AS TotalAssigned,
                    SUM(CASE WHEN l.status IN ('Convert to Deal', 'Converted') AND l.updated_at >= DATE_FORMAT(NOW(), '%Y-%m-01') AND l.updated_at < DATE_ADD(DATE_FORMAT(NOW(), '%Y-%m-01'), INTERVAL 1 MONTH) THEN 1 ELSE 0 END) AS ConvertedThisMonth,
                    SUM(CASE WHEN l.created_at >= DATE_FORMAT(NOW(), '%Y-%m-01') AND l.created_at < DATE_ADD(DATE_FORMAT(NOW(), '%Y-%m-01'), INTERVAL 1 MONTH) THEN 1 ELSE 0 END) AS TotalThisMonth,
                    SUM(CASE WHEN l.status NOT IN ('Convert to Deal', 'Converted', 'Closed', 'Lost') THEN 1 ELSE 0 END) AS OpenDeals,
                    COUNT(f.id) AS TotalFollowups,
                    SUM(CASE WHEN f.next_followup_date < NOW() AND l.status NOT IN ('Convert to Deal', 'Converted','Closed','Lost') THEN 1 ELSE 0 END) AS MissedFollowups
                FROM crm_leads l
                LEFT JOIN crm_lead_followups f ON f.lead_id = l.id AND f.company_id = l.company_id
                WHERE l.company_id = @CompanyId AND l.assigned_employee_id = @EmployeeId";

            var row = await connection.QueryFirstOrDefaultAsync(sql, new { CompanyId = companyId, EmployeeId = employeeId });
            if (row == null) return new CRMCommerce.MODEL.DTOs.Reports.EmployeePerformanceDto();

            int totalThisMonth   = (int)(row.TotalThisMonth ?? 0);
            int converted        = (int)(row.ConvertedThisMonth ?? 0);
            int totalFollowups   = (int)(row.TotalFollowups ?? 0);
            int missed           = (int)(row.MissedFollowups ?? 0);
            decimal convRate     = totalThisMonth > 0 ? Math.Round((decimal)converted / totalThisMonth * 100, 1) : 0;
            decimal adherence    = totalFollowups > 0 ? Math.Round((1 - (decimal)missed / totalFollowups) * 100, 1) : 100;

            return new CRMCommerce.MODEL.DTOs.Reports.EmployeePerformanceDto
            {
                TotalAssigned      = (int)(row.TotalAssigned ?? 0),
                ConvertedThisMonth = converted,
                TotalThisMonth     = totalThisMonth,
                ConversionRate     = convRate,
                OpenDeals          = (int)(row.OpenDeals ?? 0),
                PipelineValue      = 0, // Extend when order/quote value is available
                TotalFollowups     = totalFollowups,
                MissedFollowups    = missed,
                FollowupAdherence  = adherence,
            };
        }

        public async Task<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.EmployeeFollowupActivityDto>> GetEmployeeFollowupsAsync(int companyId, int employeeId, int page, int pageSize)
        {
            using var connection = CreateConnection();
            int offset = (page - 1) * pageSize;
            var sql = @"
                SELECT
                    f.id AS Id,
                    f.lead_id AS LeadId,
                    l.lead_name AS LeadName,
                    l.lead_code AS LeadCode,
                    f.followup_type AS FollowupType,
                    f.followup_date AS FollowupDate,
                    f.next_followup_date AS NextFollowupDate,
                    f.remarks AS Remarks,
                    l.status AS LeadStatus
                FROM crm_lead_followups f
                INNER JOIN crm_leads l ON l.id = f.lead_id
                WHERE f.company_id = @CompanyId AND l.assigned_employee_id = @EmployeeId
                ORDER BY f.followup_date DESC
                LIMIT @PageSize OFFSET @Offset";

            return await connection.QueryAsync<CRMCommerce.MODEL.DTOs.Reports.EmployeeFollowupActivityDto>(
                sql, new { CompanyId = companyId, EmployeeId = employeeId, PageSize = pageSize, Offset = offset });
        }

        // ─────────────────────────────────────────────────────────────
        // BORG SALES CRM: FOLLOW-UP WORKSPACE
        // ─────────────────────────────────────────────────────────────
        public async Task<FollowUpWorkspaceResponseDto> GetFollowUpWorkspaceAsync(int companyId, int assignedEmployeeId, string scope, string followupType, string search, int page, int pageSize)
        {
            using var connection = CreateConnection();

            var summarySql = @"
                SELECT
                    COALESCE(SUM(CASE WHEN f.outcome_status = 'Pending' AND DATE(f.followup_date) = CURDATE() THEN 1 ELSE 0 END), 0) AS TodayCount,
                    COALESCE(SUM(CASE WHEN f.outcome_status = 'Pending' AND DATE(f.followup_date) < CURDATE() THEN 1 ELSE 0 END), 0) AS OverdueCount,
                    COALESCE(SUM(CASE WHEN f.outcome_status = 'Pending' AND DATE(f.followup_date) > CURDATE() THEN 1 ELSE 0 END), 0) AS UpcomingCount,
                    COALESCE(SUM(CASE WHEN f.outcome_status = 'Completed' THEN 1 ELSE 0 END), 0) AS CompletedCount,
                    COUNT(1) AS TotalCount
                FROM crm_lead_followups f
                LEFT JOIN crm_leads l ON l.id = f.lead_id
                WHERE f.company_id = @CompanyId
                  AND (@EmpId = 0 OR COALESCE(f.assigned_employee_id, l.assigned_employee_id, f.created_by) = @EmpId)";

            var summary = await connection.QueryFirstOrDefaultAsync<FollowUpSummaryDto>(summarySql, new { CompanyId = companyId, EmpId = assignedEmployeeId }) ?? new FollowUpSummaryDto();

            var scopeFilter = scope?.ToLower() switch
            {
                "today" => " AND f.outcome_status = 'Pending' AND DATE(f.followup_date) = CURDATE()",
                "overdue" => " AND f.outcome_status = 'Pending' AND DATE(f.followup_date) < CURDATE()",
                "missed" => " AND f.outcome_status = 'Pending' AND DATE(f.followup_date) < DATE_SUB(CURDATE(), INTERVAL 1 DAY)",
                "upcoming" => " AND f.outcome_status = 'Pending' AND DATE(f.followup_date) > CURDATE()",
                "completed" => " AND f.outcome_status = 'Completed'",
                _ => ""
            };

            var typeFilter = string.IsNullOrWhiteSpace(followupType) ? "" : " AND f.followup_type = @FollowUpType";
            var searchFilter = string.IsNullOrWhiteSpace(search) ? "" : " AND (l.lead_name LIKE @Search OR l.mobile LIKE @Search OR l.company_name LIKE @Search OR f.remarks LIKE @Search OR f.purpose LIKE @Search)";

            int offset = Math.Max(0, (page - 1) * pageSize);

            var countSql = $@"
                SELECT COUNT(1)
                FROM crm_lead_followups f
                LEFT JOIN crm_leads l ON l.id = f.lead_id
                WHERE f.company_id = @CompanyId
                  AND (@EmpId = 0 OR COALESCE(f.assigned_employee_id, l.assigned_employee_id, f.created_by) = @EmpId)
                  {scopeFilter} {typeFilter} {searchFilter}";

            int totalMatching = await connection.ExecuteScalarAsync<int>(countSql, new {
                CompanyId = companyId,
                EmpId = assignedEmployeeId,
                FollowUpType = followupType,
                Search = $"%{search}%"
            });

            var listSql = $@"
                SELECT
                    f.id AS Id,
                    f.company_id AS CompanyId,
                    f.lead_id AS LeadId,
                    f.followup_number AS FollowUpNumber,
                    f.entity_type AS EntityType,
                    f.entity_id AS EntityId,
                    f.customer_id AS CustomerId,
                    f.followup_type AS FollowUpType,
                    f.followup_date AS FollowUpDate,
                    f.next_followup_date AS NextFollowUpDate,
                    f.purpose AS Purpose,
                    f.expected_outcome AS ExpectedOutcome,
                    f.customer_response AS CustomerResponse,
                    f.discussion_summary AS DiscussionSummary,
                    f.interest_level AS InterestLevel,
                    f.agreed_next_action AS AgreedNextAction,
                    f.status AS Status,
                    f.remarks AS Remarks,
                    f.outcome_status AS OutcomeStatus,
                    f.outcome_remarks AS OutcomeRemarks,
                    f.completed_at AS CompletedAt,
                    f.priority AS Priority,
                    f.created_by AS CreatedBy,
                    f.created_at AS CreatedAt,
                    COALESCE(l.lead_name, CONCAT(f.entity_type, ' #', f.entity_id)) AS LeadName,
                    l.lead_code AS LeadCode,
                    l.company_name AS CustomerCompanyName,
                    l.mobile AS ContactMobile,
                    l.email AS ContactEmail,
                    l.status AS LeadStatus,
                    COALESCE(f.assigned_employee_id, l.assigned_employee_id) AS AssignedEmployeeId,
                    TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS AssignedEmployeeName,
                    TRIM(CONCAT(cu.first_name, ' ', COALESCE(cu.last_name, ''))) AS CreatedByName
                FROM crm_lead_followups f
                LEFT JOIN crm_leads l ON l.id = f.lead_id
                LEFT JOIN company_users u ON u.id = COALESCE(f.assigned_employee_id, l.assigned_employee_id)
                LEFT JOIN company_users cu ON cu.id = f.created_by
                WHERE f.company_id = @CompanyId
                  AND (@EmpId = 0 OR COALESCE(f.assigned_employee_id, l.assigned_employee_id, f.created_by) = @EmpId)
                  {scopeFilter} {typeFilter} {searchFilter}
                ORDER BY 
                  CASE WHEN f.outcome_status = 'Pending' THEN 0 ELSE 1 END,
                  f.followup_date ASC
                LIMIT @PageSize OFFSET @Offset";

            var items = (await connection.QueryAsync<CrmLeadFollowUpDto>(listSql, new {
                CompanyId = companyId,
                EmpId = assignedEmployeeId,
                FollowUpType = followupType,
                Search = $"%{search}%",
                PageSize = pageSize,
                Offset = offset
            })).ToList();

            return new FollowUpWorkspaceResponseDto
            {
                Items = items,
                TotalCount = totalMatching,
                Summary = summary
            };
        }

        public async Task<string> UpdateFollowUpOutcomeAsync(int companyId, int followUpId, UpdateFollowUpOutcomeDto dto, int userId)
        {
            using var connection = CreateConnection();
            
            var fu = await connection.QueryFirstOrDefaultAsync<CrmLeadFollowUpDto>(
                "SELECT * FROM crm_lead_followups WHERE id = @Id AND company_id = @CompanyId",
                new { Id = followUpId, CompanyId = companyId });
            if (fu == null) return "Follow-up record not found.";

            await connection.ExecuteAsync(@"
                UPDATE crm_lead_followups
                SET outcome_status = @OutcomeStatus,
                    outcome_remarks = @OutcomeRemarks,
                    customer_response = COALESCE(@CustomerResponse, customer_response),
                    discussion_summary = COALESCE(@DiscussionSummary, discussion_summary),
                    interest_level = COALESCE(@InterestLevel, interest_level),
                    agreed_next_action = COALESCE(@AgreedNextAction, agreed_next_action),
                    status = 'Completed',
                    completed_at = NOW()
                WHERE id = @Id AND company_id = @CompanyId",
                new {
                    Id = followUpId,
                    CompanyId = companyId,
                    OutcomeStatus = dto.OutcomeStatus ?? "Completed",
                    OutcomeRemarks = dto.OutcomeRemarks ?? dto.DiscussionSummary,
                    dto.CustomerResponse,
                    dto.DiscussionSummary,
                    dto.InterestLevel,
                    dto.AgreedNextAction
                });

            if (!string.IsNullOrWhiteSpace(dto.LeadStatus))
            {
                await connection.ExecuteAsync(@"
                    UPDATE crm_leads
                    SET status = @Status, updated_by = @UserId, updated_at = NOW()
                    WHERE id = @LeadId AND company_id = @CompanyId",
                    new { Status = dto.LeadStatus, UserId = userId, LeadId = fu.LeadId, CompanyId = companyId });

                await connection.ExecuteAsync(@"
                    INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, old_value, new_value, description, created_by)
                    VALUES (@CompanyId, @LeadId, 'StatusChanged', @OldStatus, @NewStatus, 'Status updated via Follow-Up Outcome', @UserId)",
                    new { CompanyId = companyId, LeadId = fu.LeadId, OldStatus = fu.LeadStatus, NewStatus = dto.LeadStatus, UserId = userId });
            }

            await connection.ExecuteAsync(@"
                INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, description, created_by)
                VALUES (@CompanyId, @LeadId, 'FollowUpCompleted', @Desc, @UserId)",
                new { CompanyId = companyId, LeadId = fu.LeadId, Desc = $"Outcome: {dto.OutcomeStatus} - {dto.OutcomeRemarks}", UserId = userId });

            if (dto.ScheduleNext && dto.NextFollowUpDate.HasValue)
            {
                await connection.ExecuteAsync(@"
                    INSERT INTO crm_lead_followups (company_id, lead_id, followup_type, followup_date, remarks, created_by, outcome_status, priority)
                    VALUES (@CompanyId, @LeadId, @Type, @Date, @Remarks, @UserId, 'Pending', 'Medium')",
                    new {
                        CompanyId = companyId,
                        LeadId = fu.LeadId,
                        Type = dto.NextFollowUpType ?? "Call",
                        Date = dto.NextFollowUpDate.Value,
                        Remarks = dto.NextRemarks ?? "Next follow-up scheduled",
                        UserId = userId
                    });

                await connection.ExecuteAsync(@"
                    INSERT INTO crm_lead_timeline (company_id, lead_id, action_type, description, created_by)
                    VALUES (@CompanyId, @LeadId, 'FollowUpScheduled', @Desc, @UserId)",
                    new { CompanyId = companyId, LeadId = fu.LeadId, Desc = $"Next {dto.NextFollowUpType} scheduled for {dto.NextFollowUpDate:yyyy-MM-dd HH:mm}", UserId = userId });
            }

            return null;
        }

        // ─────────────────────────────────────────────────────────────
        // BORG SALES CRM: LEAD AGING & UPDATES
        // ─────────────────────────────────────────────────────────────
        public async Task<LeadAgingSummaryDto> GetLeadAgingSummaryAsync(int companyId)
        {
            using var connection = CreateConnection();

            var countsSql = @"
                SELECT
                    COALESCE(SUM(CASE WHEN DATEDIFF(NOW(), created_at) <= 7 THEN 1 ELSE 0 END), 0) AS FreshCount,
                    COALESCE(SUM(CASE WHEN DATEDIFF(NOW(), created_at) BETWEEN 8 AND 15 THEN 1 ELSE 0 END), 0) AS ActiveCount,
                    COALESCE(SUM(CASE WHEN DATEDIFF(NOW(), created_at) BETWEEN 16 AND 30 THEN 1 ELSE 0 END), 0) AS StagnantCount,
                    COALESCE(SUM(CASE WHEN DATEDIFF(NOW(), created_at) > 30 THEN 1 ELSE 0 END), 0) AS RottenCount,
                    COALESCE(SUM(CASE WHEN status = 'Quotation Sent' AND DATEDIFF(NOW(), updated_at) >= 14 THEN 1 ELSE 0 END), 0) AS StalledQuotesCount,
                    COUNT(1) AS TotalOpenLeads
                FROM crm_leads
                WHERE company_id = @CompanyId AND status NOT IN ('Convert to Deal', 'Converted', 'Closed', 'Lost')";

            var summary = await connection.QueryFirstOrDefaultAsync<LeadAgingSummaryDto>(countsSql, new { CompanyId = companyId }) ?? new LeadAgingSummaryDto();

            var updatesSql = @"
                SELECT 
                    t.id AS Id,
                    t.company_id AS CompanyId,
                    t.lead_id AS LeadId,
                    t.action_type AS ActionType,
                    t.old_value AS OldValue,
                    t.new_value AS NewValue,
                    t.description AS Description,
                    t.created_by AS CreatedBy,
                    t.created_at AS CreatedAt,
                    TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS CreatedByName
                FROM crm_lead_timeline t
                LEFT JOIN company_users u ON u.id = t.created_by
                WHERE t.company_id = @CompanyId
                ORDER BY t.created_at DESC
                LIMIT 30";

            var updates = (await connection.QueryAsync<CrmLeadTimelineDto>(updatesSql, new { CompanyId = companyId })).ToList();
            summary.RecentUpdates = updates;

            return summary;
        }

        // ─────────────────────────────────────────────────────────────
        // BORG SALES CRM: TARGET SETTING & PERFORMANCE TRACKING
        // ─────────────────────────────────────────────────────────────
        public async Task<IEnumerable<CrmSalesTargetDto>> GetSalesTargetsAsync(int companyId, string periodKey)
        {
            using var connection = CreateConnection();
            if (string.IsNullOrWhiteSpace(periodKey)) periodKey = DateTime.UtcNow.ToString("yyyy-MM");

            var sql = @"
                SELECT 
                    t.id AS Id,
                    t.company_id AS CompanyId,
                    t.employee_id AS EmployeeId,
                    TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS EmployeeName,
                    t.period_type AS PeriodType,
                    t.period_key AS PeriodKey,
                    t.target_revenue AS TargetRevenue,
                    t.target_leads AS TargetLeads,
                    t.target_deals AS TargetDeals,
                    t.notes AS Notes,
                    t.created_by AS CreatedBy,
                    t.created_at AS CreatedAt,
                    t.updated_at AS UpdatedAt,
                    COALESCE((
                        SELECT SUM(d.deal_value)
                        FROM crm_deals d
                        WHERE d.company_id = @CompanyId
                          AND d.deal_owner_id = t.employee_id
                          AND d.status = 'Won'
                          AND DATE_FORMAT(COALESCE(d.updated_at, d.created_at), '%Y-%m') = @PeriodKey
                    ), 0) + COALESCE((
                        SELECT SUM(i.grand_total)
                        FROM bill_sales_invoices i
                        WHERE i.company_id = @CompanyId
                          AND i.created_by = t.employee_id
                          AND i.status = 'Posted'
                          AND i.invoice_date >= CONCAT(@PeriodKey, '-01')
                          AND i.invoice_date < DATE_ADD(CONCAT(@PeriodKey, '-01'), INTERVAL 1 MONTH)
                          AND NOT EXISTS (
                              SELECT 1 FROM crm_deals cd 
                              WHERE cd.company_id = @CompanyId 
                                AND cd.deal_owner_id = t.employee_id 
                                AND cd.status = 'Won'
                          )
                    ), 0) AS ActualRevenue,
                    COALESCE((
                        SELECT COUNT(1) 
                        FROM crm_leads 
                        WHERE company_id = @CompanyId 
                          AND assigned_employee_id = t.employee_id 
                          AND created_at >= CONCAT(@PeriodKey, '-01')
                          AND created_at < DATE_ADD(CONCAT(@PeriodKey, '-01'), INTERVAL 1 MONTH)
                    ), 0) AS ActualLeads,
                    COALESCE((
                        SELECT COUNT(1) 
                        FROM crm_deals d
                        WHERE d.company_id = @CompanyId 
                          AND d.deal_owner_id = t.employee_id 
                          AND d.status = 'Won'
                          AND d.updated_at >= CONCAT(@PeriodKey, '-01')
                          AND d.updated_at < DATE_ADD(CONCAT(@PeriodKey, '-01'), INTERVAL 1 MONTH)
                    ), 0) AS ActualDeals
                FROM crm_sales_targets t
                INNER JOIN company_users u ON u.id = t.employee_id
                WHERE t.company_id = @CompanyId AND t.period_key = @PeriodKey
                ORDER BY t.target_revenue DESC";

            var items = (await connection.QueryAsync<CrmSalesTargetDto>(sql, new { CompanyId = companyId, PeriodKey = periodKey })).ToList();

            foreach (var item in items)
            {
                item.RevenueAchievementPercent = item.TargetRevenue > 0 ? Math.Round((item.ActualRevenue / item.TargetRevenue) * 100, 1) : 0;
                item.DealsAchievementPercent = item.TargetDeals > 0 ? Math.Round(((decimal)item.ActualDeals / item.TargetDeals) * 100, 1) : 0;
            }

            return items;
        }

        public async Task<(int Id, string Error)> SaveSalesTargetAsync(int companyId, SaveSalesTargetDto dto, int userId)
        {
            using var connection = CreateConnection();
            if (string.IsNullOrWhiteSpace(dto.PeriodKey)) dto.PeriodKey = DateTime.UtcNow.ToString("yyyy-MM");

            var sql = @"
                INSERT INTO crm_sales_targets (company_id, employee_id, period_type, period_key, target_revenue, target_leads, target_deals, notes, created_by)
                VALUES (@CompanyId, @EmployeeId, @PeriodType, @PeriodKey, @TargetRevenue, @TargetLeads, @TargetDeals, @Notes, @UserId)
                ON DUPLICATE KEY UPDATE
                    target_revenue = VALUES(target_revenue),
                    target_leads = VALUES(target_leads),
                    target_deals = VALUES(target_deals),
                    notes = VALUES(notes),
                    updated_at = NOW()";

            await connection.ExecuteAsync(sql, new {
                CompanyId = companyId,
                EmployeeId = dto.EmployeeId,
                PeriodType = dto.PeriodType ?? "Monthly",
                PeriodKey = dto.PeriodKey,
                TargetRevenue = dto.TargetRevenue,
                TargetLeads = dto.TargetLeads,
                TargetDeals = dto.TargetDeals,
                Notes = dto.Notes,
                UserId = userId
            });

            var id = await connection.ExecuteScalarAsync<int>(
                "SELECT id FROM crm_sales_targets WHERE company_id = @CompanyId AND employee_id = @EmployeeId AND period_key = @PeriodKey",
                new { CompanyId = companyId, EmployeeId = dto.EmployeeId, PeriodKey = dto.PeriodKey });

            return (id, null);
        }

        public async Task<PerformanceTrackingSummaryDto> GetPerformanceTrackingSummaryAsync(int companyId, string periodKey)
        {
            using var connection = CreateConnection();
            if (string.IsNullOrWhiteSpace(periodKey)) periodKey = DateTime.UtcNow.ToString("yyyy-MM");

            var targets = (await GetSalesTargetsAsync(companyId, periodKey)).ToList();

            var totalTargetRev = targets.Sum(t => t.TargetRevenue);
            var totalTargetDeals = targets.Sum(t => t.TargetDeals);

            decimal actualRev = targets.Sum(t => t.ActualRevenue);

            var dealsStatsSql = @"
                SELECT
                    COALESCE(SUM(CASE WHEN status = 'Won' THEN 1 ELSE 0 END), 0) AS WonDeals,
                    COALESCE(SUM(CASE WHEN status = 'Lost' THEN 1 ELSE 0 END), 0) AS LostDeals
                FROM crm_deals
                WHERE company_id = @CompanyId AND DATE_FORMAT(COALESCE(updated_at, created_at), '%Y-%m') = @PeriodKey";
            var stats = await connection.QueryFirstOrDefaultAsync<dynamic>(dealsStatsSql, new { CompanyId = companyId, PeriodKey = periodKey });

            int won = stats != null ? (int)(stats.WonDeals ?? 0) : 0;
            int lost = stats != null ? (int)(stats.LostDeals ?? 0) : 0;

            var leadsSql = @"
                SELECT COUNT(1) 
                FROM crm_leads
                WHERE company_id = @CompanyId AND DATE_FORMAT(created_at, '%Y-%m') = @PeriodKey";
            int totalNewLeads = await connection.ExecuteScalarAsync<int>(leadsSql, new { CompanyId = companyId, PeriodKey = periodKey });

            decimal winLossRatio = (won + lost) > 0 ? Math.Round(((decimal)won / (won + lost)) * 100, 1) : 0;
            decimal revAchievement = totalTargetRev > 0 ? Math.Round((actualRev / totalTargetRev) * 100, 1) : 0;

            return new PerformanceTrackingSummaryDto
            {
                PeriodKey = periodKey,
                TotalTargetRevenue = totalTargetRev,
                TotalActualRevenue = actualRev,
                RevenueAchievementRate = revAchievement,
                TotalTargetDeals = totalTargetDeals,
                TotalWonDeals = won,
                TotalLostDeals = lost,
                WinLossRatio = winLossRatio,
                TotalNewLeads = totalNewLeads,
                RepAchievements = targets
            };
        }

        // ─────────────────────────────────────────────────────────────
        // BORG SALES CRM: TAX & PROFORMA INVOICE CONVERSION
        // ─────────────────────────────────────────────────────────────
        public async Task<(int Id, string InvoiceNo, string Error)> ConvertProformaToTaxInvoiceAsync(int companyId, int proformaId, int userId)
        {
            using var connection = CreateConnection();

            var proforma = await connection.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT * FROM bill_sales_invoices WHERE id = @Id AND company_id = @CompanyId",
                new { Id = proformaId, CompanyId = companyId });
            if (proforma == null) return (0, null, "Proforma invoice not found.");

            string newInvNo = $"INV-{DateTime.UtcNow:yyyyMM}-{new Random().Next(1000, 9999)}";

            var insertTaxInvSql = @"
                INSERT INTO bill_sales_invoices (
                    company_id, warehouse_id, fy_id, invoice_no, customer_id, customer_name, customer_mobile, customer_gstin,
                    invoice_type, invoice_date, due_date, place_of_supply, total_taxable_amount, total_cgst, total_sgst,
                    total_igst, total_cess, discount_amount, round_off, grand_total, paid_amount, balance_amount, payment_status,
                    payment_method, status, remarks, created_by, lead_id, proforma_parent_id
                ) VALUES (
                    @company_id, @warehouse_id, @fy_id, @invoice_no, @customer_id, @customer_name, @customer_mobile, @customer_gstin,
                    'Tax Invoice', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 15 DAY), @place_of_supply, @total_taxable_amount, @total_cgst, @total_sgst,
                    @total_igst, @total_cess, @discount_amount, @round_off, @grand_total, 0, @grand_total, 'Unpaid',
                    @payment_method, 'Posted', CONCAT('Converted from Proforma: ', @original_no), @userId, @lead_id, @proformaId
                );
                SELECT LAST_INSERT_ID();";

            int taxInvId = await connection.ExecuteScalarAsync<int>(insertTaxInvSql, new {
                company_id = proforma.company_id,
                warehouse_id = proforma.warehouse_id,
                fy_id = proforma.fy_id,
                invoice_no = newInvNo,
                customer_id = proforma.customer_id,
                customer_name = proforma.customer_name,
                customer_mobile = proforma.customer_mobile,
                customer_gstin = proforma.customer_gstin,
                place_of_supply = proforma.place_of_supply,
                total_taxable_amount = proforma.total_taxable_amount,
                total_cgst = proforma.total_cgst,
                total_sgst = proforma.total_sgst,
                total_igst = proforma.total_igst,
                total_cess = proforma.total_cess,
                discount_amount = proforma.discount_amount,
                round_off = proforma.round_off,
                grand_total = proforma.grand_total,
                payment_method = proforma.payment_method,
                original_no = proforma.invoice_no,
                userId = userId,
                lead_id = proforma.lead_id,
                proformaId = proformaId
            });

            var copyItemsSql = @"
                INSERT INTO bill_sales_invoice_items (
                    invoice_id, product_id, item_name, sku, barcode, hsn_code, quantity, unit, unit_price,
                    discount_percent, discount_amount, taxable_value, gst_rate, cgst_rate, cgst_amount,
                    sgst_rate, sgst_amount, igst_rate, igst_amount, cess_amount, total_amount
                )
                SELECT 
                    @taxInvId, product_id, item_name, sku, barcode, hsn_code, quantity, unit, unit_price,
                    discount_percent, discount_amount, taxable_value, gst_rate, cgst_rate, cgst_amount,
                    sgst_rate, sgst_amount, igst_rate, igst_amount, cess_amount, total_amount
                FROM bill_sales_invoice_items
                WHERE invoice_id = @proformaId";

            await connection.ExecuteAsync(copyItemsSql, new { taxInvId, proformaId });

            await connection.ExecuteAsync(
                "UPDATE bill_sales_invoices SET status = 'Converted' WHERE id = @proformaId AND company_id = @companyId",
                new { proformaId, companyId });

            return (taxInvId, newInvNo, null);
        }

        public async Task<CustomerCrmHistoryDto> GetCustomerCrmHistoryAsync(int companyId, int customerId)
        {
            using var connection = CreateConnection();
            var result = new CustomerCrmHistoryDto { CustomerId = customerId };

            result.Contacts = (await connection.QueryAsync<CustomerContactHistoryDto>(@"
                SELECT id AS Id, full_name AS FullName, email AS Email, mobile AS Mobile,
                       designation AS Designation, department AS Department, is_primary AS IsPrimary
                FROM crm_account_contacts
                WHERE company_id = @companyId AND customer_id = @customerId
                ORDER BY is_primary DESC, id DESC", new { companyId, customerId })).ToList();

            result.Leads = (await connection.QueryAsync<CustomerLeadHistoryDto>(@"
                SELECT l.id AS Id, l.lead_code AS LeadCode, l.lead_name AS LeadName, l.status AS Status,
                       l.source AS Source, l.budget_amount AS BudgetAmount, l.created_at AS CreatedAt,
                       l.converted_at AS ConvertedAt, l.converted_deal_id AS ConvertedDealId,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS AssignedToName
                FROM crm_leads l
                LEFT JOIN company_users u ON l.assigned_employee_id = u.id
                WHERE l.company_id = @companyId
                  AND (l.converted_account_id = @customerId
                       OR l.id IN (SELECT ch.lead_id FROM crm_lead_conversion_history ch WHERE ch.company_id = @companyId AND ch.customer_id = @customerId)
                       OR l.mobile = (SELECT mobile FROM customers WHERE id = @customerId LIMIT 1))
                ORDER BY l.id DESC", new { companyId, customerId })).ToList();

            result.Deals = (await connection.QueryAsync<CustomerDealHistoryDto>(@"
                SELECT d.id AS Id, d.deal_code AS DealCode, d.deal_name AS DealName, d.deal_value AS DealValue,
                       d.status AS Status, d.win_probability AS WinProbability, d.expected_close_date AS ExpectedCloseDate,
                       s.stage_name AS StageName, p.pipeline_name AS PipelineName,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS OwnerName,
                       d.created_at AS CreatedAt
                FROM crm_deals d
                LEFT JOIN crm_pipeline_stages s ON d.stage_id = s.id
                LEFT JOIN crm_pipelines p ON d.pipeline_id = p.id
                LEFT JOIN company_users u ON d.deal_owner_id = u.id
                WHERE d.company_id = @companyId AND d.customer_id = @customerId
                ORDER BY d.id DESC", new { companyId, customerId })).ToList();

            result.FollowUps = (await connection.QueryAsync<CustomerFollowUpHistoryDto>(@"
                SELECT f.id AS Id, f.lead_id AS LeadId, f.followup_type AS FollowUpType,
                       f.followup_date AS FollowUpDate, f.next_followup_date AS NextFollowUpDate,
                       COALESCE(NULLIF(f.outcome_status, ''), f.status, 'Pending') AS OutcomeStatus,
                       COALESCE(NULLIF(f.remarks, ''), f.purpose) AS Remarks,
                       COALESCE(l.lead_name, d.deal_name, CONCAT(f.entity_type, ' #', f.entity_id)) AS LeadName,
                       COALESCE(l.lead_code, d.deal_code, f.followup_number) AS LeadCode
                FROM crm_lead_followups f
                LEFT JOIN crm_leads l ON f.lead_id = l.id OR (f.entity_type = 'Lead' AND f.entity_id = l.id)
                LEFT JOIN crm_deals d ON f.entity_type = 'Deal' AND f.entity_id = d.id
                WHERE f.company_id = @companyId
                  AND (f.customer_id = @customerId
                       OR l.converted_account_id = @customerId
                       OR d.customer_id = @customerId
                       OR l.mobile = (SELECT mobile FROM customers WHERE id = @customerId LIMIT 1))
                ORDER BY f.id DESC", new { companyId, customerId })).ToList();

            result.Quotations = (await connection.QueryAsync<CustomerQuotationHistoryDto>(@"
                SELECT q.id AS Id, q.quote_number AS QuoteNumber, q.revision_number AS RevisionNumber,
                       q.deal_id AS DealId, d.deal_name AS DealName, d.deal_code AS DealCode,
                       q.grand_total AS GrandTotal, q.status AS Status, q.valid_until AS ValidUntil,
                       q.created_at AS CreatedAt
                FROM crm_quotations q
                LEFT JOIN crm_deals d ON q.deal_id = d.id
                WHERE q.company_id = @companyId AND q.customer_id = @customerId
                ORDER BY q.id DESC", new { companyId, customerId })).ToList();

            result.Documents = (await connection.QueryAsync<CustomerDocumentHistoryDto>(@"
                SELECT doc.id AS Id,
                       CASE WHEN doc.entity_type = 'Lead' THEN doc.entity_id ELSE NULL END AS LeadId,
                       doc.document_name AS FileName,
                       doc.file_url AS FileUrl,
                       COALESCE(NULLIF(doc.file_type, ''), doc.category, 'Document') AS FileType,
                       doc.uploaded_at AS CreatedAt
                FROM crm_documents doc
                LEFT JOIN crm_leads l ON doc.entity_type = 'Lead' AND doc.entity_id = l.id
                LEFT JOIN crm_deals d ON doc.entity_type = 'Deal' AND doc.entity_id = d.id
                WHERE doc.company_id = @companyId
                  AND (doc.customer_id = @customerId
                       OR l.converted_account_id = @customerId
                       OR d.customer_id = @customerId)
                ORDER BY doc.id DESC", new { companyId, customerId })).ToList();

            result.Invoices = (await connection.QueryAsync<CustomerInvoiceHistoryDto>(@"
                SELECT i.id AS Id, i.invoice_no AS InvoiceNo, i.invoice_type AS InvoiceType,
                       i.invoice_date AS InvoiceDate, i.due_date AS DueDate, i.grand_total AS GrandTotal,
                       i.paid_amount AS PaidAmount, i.balance_amount AS BalanceAmount,
                       i.status AS Status, i.payment_status AS PaymentStatus, i.validation_status AS ValidationStatus,
                       i.deal_id AS DealId, i.quote_id AS QuoteId, i.public_token AS PublicToken
                FROM bill_sales_invoices i
                WHERE i.company_id = @companyId AND i.customer_id = @customerId
                ORDER BY i.id DESC", new { companyId, customerId })).ToList();

            result.Payments = (await connection.QueryAsync<CustomerPaymentHistoryDto>(@"
                SELECT p.id AS Id, p.invoice_id AS InvoiceId, i.invoice_no AS InvoiceNo,
                       p.amount AS Amount, p.payment_mode AS PaymentMode, p.transaction_number AS TransactionNumber,
                       p.validation_status AS ValidationStatus, p.remarks AS Remarks, p.created_at AS CreatedAt
                FROM bill_invoice_payments p
                JOIN bill_sales_invoices i ON p.invoice_id = i.id
                WHERE p.company_id = @companyId AND i.customer_id = @customerId
                ORDER BY p.id DESC", new { companyId, customerId })).ToList();

            foreach (var d in result.Deals)
            {
                if (d.Status == "Won")
                    result.TotalWonDealValue += d.DealValue;
            }
            foreach (var inv in result.Invoices)
            {
                if (inv.Status != "Cancelled" && inv.InvoiceType != "Proforma Invoice")
                {
                    result.TotalInvoicedAmount += inv.GrandTotal;
                    result.TotalPaidAmount += inv.PaidAmount;
                    result.OutstandingReceivables += inv.BalanceAmount;
                }
            }

            return result;
        }

        // ─────────────────────────────────────────────────────────────
        // CENTRALIZED MULTI-ENTITY FOLLOW-UPS & DOCUMENTS
        // ─────────────────────────────────────────────────────────────
        public async Task<IEnumerable<CrmLeadFollowUpDto>> GetEntityFollowUpsAsync(int companyId, string entityType, int entityId)
        {
            using var connection = CreateConnection();
            const string sql = @"
                SELECT f.id AS Id, f.company_id AS CompanyId, f.lead_id AS LeadId,
                       f.followup_number AS FollowUpNumber, f.entity_type AS EntityType, f.entity_id AS EntityId,
                       f.customer_id AS CustomerId, f.followup_type AS FollowUpType, f.followup_date AS FollowUpDate,
                       f.next_followup_date AS NextFollowUpDate, f.purpose AS Purpose, f.expected_outcome AS ExpectedOutcome,
                       f.customer_response AS CustomerResponse, f.discussion_summary AS DiscussionSummary,
                       f.interest_level AS InterestLevel, f.agreed_next_action AS AgreedNextAction,
                       f.status AS Status, f.remarks AS Remarks, f.outcome_status AS OutcomeStatus,
                       f.outcome_remarks AS OutcomeRemarks, f.completed_at AS CompletedAt, f.priority AS Priority,
                       f.assigned_employee_id AS AssignedEmployeeId, f.created_by AS CreatedBy, f.created_at AS CreatedAt,
                       TRIM(CONCAT(cu.first_name, ' ', COALESCE(cu.last_name, ''))) AS CreatedByName,
                       TRIM(CONCAT(au.first_name, ' ', COALESCE(au.last_name, ''))) AS AssignedEmployeeName
                FROM crm_lead_followups f
                LEFT JOIN company_users cu ON f.created_by = cu.id
                LEFT JOIN company_users au ON f.assigned_employee_id = au.id
                LEFT JOIN crm_leads dl ON @entityType = 'Deal' AND dl.converted_deal_id = @entityId AND dl.company_id = @companyId
                WHERE f.company_id = @companyId
                  AND ((f.entity_type = @entityType AND f.entity_id = @entityId)
                       OR (@entityType = 'Lead' AND f.lead_id = @entityId)
                       OR (@entityType = 'Deal' AND dl.id IS NOT NULL AND ((f.entity_type = 'Lead' AND f.entity_id = dl.id) OR f.lead_id = dl.id)))
                ORDER BY f.followup_date DESC, f.id DESC";
            return await connection.QueryAsync<CrmLeadFollowUpDto>(sql, new { companyId, entityType, entityId });
        }

        public async Task<string> SaveEntityFollowUpAsync(CrmLeadFollowUpDto dto, int userId)
        {
            using var connection = CreateConnection();
            var fuNumber = $"FU-{DateTime.UtcNow:yyMM}-{new Random().Next(1000, 9999)}";
            int leadIdVal = dto.EntityType == "Lead" ? (dto.EntityId ?? dto.LeadId) : dto.LeadId;
            if (leadIdVal <= 0 && string.Equals(dto.EntityType, "Deal", StringComparison.OrdinalIgnoreCase) && (dto.EntityId ?? 0) > 0)
            {
                leadIdVal = await connection.ExecuteScalarAsync<int?>(
                    @"SELECT id FROM crm_leads WHERE converted_deal_id = @DealId AND company_id = @CompanyId LIMIT 1",
                    new { DealId = dto.EntityId, dto.CompanyId }) ?? 0;
            }
            const string sql = @"
                INSERT INTO crm_lead_followups (
                    company_id, lead_id, followup_number, entity_type, entity_id, customer_id,
                    assigned_employee_id, followup_type, followup_date, next_followup_date,
                    purpose, expected_outcome, remarks, priority, status, outcome_status, created_by
                ) VALUES (
                    @CompanyId, @LeadId, @FollowUpNumber, @EntityType, @EntityId, @CustomerId,
                    @AssignedEmployeeId, @FollowUpType, @FollowUpDate, @NextFollowUpDate,
                    @Purpose, @ExpectedOutcome, @Remarks, @Priority, 'Scheduled', 'Pending', @UserId
                )";
            var param = new
            {
                dto.CompanyId,
                LeadId = leadIdVal > 0 ? (int?)leadIdVal : null,
                FollowUpNumber = fuNumber,
                EntityType = dto.EntityType ?? "Lead",
                EntityId = dto.EntityId ?? dto.LeadId,
                dto.CustomerId,
                AssignedEmployeeId = dto.AssignedEmployeeId ?? userId,
                FollowUpType = dto.FollowUpType ?? "Phone Call",
                dto.FollowUpDate,
                dto.NextFollowUpDate,
                dto.Purpose,
                dto.ExpectedOutcome,
                dto.Remarks,
                Priority = dto.Priority ?? "Medium",
                UserId = userId
            };
            try
            {
                await connection.ExecuteAsync(sql, param);
            }
            catch (MySql.Data.MySqlClient.MySqlException ex) when (ex.Message.Contains("lead_id") && ex.Message.Contains("cannot be null"))
            {
                await connection.ExecuteAsync("ALTER TABLE crm_lead_followups MODIFY COLUMN lead_id INT NULL;");
                await connection.ExecuteAsync(sql, param);
            }
            return string.Empty;
        }

        public async Task<IEnumerable<CrmCentralDocumentDto>> GetCentralDocumentsAsync(int companyId, string entityType, int entityId)
        {
            using var connection = CreateConnection();
            const string sql = @"
                SELECT d.id AS Id, d.company_id AS CompanyId, d.document_number AS DocumentNumber,
                       d.entity_type AS EntityType, d.entity_id AS EntityId, d.customer_id AS CustomerId,
                       d.document_name AS DocumentName, d.category AS Category, d.file_url AS FileUrl,
                       d.file_type AS FileType, d.file_size AS FileSize, d.document_status AS DocumentStatus,
                       d.expiry_date AS ExpiryDate, d.version AS Version, d.parent_document_id AS ParentDocumentId,
                       d.remarks AS Remarks, d.uploaded_by AS UploadedBy, d.uploaded_at AS UploadedAt,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS UploadedByName
                FROM crm_documents d
                LEFT JOIN company_users u ON d.uploaded_by = u.id
                LEFT JOIN crm_leads dl ON @entityType = 'Deal' AND dl.converted_deal_id = @entityId AND dl.company_id = @companyId
                WHERE d.company_id = @companyId
                  AND ((d.entity_type = @entityType AND d.entity_id = @entityId)
                       OR (@entityType = 'Deal' AND dl.id IS NOT NULL AND d.entity_type = 'Lead' AND d.entity_id = dl.id))
                ORDER BY d.id DESC";
            return await connection.QueryAsync<CrmCentralDocumentDto>(sql, new { companyId, entityType, entityId });
        }

        public async Task<(int Id, string Error)> SaveCentralDocumentAsync(int companyId, SaveCrmCentralDocumentRequest req, int userId, int? parentDocumentId = null)
        {
            using var connection = CreateConnection();
            int nextVersion = 1;
            string docNum = $"DOC-{DateTime.UtcNow:yyMM}-{new Random().Next(1000, 9999)}";
            if (parentDocumentId.HasValue && parentDocumentId.Value > 0)
            {
                var parent = await connection.QueryFirstOrDefaultAsync<dynamic>(
                    "SELECT document_number, version, entity_type, entity_id, customer_id, category FROM crm_documents WHERE id = @pid AND company_id = @companyId",
                    new { pid = parentDocumentId.Value, companyId });
                if (parent == null) return (0, "Original document not found.");
                nextVersion = (int)parent.version + 1;
                docNum = (string)parent.document_number;
                req.EntityType = (string)parent.entity_type;
                req.EntityId = Convert.ToInt32(parent.entity_id);
                req.CustomerId ??= parent.customer_id != null ? Convert.ToInt32(parent.customer_id) : null;
                if (string.IsNullOrWhiteSpace(req.Category)) req.Category = (string)parent.category;
            }

            const string sql = @"
                INSERT INTO crm_documents (
                    company_id, document_number, entity_type, entity_id, customer_id,
                    document_name, category, file_url, file_type, file_size, document_status,
                    expiry_date, version, parent_document_id, remarks, uploaded_by
                ) VALUES (
                    @CompanyId, @DocNum, @EntityType, @EntityId, @CustomerId,
                    @DocumentName, @Category, @FileUrl, @FileType, @FileSize, @DocumentStatus,
                    @ExpiryDate, @Version, @ParentDocumentId, @Remarks, @UserId
                );
                SELECT LAST_INSERT_ID();";

            int newId = await connection.ExecuteScalarAsync<int>(sql, new
            {
                CompanyId = companyId,
                DocNum = docNum,
                req.EntityType,
                req.EntityId,
                req.CustomerId,
                req.DocumentName,
                req.Category,
                req.FileUrl,
                req.FileType,
                req.FileSize,
                DocumentStatus = string.IsNullOrWhiteSpace(req.FileUrl) ? "Required" : (req.DocumentStatus ?? "Received"),
                req.ExpiryDate,
                Version = nextVersion,
                ParentDocumentId = parentDocumentId,
                req.Remarks,
                UserId = userId
            });
            return (newId, string.Empty);
        }

        public async Task<string> ReviewCentralDocumentAsync(int companyId, int docId, ReviewCrmDocumentRequest req, int userId)
        {
            using var connection = CreateConnection();
            var exists = await connection.ExecuteScalarAsync<int>(
                "SELECT COUNT(1) FROM crm_documents WHERE id = @docId AND company_id = @companyId",
                new { docId, companyId });
            if (exists == 0) return "Document not found.";

            await connection.ExecuteAsync(
                "UPDATE crm_documents SET document_status = @ReviewStatus WHERE id = @docId AND company_id = @companyId",
                new { req.ReviewStatus, docId, companyId });

            await connection.ExecuteAsync(@"
                INSERT INTO crm_document_reviews (company_id, document_id, review_status, review_remarks, reviewed_by)
                VALUES (@companyId, @docId, @ReviewStatus, @ReviewRemarks, @userId)",
                new { companyId, docId, req.ReviewStatus, req.ReviewRemarks, userId });

            return string.Empty;
        }

        public async Task<string> DeleteCentralDocumentAsync(int companyId, int docId, int userId)
        {
            using var connection = CreateConnection();
            var doc = await connection.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT uploaded_by FROM crm_documents WHERE id = @docId AND company_id = @companyId",
                new { docId, companyId });
            if (doc == null) return "Document not found.";

            int? uploadedBy = doc.uploaded_by != null ? Convert.ToInt32(doc.uploaded_by) : null;
            if (!uploadedBy.HasValue || uploadedBy.Value != userId)
                return "Only the user who uploaded this document can delete it.";

            await connection.ExecuteAsync(
                "DELETE FROM crm_document_reviews WHERE document_id = @docId AND company_id = @companyId",
                new { docId, companyId });

            await connection.ExecuteAsync(
                "DELETE FROM crm_documents WHERE id = @docId AND company_id = @companyId",
                new { docId, companyId });

            return string.Empty;
        }

        public async Task<IEnumerable<CrmDocumentReviewDto>> GetDocumentReviewsAsync(int companyId, int docId)
        {
            using var connection = CreateConnection();
            const string sql = @"
                SELECT r.id AS Id, r.document_id AS DocumentId, r.review_status AS ReviewStatus,
                       r.review_remarks AS ReviewRemarks, r.reviewed_by AS ReviewedBy, r.reviewed_at AS ReviewedAt,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS ReviewedByName
                FROM crm_document_reviews r
                LEFT JOIN company_users u ON r.reviewed_by = u.id
                WHERE r.company_id = @companyId AND r.document_id = @docId
                ORDER BY r.reviewed_at DESC";
            return await connection.QueryAsync<CrmDocumentReviewDto>(sql, new { companyId, docId });
        }
    }
}
