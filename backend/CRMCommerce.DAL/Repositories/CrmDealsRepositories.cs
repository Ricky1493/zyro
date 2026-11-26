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
                JOIN crm_pipelines p ON d.pipeline_id = p.id
                JOIN crm_pipeline_stages s ON d.stage_id = s.id
                JOIN customers c ON d.customer_id = c.id
                LEFT JOIN crm_account_contacts ac ON d.contact_id = ac.id
                LEFT JOIN company_users u ON d.deal_owner_id = u.id
                WHERE d.company_id = @companyId AND d.pipeline_id = @pipelineId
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

            foreach (var st in pipe.Stages.OrderBy(s => s.DisplayOrder))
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
                       d.lead_source_id AS LeadSourceId, d.status AS Status, d.loss_reason AS LossReason,
                       d.won_order_id AS WonOrderId, d.custom_fields AS CustomFields, d.remarks AS Remarks,
                       d.created_at AS CreatedAt, d.updated_at AS UpdatedAt
                FROM crm_deals d
                JOIN crm_pipelines p ON d.pipeline_id = p.id
                JOIN crm_pipeline_stages s ON d.stage_id = s.id
                JOIN customers c ON d.customer_id = c.id
                LEFT JOIN crm_account_contacts ac ON d.contact_id = ac.id
                LEFT JOIN company_users u ON d.deal_owner_id = u.id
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
            var p = new DynamicParameters();
            p.Add("p_company_id", companyId, DbType.Int32);
            p.Add("p_lead_id", req.LeadId, DbType.Int32);
            p.Add("p_deal_name", req.DealName, DbType.String);
            p.Add("p_deal_value", req.DealValue, DbType.Decimal);
            p.Add("p_expected_close", req.ExpectedCloseDate.ToString("yyyy-MM-dd"), DbType.Date);
            p.Add("p_deal_owner_id", req.DealOwnerId > 0 ? req.DealOwnerId : userId, DbType.Int32);
            p.Add("p_pipeline_id", req.PipelineId > 0 ? req.PipelineId : 1, DbType.Int32);
            p.Add("p_user_id", userId, DbType.Int32);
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
    }
}
