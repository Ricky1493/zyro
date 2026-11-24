using System;
using System.Collections.Generic;
using System.Data;
using System.Linq;
using System.Text.Json;
using System.Threading.Tasks;
using CRMCommerce.COMMON.Models;
using Dapper;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;
using MySql.Data.MySqlClient;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/crm/{companyId:int}")]
    [Authorize]
    public class CrmOmnichannelControllers : ControllerBase
    {
        private readonly string _connectionString;

        public CrmOmnichannelControllers(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("Default")
                ?? throw new InvalidOperationException("Default connection string not found");
        }

        private IDbConnection CreateConnection() => new MySqlConnection(_connectionString);

        // ── 1. Omnichannel Communications Feed ───────────────────────────────
        [HttpGet("communications")]
        public async Task<IActionResult> GetCommunications(
            int companyId,
            [FromQuery] int? leadId,
            [FromQuery] int? dealId,
            [FromQuery] string channel = "",
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            using var conn = CreateConnection();
            string sql = @"
                SELECT c.id, c.company_id AS CompanyId, c.lead_id AS LeadId, c.deal_id AS DealId,
                       c.channel, c.direction, c.from_address AS FromAddress, c.to_address AS ToAddress,
                       c.content, c.status, c.created_at AS CreatedAt,
                       l.lead_name AS LeadName, l.mobile AS LeadMobile, l.email AS LeadEmail
                FROM crm_communications c
                LEFT JOIN crm_leads l ON l.id = c.lead_id
                WHERE c.company_id = @companyId
            ";

            if (leadId.HasValue && leadId.Value > 0) sql += " AND c.lead_id = @leadId";
            if (dealId.HasValue && dealId.Value > 0) sql += " AND c.deal_id = @dealId";
            if (!string.IsNullOrEmpty(channel)) sql += " AND c.channel = @channel";

            sql += " ORDER BY c.created_at DESC LIMIT @limit OFFSET @offset;";

            var items = await conn.QueryAsync<dynamic>(sql, new
            {
                companyId,
                leadId,
                dealId,
                channel,
                limit = pageSize,
                offset = (page - 1) * pageSize
            });

            return Ok(ApiResponse<dynamic>.Ok(items));
        }

        [HttpPost("communications")]
        public async Task<IActionResult> SendCommunication(int companyId, [FromBody] SendCommunicationRequest req)
        {
            if (string.IsNullOrWhiteSpace(req.Content))
                return BadRequest(ApiResponse<string>.Fail("Message content cannot be empty."));

            using var conn = CreateConnection();
            const string sql = @"
                INSERT INTO crm_communications
                (company_id, lead_id, deal_id, channel, direction, from_address, to_address, content, status, created_at)
                VALUES
                (@companyId, @LeadId, @DealId, @Channel, 'Outbound', @FromAddress, @ToAddress, @Content, 'Delivered', NOW());
                SELECT LAST_INSERT_ID();
            ";

            int id = await conn.ExecuteScalarAsync<int>(sql, new
            {
                companyId,
                req.LeadId,
                req.DealId,
                Channel = string.IsNullOrEmpty(req.Channel) ? "WhatsApp" : req.Channel,
                FromAddress = req.FromAddress ?? "Company Admin",
                ToAddress = req.ToAddress ?? "",
                req.Content
            });

            return Ok(ApiResponse<dynamic>.Ok(new { id, message = $"{req.Channel} message sent & logged successfully." }));
        }

        // ── 2. Intelligent Routing Rules ─────────────────────────────────────
        [HttpGet("routing-rules")]
        public async Task<IActionResult> GetRoutingRules(int companyId)
        {
            using var conn = CreateConnection();
            const string sql = @"
                SELECT id, company_id AS CompanyId, rule_name AS RuleName, priority,
                       criteria_json AS CriteriaJson, assign_strategy AS AssignStrategy,
                       target_employee_ids AS TargetEmployeeIds, is_active AS IsActive
                FROM crm_lead_routing_rules
                WHERE company_id = @companyId
                ORDER BY priority ASC, id ASC;
            ";
            var rules = await conn.QueryAsync<dynamic>(sql, new { companyId });
            return Ok(ApiResponse<dynamic>.Ok(rules));
        }

        [HttpPost("routing-rules")]
        public async Task<IActionResult> SaveRoutingRule(int companyId, [FromBody] SaveRoutingRuleRequest req)
        {
            using var conn = CreateConnection();
            if (req.Id > 0)
            {
                const string updateSql = @"
                    UPDATE crm_lead_routing_rules
                    SET rule_name = @RuleName, priority = @Priority, criteria_json = @CriteriaJson,
                        assign_strategy = @AssignStrategy, target_employee_ids = @TargetEmployeeIds,
                        is_active = @IsActive, updated_at = NOW()
                    WHERE id = @Id AND company_id = @companyId;
                ";
                await conn.ExecuteAsync(updateSql, new
                {
                    req.Id,
                    companyId,
                    req.RuleName,
                    req.Priority,
                    CriteriaJson = req.CriteriaJson ?? "{}",
                    req.AssignStrategy,
                    TargetEmployeeIds = req.TargetEmployeeIds ?? "[]",
                    IsActive = req.IsActive ? 1 : 0
                });
                return Ok(ApiResponse<string>.Ok("Routing rule updated successfully."));
            }
            else
            {
                const string insertSql = @"
                    INSERT INTO crm_lead_routing_rules
                    (company_id, rule_name, priority, criteria_json, assign_strategy, target_employee_ids, is_active, created_at)
                    VALUES
                    (@companyId, @RuleName, @Priority, @CriteriaJson, @AssignStrategy, @TargetEmployeeIds, @IsActive, NOW());
                    SELECT LAST_INSERT_ID();
                ";
                int id = await conn.ExecuteScalarAsync<int>(insertSql, new
                {
                    companyId,
                    req.RuleName,
                    req.Priority,
                    CriteriaJson = req.CriteriaJson ?? "{}",
                    req.AssignStrategy,
                    TargetEmployeeIds = req.TargetEmployeeIds ?? "[]",
                    IsActive = req.IsActive ? 1 : 0
                });
                return Ok(ApiResponse<dynamic>.Ok(new { id, message = "Routing rule created successfully." }));
            }
        }

        // ── 3. SLA Escalation Policies ───────────────────────────────────────
        [HttpGet("sla-policies")]
        public async Task<IActionResult> GetSlaPolicies(int companyId)
        {
            using var conn = CreateConnection();
            const string sql = @"
                SELECT s.id, s.company_id AS CompanyId, s.policy_name AS PolicyName,
                       s.max_response_time_minutes AS MaxResponseTimeMinutes,
                       s.escalation_employee_id AS EscalationEmployeeId,
                       s.is_active AS IsActive,
                       e.full_name AS EscalationEmployeeName
                FROM crm_sla_policies s
                LEFT JOIN employees e ON e.id = s.escalation_employee_id
                WHERE s.company_id = @companyId;
            ";
            var policies = await conn.QueryAsync<dynamic>(sql, new { companyId });
            return Ok(ApiResponse<dynamic>.Ok(policies));
        }

        [HttpPost("sla-policies")]
        public async Task<IActionResult> SaveSlaPolicy(int companyId, [FromBody] SaveSlaPolicyRequest req)
        {
            using var conn = CreateConnection();
            const string sql = @"
                INSERT INTO crm_sla_policies
                (company_id, policy_name, max_response_time_minutes, escalation_employee_id, is_active, created_at)
                VALUES
                (@companyId, @PolicyName, @MaxResponseTimeMinutes, @EscalationEmployeeId, 1, NOW())
                ON DUPLICATE KEY UPDATE
                    policy_name = VALUES(policy_name),
                    max_response_time_minutes = VALUES(max_response_time_minutes),
                    escalation_employee_id = VALUES(escalation_employee_id),
                    is_active = 1,
                    updated_at = NOW();
            ";
            await conn.ExecuteAsync(sql, new
            {
                companyId,
                req.PolicyName,
                req.MaxResponseTimeMinutes,
                req.EscalationEmployeeId
            });
            return Ok(ApiResponse<string>.Ok("SLA policy saved successfully."));
        }
    }

    // ── Public Marketplace Webhooks Endpoint ─────────────────────────────────
    [ApiController]
    [Route("api/public/webhooks")]
    [AllowAnonymous]
    public class PublicWebhooksController : ControllerBase
    {
        private readonly string _connectionString;

        public PublicWebhooksController(IConfiguration configuration)
        {
            _connectionString = configuration.GetConnectionString("Default")
                ?? throw new InvalidOperationException("Default connection string not found");
        }

        [HttpPost("{provider}/{companyId:int}")]
        public async Task<IActionResult> IngestMarketplaceWebhook(string provider, int companyId, [FromBody] JsonElement rawPayload)
        {
            using var conn = new MySqlConnection(_connectionString);
            string leadName = "Marketplace Lead";
            string mobile = "";
            string email = "";
            string query = rawPayload.ToString();

            // Extract based on standard payload schemas
            if (rawPayload.TryGetProperty("SENDER_NAME", out var sn)) leadName = sn.GetString() ?? leadName;
            else if (rawPayload.TryGetProperty("name", out var n)) leadName = n.GetString() ?? leadName;

            if (rawPayload.TryGetProperty("SENDER_MOBILE", out var sm)) mobile = sm.GetString() ?? mobile;
            else if (rawPayload.TryGetProperty("mobile", out var m)) mobile = m.GetString() ?? mobile;

            if (rawPayload.TryGetProperty("SENDER_EMAIL", out var se)) email = se.GetString() ?? email;
            else if (rawPayload.TryGetProperty("email", out var e)) email = e.GetString() ?? email;

            if (rawPayload.TryGetProperty("QUERY_MESSAGE", out var qm)) query = qm.GetString() ?? query;

            // Generate unique lead code
            string leadCode = $"{provider.ToUpper().Substring(0, Math.Min(4, provider.Length))}-{DateTime.UtcNow:yyMMddHHmmss}";

            // Insert new lead
            const string insertLeadSql = @"
                INSERT INTO crm_leads 
                (company_id, lead_code, lead_name, mobile, email, source, status, requirement, created_at)
                VALUES 
                (@companyId, @leadCode, @leadName, @mobile, @email, @provider, 'New', @query, NOW());
                SELECT LAST_INSERT_ID();
            ";

            int newLeadId = await conn.ExecuteScalarAsync<int>(insertLeadSql, new
            {
                companyId,
                leadCode,
                leadName,
                mobile,
                email,
                provider = $"{provider} Webhook",
                query
            });

            // Log inbound communication
            const string insertCommSql = @"
                INSERT INTO crm_communications
                (company_id, lead_id, channel, direction, from_address, to_address, content, payload, status, created_at)
                VALUES
                (@companyId, @newLeadId, 'Webhook', 'Inbound', @mobile, @provider, @query, @payload, 'Received', NOW());
            ";
            await conn.ExecuteAsync(insertCommSql, new
            {
                companyId,
                newLeadId,
                mobile,
                provider,
                query,
                payload = rawPayload.ToString()
            });

            return Ok(new { success = true, leadId = newLeadId, leadCode, message = "Webhook ingested successfully." });
        }
    }

    public class SendCommunicationRequest
    {
        public int? LeadId { get; set; }
        public int? DealId { get; set; }
        public string Channel { get; set; } = "WhatsApp";
        public string? FromAddress { get; set; }
        public string? ToAddress { get; set; }
        public string Content { get; set; } = string.Empty;
    }

    public class SaveRoutingRuleRequest
    {
        public int Id { get; set; }
        public string RuleName { get; set; } = string.Empty;
        public int Priority { get; set; } = 1;
        public string CriteriaJson { get; set; } = "{}";
        public string AssignStrategy { get; set; } = "RoundRobin";
        public string TargetEmployeeIds { get; set; } = "[]";
        public bool IsActive { get; set; } = true;
    }

    public class SaveSlaPolicyRequest
    {
        public string PolicyName { get; set; } = string.Empty;
        public int MaxResponseTimeMinutes { get; set; } = 60;
        public int EscalationEmployeeId { get; set; } = 1;
    }
}
