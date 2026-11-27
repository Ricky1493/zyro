using System.Data;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Deals;
using Dapper;
using MySql.Data.MySqlClient;

namespace CRMCommerce.DAL.Repositories
{
    public class CrmDealsRepositories : ICrmDealsRepositories
    {
        private readonly string _connectionString;

        public CrmDealsRepositories(string connectionString)
        {
            _connectionString = connectionString;
        }

        private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

        #region Pipelines

        public async Task<List<PipelineDto>> GetPipelinesAsync(int companyId)
        {
            using var conn = CreateConnection();
            const string sql = @"
                SELECT id AS Id, company_id AS CompanyId, pipeline_name AS PipelineName,
                       description AS Description, is_default AS IsDefault, is_active AS IsActive
                FROM crm_pipelines
                WHERE company_id = @companyId AND is_active = 1
                ORDER BY is_default DESC, id ASC;

                SELECT id AS Id, company_id AS CompanyId, pipeline_id AS PipelineId,
                       stage_name AS StageName, win_probability AS WinProbability,
                       display_order AS DisplayOrder, stage_color AS StageColor,
                       is_won AS IsWon, is_lost AS IsLost
                FROM crm_pipeline_stages
                WHERE company_id = @companyId
                ORDER BY pipeline_id ASC, display_order ASC;
            ";

            using var multi = await conn.QueryMultipleAsync(sql, new { companyId });
            var pipelines = (await multi.ReadAsync<PipelineDto>()).ToList();
            var stages = (await multi.ReadAsync<PipelineStageDto>()).ToList();

            foreach (var p in pipelines)
            {
                p.Stages = stages.Where(s => s.PipelineId == p.Id).ToList();
            }

            return pipelines;
        }

        public async Task<PipelineDto?> GetPipelineByIdAsync(int companyId, int pipelineId)
        {
            using var conn = CreateConnection();
            const string sql = @"
                SELECT id AS Id, company_id AS CompanyId, pipeline_name AS PipelineName,
                       description AS Description, is_default AS IsDefault, is_active AS IsActive
                FROM crm_pipelines
                WHERE company_id = @companyId AND id = @pipelineId LIMIT 1;

                SELECT id AS Id, company_id AS CompanyId, pipeline_id AS PipelineId,
                       stage_name AS StageName, win_probability AS WinProbability,
                       display_order AS DisplayOrder, stage_color AS StageColor,
                       is_won AS IsWon, is_lost AS IsLost
                FROM crm_pipeline_stages
                WHERE company_id = @companyId AND pipeline_id = @pipelineId
                ORDER BY display_order ASC;
            ";

            using var multi = await conn.QueryMultipleAsync(sql, new { companyId, pipelineId });
            var pipeline = await multi.ReadFirstOrDefaultAsync<PipelineDto>();
            if (pipeline != null)
            {
                pipeline.Stages = (await multi.ReadAsync<PipelineStageDto>()).ToList();
            }

            return pipeline;
        }

        public async Task<int> SavePipelineAsync(int companyId, SavePipelineRequest req, int pipelineId = 0)
        {
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();

            try
            {
                if (req.IsDefault)
                {
                    await conn.ExecuteAsync("UPDATE crm_pipelines SET is_default = 0 WHERE company_id = @companyId", new { companyId }, tran);
                }

                if (pipelineId == 0)
                {
                    const string insertPipeSql = @"
                        INSERT INTO crm_pipelines (company_id, pipeline_name, description, is_default, is_active)
                        VALUES (@companyId, @PipelineName, @Description, @IsDefault, 1);
                        SELECT LAST_INSERT_ID();
                    ";
                    pipelineId = await conn.ExecuteScalarAsync<int>(insertPipeSql, new
                    {
                        companyId,
                        req.PipelineName,
                        req.Description,
                        IsDefault = req.IsDefault ? 1 : 0
                    }, tran);
                }
                else
                {
                    const string updatePipeSql = @"
                        UPDATE crm_pipelines
                        SET pipeline_name = @PipelineName, description = @Description, is_default = @IsDefault
                        WHERE id = @pipelineId AND company_id = @companyId;
                    ";
                    await conn.ExecuteAsync(updatePipeSql, new
                    {
                        companyId,
                        pipelineId,
                        req.PipelineName,
                        req.Description,
                        IsDefault = req.IsDefault ? 1 : 0
                    }, tran);
                }

                // Sync stages if provided
                if (req.Stages != null && req.Stages.Count > 0)
                {
                    await conn.ExecuteAsync("DELETE FROM crm_pipeline_stages WHERE pipeline_id = @pipelineId AND company_id = @companyId", new { pipelineId, companyId }, tran);

                    const string insertStageSql = @"
                        INSERT INTO crm_pipeline_stages (company_id, pipeline_id, stage_name, win_probability, display_order, stage_color, is_won, is_lost)
                        VALUES (@companyId, @pipelineId, @StageName, @WinProbability, @DisplayOrder, @StageColor, @IsWon, @IsLost);
                    ";

                    int order = 1;
                    foreach (var s in req.Stages)
                    {
                        await conn.ExecuteAsync(insertStageSql, new
                        {
                            companyId,
                            pipelineId,
                            s.StageName,
                            s.WinProbability,
                            DisplayOrder = s.DisplayOrder > 0 ? s.DisplayOrder : order++,
                            StageColor = string.IsNullOrEmpty(s.StageColor) ? "#2563EB" : s.StageColor,
                            IsWon = s.IsWon ? 1 : 0,
                            IsLost = s.IsLost ? 1 : 0
                        }, tran);
                    }
                }

                tran.Commit();
                return pipelineId;
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<bool> DeletePipelineAsync(int companyId, int pipelineId)
        {
            using var conn = CreateConnection();
            var rows = await conn.ExecuteAsync("UPDATE crm_pipelines SET is_active = 0 WHERE id = @pipelineId AND company_id = @companyId", new { pipelineId, companyId });
            return rows > 0;
        }

        #endregion

        #region Deals & Kanban

        public async Task<DealKanbanBoardDto> GetKanbanBoardAsync(int companyId, int pipelineId, int? dealOwnerId = null, string? search = null)
        {
            using var conn = CreateConnection();

            // 1. Resolve pipeline & stages
            var pipe = await GetPipelineByIdAsync(companyId, pipelineId);
            if (pipe == null)
            {
                // Fallback to default pipeline
                var allPipes = await GetPipelinesAsync(companyId);
                pipe = allPipes.FirstOrDefault(p => p.IsDefault) ?? allPipes.FirstOrDefault();
            }

            if (pipe == null)
            {
                return new DealKanbanBoardDto();
            }

            pipelineId = pipe.Id;

            // 2. Query deals
            string dealSql = @"
                SELECT d.id AS Id, d.company_id AS CompanyId, d.deal_code AS DealCode, d.deal_name AS DealName,
                       d.customer_id AS CustomerId, c.customer_name AS CustomerName, c.mobile AS CustomerMobile, c.email AS CustomerEmail,
                       d.contact_id AS ContactId,
                       COALESCE(NULLIF(ac.full_name, ''), NULLIF(c.contact_person, '')) AS ContactName,
                       COALESCE(NULLIF(ac.mobile, ''), NULLIF(c.mobile, '')) AS ContactMobile,
                       COALESCE(NULLIF(ac.email, ''), NULLIF(c.email, '')) AS ContactEmail,
                       d.pipeline_id AS PipelineId, p.pipeline_name AS PipelineName,
                       d.stage_id AS StageId, s.stage_name AS StageName, s.stage_color AS StageColor,
                       d.deal_value AS DealValue, d.win_probability AS WinProbability, d.weighted_value AS WeightedValue,
                       d.expected_close_date AS ExpectedCloseDate, d.deal_owner_id AS DealOwnerId,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS DealOwnerName,
                       d.lead_source_id AS LeadSourceId, d.status AS Status, d.loss_reason AS LossReason,
                       d.won_order_id AS WonOrderId, d.custom_fields AS CustomFields, d.remarks AS Remarks,
                       d.created_at AS CreatedAt, d.updated_at AS UpdatedAt
                FROM crm_deals d
                LEFT JOIN crm_pipelines p ON d.pipeline_id = p.id
                LEFT JOIN crm_pipeline_stages s ON d.stage_id = s.id
                LEFT JOIN customers c ON d.customer_id = c.id
                LEFT JOIN crm_account_contacts ac ON d.contact_id = ac.id
                LEFT JOIN company_users u ON d.deal_owner_id = u.id
                WHERE d.company_id = @companyId
                  AND (d.pipeline_id = @pipelineId
                       OR d.pipeline_id IS NULL
                       OR d.pipeline_id NOT IN (SELECT id FROM crm_pipelines WHERE company_id = @companyId AND is_active = 1))
            ";

            if (dealOwnerId.HasValue && dealOwnerId.Value > 0)
            {
                dealSql += " AND d.deal_owner_id = @dealOwnerId";
            }

            if (!string.IsNullOrWhiteSpace(search))
            {
                dealSql += " AND (d.deal_name LIKE @search OR d.deal_code LIKE @search OR c.customer_name LIKE @search)";
            }

            dealSql += " ORDER BY d.expected_close_date ASC, d.id DESC";

            var allDeals = (await conn.QueryAsync<DealDto>(dealSql, new
            {
                companyId,
                pipelineId,
                dealOwnerId,
                search = string.IsNullOrWhiteSpace(search) ? null : $"%{search}%"
            })).ToList();

            // 3. Assemble columns
            var board = new DealKanbanBoardDto
            {
                PipelineId = pipe.Id,
                PipelineName = pipe.PipelineName,
                Columns = new List<DealKanbanColumnDto>()
            };

            var orderedStages = pipe.Stages.OrderBy(s => s.DisplayOrder).ToList();
            var stageIds = orderedStages.Select(s => s.Id).ToHashSet();
            var fallbackOpenStageId = orderedStages.FirstOrDefault(s => !s.IsWon && !s.IsLost)?.Id ?? orderedStages.FirstOrDefault()?.Id ?? 0;
            var wonStageId = orderedStages.FirstOrDefault(s => s.IsWon)?.Id ?? fallbackOpenStageId;
            var lostStageId = orderedStages.FirstOrDefault(s => s.IsLost)?.Id ?? fallbackOpenStageId;

            foreach (var d in allDeals)
            {
                if (!stageIds.Contains(d.StageId))
                {
                    d.StageId = d.Status == "Won" ? wonStageId : (d.Status == "Lost" ? lostStageId : fallbackOpenStageId);
                }
            }

            foreach (var st in orderedStages)
            {
                var stageDeals = allDeals.Where(d => d.StageId == st.Id).ToList();
                board.Columns.Add(new DealKanbanColumnDto
                {
                    StageId = st.Id,
                    StageName = st.StageName,
                    WinProbability = st.WinProbability,
                    DisplayOrder = st.DisplayOrder,
                    StageColor = st.StageColor,
                    IsWon = st.IsWon,
                    IsLost = st.IsLost,
                    TotalDealsCount = stageDeals.Count,
                    TotalDealValue = stageDeals.Sum(d => d.DealValue),
                    TotalWeightedValue = stageDeals.Sum(d => d.WeightedValue),
                    Deals = stageDeals
                });
            }

            // Summary metrics
            var openDeals = allDeals.Where(d => d.Status == "Open").ToList();
            board.Summary = new DealSummaryDto
            {
                TotalOpenDealsCount = openDeals.Count,
                TotalPipelineValue = openDeals.Sum(d => d.DealValue),
                TotalWeightedForecast = openDeals.Sum(d => d.WeightedValue),
                AvgWinProbability = openDeals.Count > 0 ? (decimal)openDeals.Average(d => d.WinProbability) : 0
            };

            return board;
        }

        public async Task<(List<DealDto> Items, int TotalCount)> GetDealsListAsync(int companyId, int pipelineId, int? stageId, string? status, int? dealOwnerId, string? search, int page, int pageSize)
        {
            using var conn = CreateConnection();

            string whereClause = "WHERE d.company_id = @companyId";
            if (pipelineId > 0) whereClause += " AND d.pipeline_id = @pipelineId";
            if (stageId.HasValue && stageId.Value > 0) whereClause += " AND d.stage_id = @stageId";
            if (!string.IsNullOrWhiteSpace(status)) whereClause += " AND d.status = @status";
            if (dealOwnerId.HasValue && dealOwnerId.Value > 0) whereClause += " AND d.deal_owner_id = @dealOwnerId";
            if (!string.IsNullOrWhiteSpace(search)) whereClause += " AND (d.deal_name LIKE @search OR d.deal_code LIKE @search OR c.customer_name LIKE @search)";

            string countSql = $@"
                SELECT COUNT(*)
                FROM crm_deals d
                JOIN customers c ON d.customer_id = c.id
                {whereClause};
            ";

            int totalCount = await conn.ExecuteScalarAsync<int>(countSql, new
            {
                companyId,
                pipelineId,
                stageId,
                status,
                dealOwnerId,
                search = string.IsNullOrWhiteSpace(search) ? null : $"%{search}%"
            });

            string dataSql = $@"
                SELECT d.id AS Id, d.company_id AS CompanyId, d.deal_code AS DealCode, d.deal_name AS DealName,
                       d.customer_id AS CustomerId, c.customer_name AS CustomerName, c.mobile AS CustomerMobile, c.email AS CustomerEmail,
                       d.contact_id AS ContactId,
                       COALESCE(NULLIF(ac.full_name, ''), NULLIF(c.contact_person, '')) AS ContactName,
                       COALESCE(NULLIF(ac.mobile, ''), NULLIF(c.mobile, '')) AS ContactMobile,
                       COALESCE(NULLIF(ac.email, ''), NULLIF(c.email, '')) AS ContactEmail,
                       d.pipeline_id AS PipelineId, p.pipeline_name AS PipelineName,
                       d.stage_id AS StageId, s.stage_name AS StageName, s.stage_color AS StageColor,
                       d.deal_value AS DealValue, d.win_probability AS WinProbability, d.weighted_value AS WeightedValue,
                       d.expected_close_date AS ExpectedCloseDate, d.deal_owner_id AS DealOwnerId,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS DealOwnerName,
                       d.lead_source_id AS LeadSourceId, d.status AS Status, d.loss_reason AS LossReason,
                       d.won_order_id AS WonOrderId, d.custom_fields AS CustomFields, d.remarks AS Remarks,
                       d.created_at AS CreatedAt, d.updated_at AS UpdatedAt
                FROM crm_deals d
                JOIN crm_pipelines p ON d.pipeline_id = p.id
                JOIN crm_pipeline_stages s ON d.stage_id = s.id
                JOIN customers c ON d.customer_id = c.id
                LEFT JOIN crm_account_contacts ac ON d.contact_id = ac.id
                LEFT JOIN company_users u ON d.deal_owner_id = u.id
                {whereClause}
                ORDER BY d.id DESC
                LIMIT @offset, @pageSize;
            ";

            var items = (await conn.QueryAsync<DealDto>(dataSql, new
            {
                companyId,
                pipelineId,
                stageId,
                status,
                dealOwnerId,
                search = string.IsNullOrWhiteSpace(search) ? null : $"%{search}%",
                offset = (page - 1) * pageSize,
                pageSize
            })).ToList();

            return (items, totalCount);
        }

        public async Task<DealDto?> GetDealByIdAsync(int companyId, int dealId)
        {
            using var conn = CreateConnection();
            const string dealSql = @"
                SELECT d.id AS Id, d.company_id AS CompanyId, d.deal_code AS DealCode, d.deal_name AS DealName,
                       d.customer_id AS CustomerId, c.customer_name AS CustomerName, c.mobile AS CustomerMobile, c.email AS CustomerEmail,
                       d.contact_id AS ContactId,
                       COALESCE(NULLIF(ac.full_name, ''), NULLIF(c.contact_person, '')) AS ContactName,
                       COALESCE(NULLIF(ac.mobile, ''), NULLIF(c.mobile, '')) AS ContactMobile,
                       COALESCE(NULLIF(ac.email, ''), NULLIF(c.email, '')) AS ContactEmail,
                       d.pipeline_id AS PipelineId, p.pipeline_name AS PipelineName,
                       d.stage_id AS StageId, s.stage_name AS StageName, s.stage_color AS StageColor,
                       d.deal_value AS DealValue, d.win_probability AS WinProbability, d.weighted_value AS WeightedValue,
                       d.expected_close_date AS ExpectedCloseDate, d.deal_owner_id AS DealOwnerId,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS DealOwnerName,
                       d.lead_source_id AS LeadSourceId, l.id AS LeadId, d.status AS Status, d.loss_reason AS LossReason,
                       d.won_order_id AS WonOrderId, d.custom_fields AS CustomFields, d.remarks AS Remarks,
                       d.created_at AS CreatedAt, d.updated_at AS UpdatedAt
                FROM crm_deals d
                JOIN crm_pipelines p ON d.pipeline_id = p.id
                JOIN crm_pipeline_stages s ON d.stage_id = s.id
                JOIN customers c ON d.customer_id = c.id
                LEFT JOIN crm_account_contacts ac ON d.contact_id = ac.id
                LEFT JOIN company_users u ON d.deal_owner_id = u.id
                LEFT JOIN crm_leads l ON l.converted_deal_id = d.id AND l.company_id = d.company_id
                WHERE d.company_id = @companyId AND d.id = @dealId LIMIT 1;

                SELECT id AS Id, deal_id AS DealId, product_id AS ProductId, item_name AS ItemName,
                       sku AS Sku, quantity AS Quantity, unit_price AS UnitPrice,
                       discount_percent AS DiscountPercent, tax_percent AS TaxPercent, total_amount AS TotalAmount
                FROM crm_deal_items
                WHERE deal_id = @dealId;

                SELECT h.id AS Id, h.deal_id AS DealId, h.from_stage_id AS FromStageId, fs.stage_name AS FromStageName,
                       h.to_stage_id AS ToStageId, ts.stage_name AS ToStageName,
                       h.changed_by AS ChangedBy, TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS ChangedByName,
                       h.remarks AS Remarks, h.duration_days AS DurationDays, h.created_at AS CreatedAt
                FROM crm_deal_stage_history h
                LEFT JOIN crm_pipeline_stages fs ON h.from_stage_id = fs.id
                JOIN crm_pipeline_stages ts ON h.to_stage_id = ts.id
                LEFT JOIN company_users u ON h.changed_by = u.id
                WHERE h.deal_id = @dealId
                ORDER BY h.id DESC;
            ";

            using var multi = await conn.QueryMultipleAsync(dealSql, new { companyId, dealId });
            var deal = await multi.ReadFirstOrDefaultAsync<DealDto>();
            if (deal != null)
            {
                deal.Items = (await multi.ReadAsync<DealItemDto>()).ToList();
                deal.StageHistory = (await multi.ReadAsync<DealStageHistoryDto>()).ToList();
            }

            return deal;
        }

        public async Task<int> CreateDealAsync(int companyId, CreateDealRequest req, int createdBy)
        {
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();

            try
            {
                // Generate Deal Code: DL-YYMM-XXXX
                string dealCode = $"DL-{DateTime.UtcNow:yyMM}-{Random.Shared.Next(1000, 9999)}";

                // Resolve stage probability
                var stage = await conn.QueryFirstOrDefaultAsync<PipelineStageDto>(
                    "SELECT id AS Id, win_probability AS WinProbability, is_won AS IsWon, is_lost AS IsLost FROM crm_pipeline_stages WHERE id = @StageId AND company_id = @companyId",
                    new { req.StageId, companyId }, tran);

                int probability = stage?.WinProbability ?? req.WinProbability;
                string status = "Open";
                if (stage != null && stage.IsWon) status = "Won";
                else if (stage != null && stage.IsLost) status = "Lost";

                const string insertDealSql = @"
                    INSERT INTO crm_deals 
                    (company_id, deal_code, deal_name, customer_id, contact_id, pipeline_id, stage_id,
                     deal_value, win_probability, expected_close_date, deal_owner_id, lead_source_id,
                     status, custom_fields, remarks)
                    VALUES 
                    (@companyId, @dealCode, @DealName, @CustomerId, @ContactId, @PipelineId, @StageId,
                     @DealValue, @probability, @ExpectedCloseDate, @DealOwnerId, @LeadSourceId,
                     @status, @CustomFields, @Remarks);
                    SELECT LAST_INSERT_ID();
                ";

                int dealId = await conn.ExecuteScalarAsync<int>(insertDealSql, new
                {
                    companyId,
                    dealCode,
                    req.DealName,
                    req.CustomerId,
                    req.ContactId,
                    req.PipelineId,
                    req.StageId,
                    req.DealValue,
                    probability,
                    req.ExpectedCloseDate,
                    DealOwnerId = req.DealOwnerId > 0 ? req.DealOwnerId : createdBy,
                    LeadSourceId = req.LeadSourceId ?? "Manual",
                    status,
                    req.CustomFields,
                    req.Remarks
                }, tran);

                // Insert Items if any
                if (req.Items != null && req.Items.Count > 0)
                {
                    const string itemSql = @"
                        INSERT INTO crm_deal_items (deal_id, product_id, item_name, sku, quantity, unit_price, discount_percent, tax_percent, total_amount)
                        VALUES (@dealId, @ProductId, @ItemName, @Sku, @Quantity, @UnitPrice, @DiscountPercent, @TaxPercent, @TotalAmount);
                    ";
                    foreach (var it in req.Items)
                    {
                        await conn.ExecuteAsync(itemSql, new
                        {
                            dealId,
                            it.ProductId,
                            it.ItemName,
                            it.Sku,
                            it.Quantity,
                            it.UnitPrice,
                            it.DiscountPercent,
                            it.TaxPercent,
                            it.TotalAmount
                        }, tran);
                    }
                }

                // Initial stage history
                const string histSql = @"
                    INSERT INTO crm_deal_stage_history (deal_id, from_stage_id, to_stage_id, changed_by, remarks, duration_days)
                    VALUES (@dealId, NULL, @StageId, @createdBy, 'Initial deal creation', 0);
                ";
                await conn.ExecuteAsync(histSql, new { dealId, req.StageId, createdBy }, tran);

                tran.Commit();
                return dealId;
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<bool> UpdateDealAsync(int companyId, int dealId, UpdateDealRequest req, int updatedBy)
        {
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();

            try
            {
                const string updateSql = @"
                    UPDATE crm_deals
                    SET deal_name = @DealName,
                        customer_id = @CustomerId,
                        contact_id = @ContactId,
                        pipeline_id = @PipelineId,
                        stage_id = @StageId,
                        deal_value = @DealValue,
                        win_probability = @WinProbability,
                        expected_close_date = @ExpectedCloseDate,
                        deal_owner_id = @DealOwnerId,
                        status = @Status,
                        loss_reason = @LossReason,
                        remarks = @Remarks,
                        custom_fields = @CustomFields
                    WHERE id = @dealId AND company_id = @companyId;
                ";

                var rows = await conn.ExecuteAsync(updateSql, new
                {
                    companyId,
                    dealId,
                    req.DealName,
                    req.CustomerId,
                    req.ContactId,
                    req.PipelineId,
                    req.StageId,
                    req.DealValue,
                    req.WinProbability,
                    req.ExpectedCloseDate,
                    req.DealOwnerId,
                    Status = req.Status ?? "Open",
                    req.LossReason,
                    req.Remarks,
                    req.CustomFields
                }, tran);

                if (req.Items != null)
                {
                    await conn.ExecuteAsync("DELETE FROM crm_deal_items WHERE deal_id = @dealId", new { dealId }, tran);
                    const string itemSql = @"
                        INSERT INTO crm_deal_items (deal_id, product_id, item_name, sku, quantity, unit_price, discount_percent, tax_percent, total_amount)
                        VALUES (@dealId, @ProductId, @ItemName, @Sku, @Quantity, @UnitPrice, @DiscountPercent, @TaxPercent, @TotalAmount);
                    ";
                    foreach (var it in req.Items)
                    {
                        await conn.ExecuteAsync(itemSql, new
                        {
                            dealId,
                            it.ProductId,
                            it.ItemName,
                            it.Sku,
                            it.Quantity,
                            it.UnitPrice,
                            it.DiscountPercent,
                            it.TaxPercent,
                            it.TotalAmount
                        }, tran);
                    }
                }

                tran.Commit();
                return rows > 0;
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<bool> MoveDealStageAsync(int companyId, int dealId, MoveDealStageRequest req, int changedBy)
        {
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();

            try
            {
                // Fetch current deal & stage
                var current = await conn.QueryFirstOrDefaultAsync<DealDto>(
                    "SELECT id AS Id, stage_id AS StageId, created_at AS CreatedAt FROM crm_deals WHERE id = @dealId AND company_id = @companyId",
                    new { dealId, companyId }, tran);

                if (current == null) return false;

                // Fetch new stage info
                var newStage = await conn.QueryFirstOrDefaultAsync<PipelineStageDto>(
                    "SELECT id AS Id, win_probability AS WinProbability, is_won AS IsWon, is_lost AS IsLost FROM crm_pipeline_stages WHERE id = @StageId AND company_id = @companyId",
                    new { req.StageId, companyId }, tran);

                if (newStage == null) return false;

                string status = req.Status ?? (newStage.IsWon ? "Won" : (newStage.IsLost ? "Lost" : "Open"));

                const string updateSql = @"
                    UPDATE crm_deals
                    SET stage_id = @StageId,
                        win_probability = @winProb,
                        status = @status,
                        loss_reason = @lossReason
                    WHERE id = @dealId AND company_id = @companyId;
                ";

                await conn.ExecuteAsync(updateSql, new
                {
                    dealId,
                    companyId,
                    req.StageId,
                    winProb = newStage.WinProbability,
                    status,
                    lossReason = req.LossReason
                }, tran);

                // Auto-sync associated lead when deal is marked Won
                if (status == "Won" || newStage.IsWon)
                {
                    try
                    {
                        await conn.ExecuteAsync(@"
                            UPDATE crm_leads 
                            SET status = 'Won' 
                            WHERE company_id = @companyId 
                              AND id = (SELECT lead_id FROM crm_deals WHERE id = @dealId LIMIT 1);
                        ", new { companyId, dealId }, tran);
                    }
                    catch { }
                }

                // Record stage history
                const string histSql = @"
                    INSERT INTO crm_deal_stage_history (deal_id, from_stage_id, to_stage_id, changed_by, remarks, duration_days)
                    VALUES (@dealId, @fromStageId, @toStageId, @changedBy, @remarks, DATEDIFF(NOW(), @dealCreated));
                ";
                await conn.ExecuteAsync(histSql, new
                {
                    dealId,
                    fromStageId = current.StageId,
                    toStageId = req.StageId,
                    changedBy,
                    remarks = req.Remarks ?? $"Moved stage to {newStage.Id}",
                    dealCreated = current.CreatedAt
                }, tran);

                tran.Commit();
                return true;
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<bool> DeleteDealAsync(int companyId, int dealId)
        {
            using var conn = CreateConnection();
            var rows = await conn.ExecuteAsync("DELETE FROM crm_deals WHERE id = @dealId AND company_id = @companyId", new { dealId, companyId });
            return rows > 0;
        }

        #endregion

        #region Lead Conversion

        public async Task<ConvertLeadToDealResponse> ConvertLeadToAccountDealAsync(int companyId, ConvertLeadToDealRequest req, int userId)
        {
            using var conn = CreateConnection();
            int resolvedPipelineId = req.PipelineId;
            if (resolvedPipelineId <= 0 || await conn.ExecuteScalarAsync<int>("SELECT COUNT(*) FROM crm_pipelines WHERE id = @resolvedPipelineId AND company_id = @companyId AND is_active = 1", new { resolvedPipelineId, companyId }) == 0)
            {
                resolvedPipelineId = await conn.ExecuteScalarAsync<int?>(
                    "SELECT id FROM crm_pipelines WHERE company_id = @companyId AND is_active = 1 ORDER BY is_default DESC, id ASC LIMIT 1",
                    new { companyId }) ?? 1;
            }

            var p = new DynamicParameters();
            p.Add("p_company_id", companyId, DbType.Int32);
            p.Add("p_lead_id", req.LeadId, DbType.Int32);
            p.Add("p_deal_name", req.DealName, DbType.String);
            p.Add("p_deal_value", req.DealValue, DbType.Decimal);
            p.Add("p_expected_close", req.ExpectedCloseDate.ToString("yyyy-MM-dd"), DbType.Date);
            p.Add("p_deal_owner_id", req.DealOwnerId > 0 ? req.DealOwnerId : userId, DbType.Int32);
            p.Add("p_pipeline_id", resolvedPipelineId, DbType.Int32);
            p.Add("p_user_id", userId, DbType.Int32);
            p.Add("p_existing_customer_id", req.ExistingCustomerId ?? 0, DbType.Int32);
            p.Add("p_existing_contact_id", req.ExistingContactId ?? 0, DbType.Int32);
            p.Add("p_customer_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_deal_id", dbType: DbType.Int32, direction: ParameterDirection.Output);
            p.Add("p_error", dbType: DbType.String, direction: ParameterDirection.Output, size: 255);

            await conn.ExecuteAsync("sp_CrmLead_ConvertToAccountDeal", p, commandType: CommandType.StoredProcedure);

            string? err = p.Get<string?>("p_error");
            if (!string.IsNullOrEmpty(err))
            {
                throw new InvalidOperationException(err);
            }

            var rawCustId = p.Get<object>("p_customer_id");
            var rawDealId = p.Get<object>("p_deal_id");
            int customerId = rawCustId != null ? Convert.ToInt32(rawCustId) : 0;
            int dealId = rawDealId != null ? Convert.ToInt32(rawDealId) : 0;

            var custCode = await conn.ExecuteScalarAsync<string>("SELECT customer_code FROM customers WHERE id = @customerId", new { customerId });
            var dealCode = await conn.ExecuteScalarAsync<string>("SELECT deal_code FROM crm_deals WHERE id = @dealId", new { dealId });

            if (dealId > 0)
            {
                // Ensure newly converted deal has a valid pipeline_id & stage_id so it always appears on the Kanban board
                await conn.ExecuteAsync(@"
                    UPDATE crm_deals d
                    SET d.pipeline_id = @resolvedPipelineId,
                        d.stage_id = COALESCE(
                            (SELECT s.id FROM crm_pipeline_stages s WHERE s.id = d.stage_id AND s.pipeline_id = @resolvedPipelineId LIMIT 1),
                            (SELECT s.id FROM crm_pipeline_stages s WHERE s.pipeline_id = @resolvedPipelineId ORDER BY s.display_order ASC, s.id ASC LIMIT 1),
                            d.stage_id
                        )
                    WHERE d.id = @dealId AND d.company_id = @companyId",
                    new { dealId, companyId, resolvedPipelineId });

                await conn.ExecuteAsync(@"
                    INSERT INTO crm_deal_products (company_id, deal_id, product_id, item_name, sku, expected_quantity, unit, target_price, notes, created_at)
                    SELECT @companyId, @dealId, lp.product_id, lp.item_name, COALESCE(lp.sku, ''), COALESCE(lp.expected_quantity, 1), COALESCE(lp.unit, 'Nos'), COALESCE(lp.target_price, 0), 'From originating Lead', NOW()
                    FROM crm_lead_products lp
                    WHERE lp.company_id = @companyId AND lp.lead_id = @leadId
                      AND NOT EXISTS (
                          SELECT 1 FROM crm_deal_products dp WHERE dp.deal_id = @dealId AND ((lp.product_id IS NOT NULL AND dp.product_id = lp.product_id) OR LOWER(TRIM(dp.item_name)) COLLATE utf8mb4_unicode_ci = LOWER(TRIM(lp.item_name)) COLLATE utf8mb4_unicode_ci)
                      );",
                    new { companyId, dealId, leadId = req.LeadId });
            }

            return new ConvertLeadToDealResponse
            {
                CustomerId = customerId,
                DealId = dealId,
                CustomerCode = custCode,
                DealCode = dealCode,
                Message = "Lead converted successfully to Account and Deal!"
            };
        }

        #endregion

        #region Forecasting

        public async Task<DealForecastSummaryDto> GetDealForecastAsync(int companyId, string? periodKey = null)
        {
            using var conn = CreateConnection();
            periodKey ??= DateTime.UtcNow.ToString("yyyy-MM");

            const string sql = @"
                SELECT 
                    COUNT(CASE WHEN status = 'Open' THEN 1 END) AS TotalOpenDeals,
                    COALESCE(SUM(CASE WHEN status = 'Open' THEN deal_value ELSE 0 END), 0) AS TotalPipelineValue,
                    COALESCE(SUM(CASE WHEN status = 'Open' THEN weighted_value ELSE 0 END), 0) AS WeightedForecastValue,
                    COUNT(CASE WHEN status = 'Won' THEN 1 END) AS DealsWonCount,
                    COALESCE(SUM(CASE WHEN status = 'Won' THEN deal_value ELSE 0 END), 0) AS WonRevenue,
                    COUNT(CASE WHEN status = 'Lost' THEN 1 END) AS DealsLostCount
                FROM crm_deals
                WHERE company_id = @companyId;
            ";

            var summary = await conn.QueryFirstOrDefaultAsync<DealForecastSummaryDto>(sql, new { companyId }) ?? new DealForecastSummaryDto();
            summary.PeriodKey = periodKey;

            int totalClosed = summary.DealsWonCount + summary.DealsLostCount;
            summary.WinRatePercent = totalClosed > 0
                ? Math.Round(((decimal)summary.DealsWonCount / totalClosed) * 100m, 1)
                : 0m;

            return summary;
        }

        #endregion

        #region Account Contacts

        public async Task<List<AccountContactDto>> GetAccountContactsAsync(int companyId, int customerId)
        {
            using var conn = CreateConnection();
            const string sql = @"
                SELECT id AS Id, company_id AS CompanyId, customer_id AS CustomerId,
                       full_name AS FullName, email AS Email, mobile AS Mobile,
                       designation AS Designation, department AS Department, is_primary AS IsPrimary
                FROM crm_account_contacts
                WHERE company_id = @companyId AND customer_id = @customerId
                ORDER BY is_primary DESC, id ASC;
            ";
            return (await conn.QueryAsync<AccountContactDto>(sql, new { companyId, customerId })).ToList();
        }

        public async Task<int> SaveAccountContactAsync(int companyId, SaveAccountContactRequest req, int contactId = 0)
        {
            using var conn = CreateConnection();
            if (req.IsPrimary)
            {
                await conn.ExecuteAsync("UPDATE crm_account_contacts SET is_primary = 0 WHERE customer_id = @CustomerId AND company_id = @companyId", new { req.CustomerId, companyId });
            }

            if (contactId == 0)
            {
                const string insertSql = @"
                    INSERT INTO crm_account_contacts (company_id, customer_id, full_name, email, mobile, designation, department, is_primary)
                    VALUES (@companyId, @CustomerId, @FullName, @Email, @Mobile, @Designation, @Department, @IsPrimary);
                    SELECT LAST_INSERT_ID();
                ";
                return await conn.ExecuteScalarAsync<int>(insertSql, new
                {
                    companyId,
                    req.CustomerId,
                    req.FullName,
                    req.Email,
                    req.Mobile,
                    req.Designation,
                    req.Department,
                    IsPrimary = req.IsPrimary ? 1 : 0
                });
            }
            else
            {
                const string updateSql = @"
                    UPDATE crm_account_contacts
                    SET full_name = @FullName, email = @Email, mobile = @Mobile,
                        designation = @Designation, department = @Department, is_primary = @IsPrimary
                    WHERE id = @contactId AND company_id = @companyId;
                ";
                await conn.ExecuteAsync(updateSql, new
                {
                    contactId,
                    companyId,
                    req.FullName,
                    req.Email,
                    req.Mobile,
                    req.Designation,
                    req.Department,
                    IsPrimary = req.IsPrimary ? 1 : 0
                });
                return contactId;
            }
        }

        public async Task<bool> DeleteAccountContactAsync(int companyId, int contactId)
        {
            using var conn = CreateConnection();
            var rows = await conn.ExecuteAsync("DELETE FROM crm_account_contacts WHERE id = @contactId AND company_id = @companyId", new { contactId, companyId });
            return rows > 0;
        }

        #endregion

        #region Deal Products

        public async Task<List<DealProductDto>> GetDealProductsAsync(int companyId, int dealId)
        {
            using var conn = CreateConnection();
            const string sql = @"
                SELECT dp.id AS Id, dp.deal_id AS DealId, dp.product_id AS ProductId, dp.item_name AS ItemName,
                       dp.sku AS Sku, dp.expected_quantity AS ExpectedQuantity, dp.unit AS Unit,
                       dp.target_price AS TargetPrice, dp.notes AS Notes,
                       (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = dp.product_id ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS ImageUrl,
                       COALESCE(p.gst_rate, 18) AS TaxRate
                FROM crm_deal_products dp
                LEFT JOIN products p ON p.id = dp.product_id
                WHERE dp.company_id = @companyId AND dp.deal_id = @dealId
                ORDER BY dp.id DESC";
            var list = (await conn.QueryAsync<DealProductDto>(sql, new { companyId, dealId })).ToList();

            var seenKeys = new HashSet<string>(
                list.Select(x => x.ProductId.HasValue ? $"P:{x.ProductId}" : $"N:{x.ItemName?.Trim().ToLowerInvariant()}")
            );

            // Auto-link products from this deal's quotations
            var quoteItems = await conn.QueryAsync<DealProductDto>(@"
                SELECT 0 AS Id, @dealId AS DealId, qi.product_id AS ProductId,
                       COALESCE(NULLIF(qi.item_name, ''), p.product_name, qi.sku, 'Product Item') AS ItemName,
                       COALESCE(qi.sku, p.sku) AS Sku,
                       qi.quantity AS ExpectedQuantity,
                       COALESCE(NULLIF(qi.unit, ''), 'Nos') AS Unit,
                       qi.unit_price AS TargetPrice,
                       CONCAT('From Quotation ', q.quote_number) AS Notes
                FROM crm_quotation_items qi
                JOIN crm_quotations q ON qi.quotation_id = q.id
                LEFT JOIN products p ON qi.product_id = p.id
                WHERE q.company_id = @companyId AND q.deal_id = @dealId
                ORDER BY q.id DESC, qi.id ASC", new { companyId, dealId });

            foreach (var qi in quoteItems)
            {
                var key = qi.ProductId.HasValue ? $"P:{qi.ProductId}" : $"N:{qi.ItemName?.Trim().ToLowerInvariant()}";
                if (seenKeys.Add(key))
                    list.Add(qi);
            }

            // Auto-link interested product(s) from the originating Lead's relational crm_lead_products
            var leadProducts = (await conn.QueryAsync<DealProductDto>(@"
                SELECT 0 AS Id, @dealId AS DealId, lp.product_id AS ProductId,
                       COALESCE(NULLIF(TRIM(lp.item_name), ''), p.product_name, '') AS ItemName,
                       COALESCE(NULLIF(TRIM(lp.sku), ''), p.sku, '') AS Sku,
                       COALESCE(lp.expected_quantity, 1) AS ExpectedQuantity,
                       COALESCE(NULLIF(lp.unit, ''), 'Nos') AS Unit,
                       CASE WHEN lp.target_price > 0 THEN lp.target_price ELSE COALESCE(p.selling_price, 0) END AS TargetPrice,
                       'From originating Lead' AS Notes,
                       (SELECT pi.image_url FROM product_images pi WHERE pi.product_id = lp.product_id ORDER BY pi.is_primary DESC, pi.sort_order ASC, pi.id ASC LIMIT 1) AS ImageUrl,
                       COALESCE(p.gst_rate, 18) AS TaxRate
                FROM crm_lead_products lp
                JOIN crm_leads l ON l.id = lp.lead_id
                LEFT JOIN products p ON p.id = lp.product_id
                WHERE l.company_id = @companyId AND l.converted_deal_id = @dealId
                ORDER BY lp.id ASC",
                new { companyId, dealId })).ToList();

            foreach (var lp in leadProducts)
            {
                var key = lp.ProductId.HasValue ? $"P:{lp.ProductId}" : $"N:{lp.ItemName?.Trim().ToLowerInvariant()}";
                if (seenKeys.Add(key))
                    list.Add(lp);
            }

            // Fallback: if Lead has a requirement text that didn't match a catalog product row, still show it
            if (list.Count == 0)
            {
                var fallbackReqs = await conn.QueryAsync<DealProductDto>(@"
                    SELECT 0 AS Id, @dealId AS DealId, NULL AS ProductId,
                           TRIM(l.requirement) AS ItemName,
                           '' AS Sku,
                           1 AS ExpectedQuantity,
                           'Nos' AS Unit,
                           COALESCE(d.deal_value, 0) AS TargetPrice,
                           'From originating Lead requirement' AS Notes
                    FROM crm_leads l
                    JOIN crm_deals d ON d.id = @dealId
                    WHERE l.company_id = @companyId AND l.converted_deal_id = @dealId
                      AND NULLIF(TRIM(l.requirement), '') IS NOT NULL",
                    new { companyId, dealId });
                foreach (var fr in fallbackReqs)
                {
                    var key = $"N:{fr.ItemName?.Trim().ToLowerInvariant()}";
                    if (seenKeys.Add(key))
                        list.Add(fr);
                }
            }

            return list;
        }

        public async Task<int> SaveDealProductAsync(int companyId, int dealId, DealProductDto req)
        {
            using var conn = CreateConnection();
            var unitVal = string.IsNullOrWhiteSpace(req.Unit) ? "Nos" : req.Unit;
            const string sql = @"
                INSERT INTO crm_deal_products (company_id, deal_id, product_id, item_name, sku, expected_quantity, unit, target_price, notes)
                VALUES (@companyId, @dealId, @ProductId, @ItemName, @Sku, @ExpectedQuantity, @Unit, @TargetPrice, @Notes);
                SELECT LAST_INSERT_ID();";
            var newId = await conn.ExecuteScalarAsync<int>(sql, new
            {
                companyId,
                dealId,
                req.ProductId,
                req.ItemName,
                req.Sku,
                req.ExpectedQuantity,
                Unit = unitVal,
                req.TargetPrice,
                req.Notes
            });

            // Sync newly added deal product back to the originating Lead's crm_lead_products
            var leadId = await conn.ExecuteScalarAsync<int?>(
                "SELECT id FROM crm_leads WHERE converted_deal_id = @dealId AND company_id = @companyId LIMIT 1",
                new { dealId, companyId }) ?? 0;

            if (leadId > 0)
            {
                await conn.ExecuteAsync(@"
                    INSERT INTO crm_lead_products (company_id, lead_id, product_id, item_name, sku, expected_quantity, unit, target_price, notes, created_at)
                    SELECT @companyId, @leadId, @ProductId, @ItemName, @Sku, @ExpectedQuantity, @Unit, @TargetPrice, 'Synced from Deal', NOW()
                    FROM DUAL
                    WHERE NOT EXISTS (
                        SELECT 1 FROM crm_lead_products lp
                        WHERE lp.company_id = @companyId AND lp.lead_id = @leadId
                          AND ((@ProductId IS NOT NULL AND lp.product_id = @ProductId)
                               OR LOWER(TRIM(lp.item_name)) COLLATE utf8mb4_unicode_ci = LOWER(TRIM(@ItemName)) COLLATE utf8mb4_unicode_ci)
                    );",
                    new
                    {
                        companyId,
                        leadId,
                        req.ProductId,
                        req.ItemName,
                        req.Sku,
                        req.ExpectedQuantity,
                        Unit = unitVal,
                        req.TargetPrice
                    });
            }

            return newId;
        }

        public async Task<bool> DeleteDealProductAsync(int companyId, int rowId)
        {
            using var conn = CreateConnection();
            var existing = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT deal_id, product_id, item_name FROM crm_deal_products WHERE id = @rowId AND company_id = @companyId",
                new { rowId, companyId });

            var rows = await conn.ExecuteAsync("DELETE FROM crm_deal_products WHERE id = @rowId AND company_id = @companyId", new { rowId, companyId });

            if (rows > 0 && existing != null)
            {
                int dealId = Convert.ToInt32(existing.deal_id);
                int? productId = existing.product_id != null ? Convert.ToInt32(existing.product_id) : (int?)null;
                string itemName = (string)(existing.item_name ?? "");
                var leadId = await conn.ExecuteScalarAsync<int?>(
                    "SELECT id FROM crm_leads WHERE converted_deal_id = @dealId AND company_id = @companyId LIMIT 1",
                    new { dealId, companyId }) ?? 0;

                if (leadId > 0)
                {
                    await conn.ExecuteAsync(@"
                        DELETE FROM crm_lead_products
                        WHERE company_id = @companyId AND lead_id = @leadId
                          AND ((@productId IS NOT NULL AND product_id = @productId)
                               OR LOWER(TRIM(item_name)) COLLATE utf8mb4_unicode_ci = LOWER(TRIM(@itemName)) COLLATE utf8mb4_unicode_ci)",
                        new { companyId, leadId, productId, itemName });
                }
            }

            return rows > 0;
        }

        #endregion

        #region Advance Payments, Adjustments & Financial Summary

        public async Task<DealFinancialSummaryDto> GetDealFinancialSummaryAsync(int companyId, int dealId)
        {
            using var conn = CreateConnection();
            var deal = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT id, deal_value, status FROM crm_deals WHERE id = @dealId AND company_id = @companyId",
                new { dealId, companyId });

            var summary = new DealFinancialSummaryDto
            {
                DealId = dealId,
                DealStatus = deal != null ? (string)(deal.status ?? "Open") : "Open",
                ExpectedDealValue = deal != null ? Convert.ToDecimal(deal.deal_value ?? 0m) : 0m
            };

            summary.AcceptedQuotationValue = await conn.ExecuteScalarAsync<decimal>(@"
                SELECT COALESCE(MAX(grand_total), 0)
                FROM crm_quotations
                WHERE company_id = @companyId AND deal_id = @dealId AND status = 'Accepted'",
                new { companyId, dealId });

            var invTotals = await conn.QueryFirstOrDefaultAsync<dynamic>(@"
                SELECT COALESCE(SUM(grand_total), 0) AS TotalInvoiced,
                       COALESCE(SUM(paid_amount), 0) AS TotalPaid,
                       COALESCE(SUM(balance_amount), 0) AS TotalBalance,
                       COALESCE(SUM(advance_adjusted_amount), 0) AS TotalAdvAdjusted
                FROM bill_sales_invoices
                WHERE company_id = @companyId AND deal_id = @dealId
                  AND status != 'Cancelled' AND invoice_type != 'Proforma Invoice'",
                new { companyId, dealId });

            if (invTotals != null)
            {
                summary.TotalInvoicedAmount = Convert.ToDecimal(invTotals.TotalInvoiced ?? 0m);
                summary.TotalOutstanding = Convert.ToDecimal(invTotals.TotalBalance ?? 0m);
                summary.TotalPaymentsReceived = Convert.ToDecimal(invTotals.TotalPaid ?? 0m);
            }

            summary.AdvancePayments = (await conn.QueryAsync<CrmAdvancePaymentDto>(@"
                SELECT a.id AS Id, a.company_id AS CompanyId, a.receipt_number AS ReceiptNumber,
                       a.customer_id AS CustomerId, a.deal_id AS DealId, a.quotation_id AS QuotationId,
                       a.invoice_id AS InvoiceId, a.payment_date AS PaymentDate,
                       a.expected_amount AS ExpectedAmount, a.advance_amount AS AdvanceAmount,
                       a.adjusted_amount AS AdjustedAmount, a.payment_mode AS PaymentMode,
                       a.transaction_reference AS TransactionReference, a.bank_details AS BankDetails,
                       a.payment_proof_url AS PaymentProofUrl, a.status AS Status,
                       a.verified_at AS VerifiedAt, a.remarks AS Remarks, a.created_at AS CreatedAt,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS VerifiedByName
                FROM crm_advance_payments a
                LEFT JOIN company_users u ON a.verified_by = u.id
                WHERE a.company_id = @companyId AND a.deal_id = @dealId
                ORDER BY a.id DESC", new { companyId, dealId })).ToList();

            summary.AdvanceExpected = summary.AdvancePayments.Sum(a => a.ExpectedAmount);
            summary.AdvanceReceived = summary.AdvancePayments.Where(a => a.Status == "Received" || a.Status == "Verified" || a.Status == "Adjusted").Sum(a => a.AdvanceAmount);
            summary.AdvanceAdjusted = summary.AdvancePayments.Sum(a => a.AdjustedAmount);

            summary.Adjustments = (await conn.QueryAsync<dynamic>(@"
                SELECT adj.id AS Id, adj.advance_payment_id AS AdvancePaymentId, adj.invoice_id AS InvoiceId,
                       i.invoice_no AS InvoiceNo, a.receipt_number AS ReceiptNumber,
                       adj.adjusted_amount AS AdjustedAmount, adj.adjusted_at AS AdjustedAt, adj.remarks AS Remarks
                FROM crm_advance_adjustments adj
                JOIN crm_advance_payments a ON adj.advance_payment_id = a.id
                JOIN bill_sales_invoices i ON adj.invoice_id = i.id
                WHERE adj.company_id = @companyId AND adj.deal_id = @dealId
                ORDER BY adj.id DESC", new { companyId, dealId })).ToList();

            summary.InvoicePayments = (await conn.QueryAsync<dynamic>(@"
                SELECT p.id AS Id, p.invoice_id AS InvoiceId, i.invoice_no AS InvoiceNo,
                       p.receipt_number AS ReceiptNumber, p.amount AS Amount, p.payment_mode AS PaymentMode,
                       p.transaction_number AS TransactionNumber, p.payment_type AS PaymentType,
                       p.validation_status AS ValidationStatus, p.remarks AS Remarks, p.created_at AS CreatedAt
                FROM bill_invoice_payments p
                JOIN bill_sales_invoices i ON p.invoice_id = i.id
                WHERE p.company_id = @companyId AND i.deal_id = @dealId
                ORDER BY p.id DESC", new { companyId, dealId })).ToList();

            if (summary.TotalInvoicedAmount > 0)
            {
                summary.PaymentSettlementStatus = summary.TotalOutstanding <= 0
                    ? "Fully Settled"
                    : (summary.TotalPaymentsReceived > 0 ? "Partially Settled" : "Pending");
            }
            else if (summary.AdvanceReceived > 0)
            {
                summary.PaymentSettlementStatus = "Advance Collected";
            }

            return summary;
        }

        public async Task<(int Id, string Error)> RecordAdvancePaymentAsync(int companyId, int dealId, RecordAdvancePaymentRequest req, int userId)
        {
            if (req.AdvanceAmount <= 0) return (0, "Advance amount must be greater than zero.");
            using var conn = CreateConnection();

            if (!string.IsNullOrWhiteSpace(req.TransactionReference))
            {
                var dup = await conn.ExecuteScalarAsync<int>(
                    "SELECT COUNT(1) FROM crm_advance_payments WHERE company_id = @companyId AND transaction_reference = @TransactionReference AND status != 'Rejected'",
                    new { companyId, req.TransactionReference });
                if (dup > 0) return (0, $"Duplicate transaction reference '{req.TransactionReference}' already exists.");
            }

            string receiptNo = $"ADV-{DateTime.UtcNow:yyMM}-{Random.Shared.Next(1000, 9999)}";
            const string sql = @"
                INSERT INTO crm_advance_payments (
                    company_id, receipt_number, customer_id, deal_id, quotation_id, invoice_id,
                    payment_date, expected_amount, advance_amount, adjusted_amount, payment_mode,
                    transaction_reference, bank_details, payment_proof_url, received_by, status, remarks
                ) VALUES (
                    @companyId, @receiptNo, @CustomerId, @dealId, @QuotationId, @InvoiceId,
                    @PaymentDate, @ExpectedAmount, @AdvanceAmount, 0.00, @PaymentMode,
                    @TransactionReference, @BankDetails, @PaymentProofUrl, @userId, 'Pending', @Remarks
                );
                SELECT LAST_INSERT_ID();";

            int id = await conn.ExecuteScalarAsync<int>(sql, new
            {
                companyId,
                receiptNo,
                req.CustomerId,
                dealId,
                req.QuotationId,
                req.InvoiceId,
                req.PaymentDate,
                req.ExpectedAmount,
                req.AdvanceAmount,
                req.PaymentMode,
                req.TransactionReference,
                req.BankDetails,
                req.PaymentProofUrl,
                userId,
                req.Remarks
            });
            return (id, string.Empty);
        }

        public async Task<(bool Ok, string Error)> VerifyAdvancePaymentAsync(int companyId, int advanceId, VerifyAdvancePaymentRequest req, int userId)
        {
            using var conn = CreateConnection();
            var rows = await conn.ExecuteAsync(@"
                UPDATE crm_advance_payments
                SET status = @Status,
                    verified_by = @userId,
                    verified_at = NOW(),
                    remarks = COALESCE(NULLIF(@Remarks, ''), remarks)
                WHERE id = @advanceId AND company_id = @companyId",
                new { req.Status, userId, req.Remarks, advanceId, companyId });
            if (rows == 0) return (false, "Advance payment record not found.");
            return (true, string.Empty);
        }

        public async Task<(bool Ok, string Error)> AdjustAdvanceAgainstInvoiceAsync(int companyId, int advanceId, AdjustAdvanceRequest req, int userId)
        {
            if (req.AdjustedAmount <= 0) return (false, "Adjustment amount must be greater than zero.");
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();
            try
            {
                var adv = await conn.QueryFirstOrDefaultAsync<CrmAdvancePaymentDto>(
                    "SELECT id AS Id, deal_id AS DealId, advance_amount AS AdvanceAmount, adjusted_amount AS AdjustedAmount, status AS Status FROM crm_advance_payments WHERE id = @advanceId AND company_id = @companyId FOR UPDATE",
                    new { advanceId, companyId }, tran);
                if (adv == null) return (false, "Advance payment not found.");
                if (adv.Status != "Verified" && adv.Status != "Adjusted")
                    return (false, $"Advance payment must be Verified before adjustment (current status: {adv.Status}).");

                decimal avail = adv.AdvanceAmount - adv.AdjustedAmount;
                if (req.AdjustedAmount > avail)
                    return (false, $"Adjustment ₹{req.AdjustedAmount} exceeds available unadjusted advance balance ₹{avail}.");

                var inv = await conn.QueryFirstOrDefaultAsync<dynamic>(
                    "SELECT id, grand_total, paid_amount, balance_amount, invoice_type, status FROM bill_sales_invoices WHERE id = @InvoiceId AND company_id = @companyId FOR UPDATE",
                    new { req.InvoiceId, companyId }, tran);
                if (inv == null) return (false, "Target invoice not found.");
                if ((string)inv.status == "Cancelled" || (string)inv.invoice_type == "Proforma Invoice")
                    return (false, "Cannot adjust advance against Cancelled or Proforma invoices.");

                decimal invBalance = Convert.ToDecimal(inv.balance_amount ?? 0m);
                if (req.AdjustedAmount > invBalance)
                    return (false, $"Adjustment ₹{req.AdjustedAmount} exceeds invoice remaining balance ₹{invBalance}.");

                await conn.ExecuteAsync(@"
                    INSERT INTO crm_advance_adjustments (company_id, advance_payment_id, invoice_id, deal_id, adjusted_amount, adjusted_by, remarks)
                    VALUES (@companyId, @advanceId, @InvoiceId, @DealId, @AdjustedAmount, @userId, @Remarks)",
                    new { companyId, advanceId, req.InvoiceId, adv.DealId, req.AdjustedAmount, userId, req.Remarks }, tran);

                decimal newAdjTotal = adv.AdjustedAmount + req.AdjustedAmount;
                string newAdvStatus = newAdjTotal >= adv.AdvanceAmount ? "Adjusted" : "Verified";
                await conn.ExecuteAsync(
                    "UPDATE crm_advance_payments SET adjusted_amount = @newAdjTotal, status = @newAdvStatus WHERE id = @advanceId",
                    new { newAdjTotal, newAdvStatus, advanceId }, tran);

                decimal newInvPaid = Convert.ToDecimal(inv.paid_amount ?? 0m) + req.AdjustedAmount;
                decimal newInvBalance = Math.Max(0m, invBalance - req.AdjustedAmount);
                string newPayStatus = newInvBalance <= 0 ? "Paid" : "Partial";
                string newSettleStatus = newInvBalance <= 0 ? "Fully Settled" : "Partially Settled";

                await conn.ExecuteAsync(@"
                    UPDATE bill_sales_invoices
                    SET paid_amount = @newInvPaid,
                        balance_amount = @newInvBalance,
                        advance_adjusted_amount = advance_adjusted_amount + @AdjustedAmount,
                        payment_status = @newPayStatus,
                        settlement_status = @newSettleStatus,
                        settled_at = CASE WHEN @newInvBalance <= 0 THEN NOW() ELSE settled_at END
                    WHERE id = @InvoiceId",
                    new { newInvPaid, newInvBalance, req.AdjustedAmount, newPayStatus, newSettleStatus, req.InvoiceId }, tran);

                tran.Commit();
                return (true, string.Empty);
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<(bool Ok, string Error)> ReverseOrRefundPaymentAsync(int companyId, int dealId, int paymentId, ReversePaymentRequest req, int userId)
        {
            using var conn = CreateConnection();
            conn.Open();
            using var tran = conn.BeginTransaction();
            try
            {
                var pay = await conn.QueryFirstOrDefaultAsync<dynamic>(
                    "SELECT id, invoice_id, amount, payment_mode, transaction_number FROM bill_invoice_payments WHERE id = @paymentId AND company_id = @companyId FOR UPDATE",
                    new { paymentId, companyId }, tran);
                if (pay == null) return (false, "Payment record not found.");

                decimal amt = Convert.ToDecimal(pay.amount);
                if (amt <= 0) return (false, "Cannot reverse a non-positive payment entry.");

                int invoiceId = Convert.ToInt32(pay.invoice_id);
                string receiptNo = $"REV-{DateTime.UtcNow:yyMM}-{Random.Shared.Next(1000, 9999)}";
                await conn.ExecuteAsync(@"
                    INSERT INTO bill_invoice_payments (
                        company_id, invoice_id, deal_id, receipt_number, amount, payment_mode,
                        transaction_number, payment_type, parent_payment_id, authorized_by,
                        validation_status, validated_by, validated_at, remarks
                    ) VALUES (
                        @companyId, @invoiceId, @dealId, @receiptNo, @NegAmt, @Mode,
                        @TxNo, @ActionType, @paymentId, @userId,
                        'Verified', @userId, NOW(), @Reason
                    )",
                    new
                    {
                        companyId,
                        invoiceId,
                        dealId,
                        receiptNo,
                        NegAmt = -amt,
                        Mode = (string)pay.payment_mode,
                        TxNo = $"REV-{(string?)pay.transaction_number ?? paymentId.ToString()}",
                        req.ActionType,
                        paymentId,
                        userId,
                        req.Reason
                    }, tran);

                var inv = await conn.QueryFirstOrDefaultAsync<dynamic>(
                    "SELECT grand_total, paid_amount FROM bill_sales_invoices WHERE id = @invoiceId FOR UPDATE",
                    new { invoiceId }, tran);
                if (inv != null)
                {
                    decimal grand = Convert.ToDecimal(inv.grand_total);
                    decimal newPaid = Math.Max(0m, Convert.ToDecimal(inv.paid_amount) - amt);
                    decimal newBal = Math.Max(0m, grand - newPaid);
                    string pStat = newPaid <= 0 ? "Unpaid" : (newBal <= 0 ? "Paid" : "Partial");
                    string sStat = req.ActionType == "Refund" ? "Refunded" : "Reversed";
                    await conn.ExecuteAsync(@"
                        UPDATE bill_sales_invoices
                        SET paid_amount = @newPaid, balance_amount = @newBal, payment_status = @pStat, settlement_status = @sStat
                        WHERE id = @invoiceId",
                        new { newPaid, newBal, pStat, sStat, invoiceId }, tran);
                }

                tran.Commit();
                return (true, string.Empty);
            }
            catch
            {
                tran.Rollback();
                throw;
            }
        }

        public async Task<List<CrmAdvancePaymentDto>> GetAllAdvancePaymentsAsync(int companyId, string? status = null, string? search = null)
        {
            using var conn = CreateConnection();
            var sql = @"
                SELECT a.id AS Id, a.company_id AS CompanyId, a.receipt_number AS ReceiptNumber,
                       a.customer_id AS CustomerId, a.deal_id AS DealId, a.quotation_id AS QuotationId,
                       a.invoice_id AS InvoiceId, a.payment_date AS PaymentDate,
                       a.expected_amount AS ExpectedAmount, a.advance_amount AS AdvanceAmount,
                       a.adjusted_amount AS AdjustedAmount, a.payment_mode AS PaymentMode,
                       a.transaction_reference AS TransactionReference, a.bank_details AS BankDetails,
                       a.payment_proof_url AS PaymentProofUrl, a.status AS Status,
                       a.verified_at AS VerifiedAt, a.remarks AS Remarks, a.created_at AS CreatedAt,
                       TRIM(CONCAT(u.first_name, ' ', COALESCE(u.last_name, ''))) AS VerifiedByName,
                       d.deal_code AS DealCode, d.deal_name AS DealName,
                       COALESCE(NULLIF(c.company_name, ''), c.customer_name, 'Customer') AS CustomerName
                FROM crm_advance_payments a
                LEFT JOIN crm_deals d ON a.deal_id = d.id
                LEFT JOIN customers c ON a.customer_id = c.id
                LEFT JOIN company_users u ON a.verified_by = u.id
                WHERE a.company_id = @companyId";

            if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "All", StringComparison.OrdinalIgnoreCase))
                sql += " AND a.status = @status";

            if (!string.IsNullOrWhiteSpace(search))
                sql += @" AND (a.receipt_number LIKE @q OR d.deal_code LIKE @q OR d.deal_name LIKE @q
                          OR c.company_name LIKE @q OR c.customer_name LIKE @q OR a.transaction_reference LIKE @q)";

            sql += " ORDER BY CASE WHEN a.status = 'Pending' THEN 0 ELSE 1 END, a.id DESC LIMIT 500";
            return (await conn.QueryAsync<CrmAdvancePaymentDto>(sql, new { companyId, status, q = $"%{search?.Trim()}%" })).ToList();
        }

        public async Task<List<CrmInvoicePaymentListDto>> GetAllDealInvoicePaymentsAsync(int companyId, string? status = null, string? search = null)
        {
            using var conn = CreateConnection();
            var sql = @"
                SELECT p.id AS Id, p.invoice_id AS InvoiceId, i.invoice_no AS InvoiceNo,
                       i.deal_id AS DealId, d.deal_code AS DealCode, d.deal_name AS DealName,
                       i.customer_id AS CustomerId,
                       COALESCE(NULLIF(c.company_name, ''), c.customer_name, 'Customer') AS CustomerName,
                       p.receipt_number AS ReceiptNumber, p.amount AS Amount, p.payment_mode AS PaymentMode,
                       p.transaction_number AS TransactionNumber, p.payment_type AS PaymentType,
                       COALESCE(NULLIF(p.validation_status, ''), 'Pending Verification') AS ValidationStatus,
                       p.remarks AS Remarks, p.created_at AS CreatedAt
                FROM bill_invoice_payments p
                JOIN bill_sales_invoices i ON p.invoice_id = i.id
                LEFT JOIN crm_deals d ON i.deal_id = d.id
                LEFT JOIN customers c ON i.customer_id = c.id
                WHERE p.company_id = @companyId";

            if (!string.IsNullOrWhiteSpace(status) && !string.Equals(status, "All", StringComparison.OrdinalIgnoreCase))
                sql += " AND COALESCE(NULLIF(p.validation_status, ''), 'Pending Verification') = @status";

            if (!string.IsNullOrWhiteSpace(search))
                sql += @" AND (p.receipt_number LIKE @q OR i.invoice_no LIKE @q OR d.deal_code LIKE @q OR d.deal_name LIKE @q
                          OR c.company_name LIKE @q OR c.customer_name LIKE @q OR p.transaction_number LIKE @q)";

            sql += " ORDER BY CASE WHEN COALESCE(NULLIF(p.validation_status, ''), 'Pending Verification') = 'Pending Verification' THEN 0 ELSE 1 END, p.id DESC LIMIT 500";
            return (await conn.QueryAsync<CrmInvoicePaymentListDto>(sql, new { companyId, status, q = $"%{search?.Trim()}%" })).ToList();
        }

        public async Task<(bool Ok, string Error)> VerifyInvoicePaymentAsync(int companyId, int paymentId, VerifyAdvancePaymentRequest req, int userId)
        {
            using var conn = CreateConnection();
            var pay = await conn.QueryFirstOrDefaultAsync<dynamic>(
                "SELECT id, invoice_id, amount FROM bill_invoice_payments WHERE id = @paymentId AND company_id = @companyId",
                new { paymentId, companyId });
            if (pay == null) return (false, "Invoice payment record not found.");

            var rows = await conn.ExecuteAsync(@"
                UPDATE bill_invoice_payments
                SET validation_status = @Status,
                    validated_by = @userId,
                    validated_at = NOW(),
                    remarks = COALESCE(NULLIF(@Remarks, ''), remarks)
                WHERE id = @paymentId AND company_id = @companyId",
                new { req.Status, userId, req.Remarks, paymentId, companyId });

            if (rows == 0) return (false, "Invoice payment record not found.");

            int invoiceId = Convert.ToInt32(pay.invoice_id);
            await conn.ExecuteAsync(@"
                UPDATE bill_sales_invoices
                SET payment_validation_status = @Status,
                    validated_by = @userId,
                    validated_at = NOW()
                WHERE id = @invoiceId AND company_id = @companyId",
                new { req.Status, userId, invoiceId, companyId });

            return (true, string.Empty);
        }

        #endregion
    }
}
