using System;
using System.Security.Claims;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs;
using CRMCommerce.MODEL.DTOs.CompanyAdmin;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/crm/{companyId:int}")]
    [Authorize] // Allow any authenticated company user or admin
    public class Phase2CrmControllers : ControllerBase
    {
        private readonly IPhase2CrmServices _crmSvc;
        private readonly IAuditLogService _audit;
        private readonly IWebHostEnvironment _env;

        public Phase2CrmControllers(IPhase2CrmServices crmSvc, IAuditLogService audit, IWebHostEnvironment env)
        {
            _crmSvc = crmSvc;
            _audit = audit;
            _env = env;
        }

        private int GetUserId()
        {
            var idClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(idClaim, out var id) ? id : 0;
        }

        private bool IsCompanyOrSuperAdmin()
        {
            var role = User.FindFirst("role_name")?.Value
                ?? User.FindFirst(ClaimTypes.Role)?.Value
                ?? User.FindFirst("role")?.Value
                ?? "";
            return role.Equals("Company Admin", StringComparison.OrdinalIgnoreCase)
                || role.Equals(AppConstants.CompanyAdminRole, StringComparison.OrdinalIgnoreCase)
                || role.Equals("Super Admin", StringComparison.OrdinalIgnoreCase)
                || role.Equals(AppConstants.SuperAdminRole, StringComparison.OrdinalIgnoreCase);
        }

        // ── Dashboard ────────────────────────────────────────────────────────
        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboardMetrics(int companyId, [FromQuery] int employeeId = 0)
        {
            if (!IsCompanyOrSuperAdmin())
            {
                int currentUserId = GetUserId();
                if (currentUserId > 0) employeeId = currentUserId;
            }
            var data = await _crmSvc.GetDashboardMetricsAsync(companyId, employeeId);
            return Ok(ApiResponse<CrmDashboardMetricsDto>.Ok(data));
        }

        // ── Leads ────────────────────────────────────────────────────────────
        [HttpGet("leads")]
        public async Task<IActionResult> GetAllLeads(int companyId, [FromQuery] string search = "", [FromQuery] string status = "", [FromQuery] int assignedEmployeeId = 0, [FromQuery] int page = 1, [FromQuery] int pageSize = 20, [FromQuery] string source = "", [FromQuery] DateTime? fromDate = null, [FromQuery] DateTime? toDate = null)
        {
            if (!IsCompanyOrSuperAdmin())
            {
                int currentUserId = GetUserId();
                if (currentUserId > 0) assignedEmployeeId = currentUserId;
            }
            var result = await _crmSvc.GetAllLeadsAsync(companyId, search, status, assignedEmployeeId, page, pageSize, source, fromDate, toDate);
            return Ok(ApiResponse<object>.Ok(new { items = result.Items, totalCount = result.TotalCount }));
        }

        [HttpGet("leads/{id}")]
        public async Task<IActionResult> GetLeadById(int companyId, int id)
        {
            var data = await _crmSvc.GetLeadByIdAsync(companyId, id);
            if (data?.Lead == null) return NotFound(ApiResponse<string>.Fail("Lead not found."));
            return Ok(ApiResponse<CrmLeadDetailsDto>.Ok(data));
        }

        [HttpPost("leads")]
        [HttpPut("leads/{id}")]
        public async Task<IActionResult> SaveLead(int companyId, int? id, [FromBody] CrmLeadDto dto)
        {
            dto.CompanyId = companyId;
            dto.Id = id ?? 0;
            var (newId, err) = await _crmSvc.SaveLeadAsync(dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = id > 0 ? "LEAD_UPDATE" : "LEAD_CREATE",
                EntityType = "Lead",
                EntityId = newId,
                Description = id > 0 ? $"Updated lead {dto.LeadName}." : $"Created lead {dto.LeadName}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<int>.Ok(newId, "Lead saved successfully."));
        }

        [HttpPost("leads/import")]
        public async Task<IActionResult> ImportLeads(int companyId, IFormFile file)
        {
            if (file == null || file.Length == 0) return BadRequest(ApiResponse<string>.Fail("No file uploaded."));
            using var stream = file.OpenReadStream();
            var result = await _crmSvc.ImportLeadsAsync(companyId, stream, GetUserId());
            
            if (result.StartsWith("Failed"))
                return BadRequest(ApiResponse<string>.Fail(result));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "LEAD_IMPORT",
                EntityType = "Lead",
                Description = result,
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<string>.Ok(result));
        }

        [HttpPost("leads/import-json")]
        public async Task<IActionResult> ImportLeadsJson(int companyId, [FromBody] List<ImportLeadRowDto> rows)
        {
            if (rows == null || rows.Count == 0)
                return BadRequest(ApiResponse<string>.Fail("No rows provided."));
            var result = await _crmSvc.ImportLeadsJsonAsync(companyId, rows, GetUserId());
            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "LEAD_IMPORT_JSON",
                EntityType = "Lead",
                Description = result,
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });
            return Ok(ApiResponse<string>.Ok(result));
        }

        [HttpPatch("leads/{id}/status")]
        public async Task<IActionResult> UpdateLeadStatus(int companyId, int id, [FromBody] string status)
        {
            var err = await _crmSvc.UpdateLeadStatusAsync(companyId, id, status, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Status updated successfully."));
        }

        [HttpPatch("leads/{id}/assign")]
        public async Task<IActionResult> AssignLead(int companyId, int id, [FromBody] int employeeId)
        {
            var err = await _crmSvc.AssignLeadAsync(companyId, id, employeeId, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Lead assigned successfully."));
        }

        [HttpPatch("leads/bulk-assign")]
        public async Task<IActionResult> BulkAssignLeads(int companyId, [FromBody] CrmBulkAssignDto dto)
        {
            var result = await _crmSvc.BulkAssignLeadsAsync(companyId, dto.LeadIds, dto.EmployeeId, GetUserId());
            return Ok(ApiResponse<string>.Ok(result));
        }

        // ── Follow Ups ───────────────────────────────────────────────────────
        [HttpPost("leads/{leadId}/followups")]
        public async Task<IActionResult> SaveFollowUp(int companyId, int leadId, [FromBody] CrmLeadFollowUpDto dto)
        {
            dto.CompanyId = companyId;
            dto.LeadId = leadId;
            var err = await _crmSvc.SaveFollowUpAsync(dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "FOLLOWUP_CREATE",
                EntityType = "Lead",
                EntityId = leadId,
                Description = $"Added follow-up to lead #{leadId}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<string>.Ok("Follow-up saved successfully."));
        }

        // ── Reports ──────────────────────────────────────────────────────────
        [HttpGet("reports/leads")]
        public async Task<IActionResult> GetLeadReport(int companyId)
        {
            var data = await _crmSvc.GetLeadReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmLeadReportDto>>.Ok(data));
        }

        [HttpGet("reports/employees")]
        public async Task<IActionResult> GetEmployeeReport(int companyId)
        {
            var data = await _crmSvc.GetEmployeeReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmEmployeeReportDto>>.Ok(data));
        }

        [HttpGet("reports/sources")]
        public async Task<IActionResult> GetLeadSourceReport(int companyId)
        {
            var data = await _crmSvc.GetLeadSourceReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmLeadSourceReportDto>>.Ok(data));
        }

        [HttpGet("reports/conversions")]
        public async Task<IActionResult> GetConversionReport(int companyId)
        {
            var data = await _crmSvc.GetConversionReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmConversionReportDto>>.Ok(data));
        }

        [HttpGet("reports/top-products")]
        public async Task<IActionResult> GetTopProductsReport(int companyId)
        {
            var data = await _crmSvc.GetTopProductsReportAsync(companyId);
            return Ok(ApiResponse<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.CrmTopProductReportDto>>.Ok(data));
        }

        // -- Lead Products ---------------------------------------------------------------
        [HttpGet("leads/{leadId:int}/products")]
        public async Task<IActionResult> GetLeadProducts(int companyId, int leadId)
        {
            var data = await _crmSvc.GetLeadProductsAsync(companyId, leadId);
            return Ok(ApiResponse<IEnumerable<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto>>.Ok(data));
        }

        [HttpPost("leads/{leadId:int}/products")]
        public async Task<IActionResult> SaveLeadProduct(int companyId, int leadId, [FromBody] CRMCommerce.MODEL.DTOs.Deals.LeadProductDto req)
        {
            var newId = await _crmSvc.SaveLeadProductAsync(companyId, leadId, req);
            return Ok(ApiResponse<int>.Ok(newId, "Lead product added."));
        }

        [HttpPost("leads/{leadId:int}/products/sync")]
        public async Task<IActionResult> SyncLeadProducts(int companyId, int leadId, [FromBody] List<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto> items)
        {
            await _crmSvc.SyncLeadProductsAsync(companyId, leadId, items ?? new List<CRMCommerce.MODEL.DTOs.Deals.LeadProductDto>());
            return Ok(ApiResponse<bool>.Ok(true, "Lead products synced."));
        }

        [HttpDelete("leads/{leadId:int}/products/{rowId:int}")]
        public async Task<IActionResult> DeleteLeadProduct(int companyId, int leadId, int rowId)
        {
            var ok = await _crmSvc.DeleteLeadProductAsync(companyId, leadId, rowId);
            return Ok(ApiResponse<bool>.Ok(ok));
        }

        [HttpGet("employees/{employeeId:int}/performance")]
        public async Task<IActionResult> GetEmployeePerformance(int companyId, int employeeId)
        {
            var data = await _crmSvc.GetEmployeePerformanceAsync(companyId, employeeId);
            return Ok(ApiResponse<CRMCommerce.MODEL.DTOs.Reports.EmployeePerformanceDto>.Ok(data));
        }

        [HttpGet("employees/{employeeId:int}/followups")]
        public async Task<IActionResult> GetEmployeeFollowups(int companyId, int employeeId, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            var data = await _crmSvc.GetEmployeeFollowupsAsync(companyId, employeeId, page, pageSize);
            return Ok(ApiResponse<IEnumerable<CRMCommerce.MODEL.DTOs.Reports.EmployeeFollowupActivityDto>>.Ok(data));
        }

        [HttpDelete("leads/{id}")]
        public async Task<IActionResult> DeleteLead(int companyId, int id)
        {
            var err = await _crmSvc.DeleteLeadAsync(companyId, id);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "LEAD_DELETE",
                EntityType = "Lead",
                EntityId = id,
                Description = $"Deleted lead #{id}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<string>.Ok("Lead deleted successfully."));
        }

        // -- Lead Notes ------------------------------------------------------------------
        [HttpPost("leads/{leadId}/notes")]
        public async Task<IActionResult> AddLeadNote(int companyId, int leadId, [FromBody] SaveCrmLeadNoteDto dto)
        {
            dto.CompanyId = companyId;
            dto.LeadId = leadId;
            var (newId, err) = await _crmSvc.SaveLeadNoteAsync(dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "NOTE_CREATE",
                EntityType = "Lead",
                EntityId = leadId,
                Description = $"Added note to lead #{leadId}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<int>.Ok(newId, "Note added successfully."));
        }

        [HttpDelete("leads/{leadId}/notes/{noteId}")]
        public async Task<IActionResult> DeleteLeadNote(int companyId, int leadId, int noteId)
        {
            var err = await _crmSvc.DeleteLeadNoteAsync(companyId, noteId);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Note deleted successfully."));
        }

        // -- Lead Documents --------------------------------------------------------------
        [HttpPost("leads/{leadId}/documents")]
        public async Task<IActionResult> UploadLeadDocument(int companyId, int leadId, IFormFile file)
        {
            if (file == null || file.Length == 0)
                return BadRequest(ApiResponse<string>.Fail("No file uploaded."));

            var allowedExtensions = new[] { ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".jpg", ".jpeg", ".png", ".gif", ".txt" };
            var ext = System.IO.Path.GetExtension(file.FileName).ToLower();
            if (!System.Array.Exists(allowedExtensions, e => e == ext))
                return BadRequest(ApiResponse<string>.Fail("File type not allowed."));

            if (file.Length > 10 * 1024 * 1024)
                return BadRequest(ApiResponse<string>.Fail("File size exceeds 10 MB limit."));

            var dir = $"uploads/crm/{companyId}";
            var webRoot = _env.WebRootPath ?? System.IO.Path.Combine(_env.ContentRootPath, "wwwroot");
            var envPath = System.IO.Path.Combine(webRoot, dir);
            System.IO.Directory.CreateDirectory(envPath);

            var fileName = $"{Guid.NewGuid()}{ext}";
            var filePath = System.IO.Path.Combine(envPath, fileName);

            using (var stream = new System.IO.FileStream(filePath, System.IO.FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var fileUrl = $"/{dir}/{fileName}";
            var fileType = ext.TrimStart('.');
            var fileSize = (int)file.Length;

            var (newId, err) = await _crmSvc.UploadLeadDocumentAsync(
                companyId, leadId, file.FileName, fileUrl, fileType, fileSize, GetUserId());

            if (!string.IsNullOrEmpty(err))
                return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "DOCUMENT_UPLOAD",
                EntityType = "Lead",
                EntityId = leadId,
                Description = $"Uploaded document {file.FileName} to lead #{leadId}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<object>.Ok(new { id = newId, fileUrl, fileName = file.FileName, fileType, fileSize }, "Document uploaded successfully."));
        }

        [HttpDelete("leads/{leadId}/documents/{docId}")]
        public async Task<IActionResult> DeleteLeadDocument(int companyId, int leadId, int docId)
        {
            var err = await _crmSvc.DeleteLeadDocumentAsync(companyId, docId);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Document deleted successfully."));
        }

        // ── States & Cities ──────────────────────────────────────────────────
        [HttpGet("states")]
        public async Task<IActionResult> GetAllStates(int companyId)
        {
            var data = await _crmSvc.GetAllStatesAsync(companyId);
            return Ok(ApiResponse<IEnumerable<CompanyStateDto>>.Ok(data));
        }

        [HttpPost("states")]
        [HttpPut("states/{id}")]
        public async Task<IActionResult> SaveState(int companyId, int? id, [FromBody] SaveCompanyStateDto dto)
        {
            var model = new CompanyStateDto
            {
                Id = id ?? 0,
                CompanyId = companyId,
                StateName = dto.StateName,
                IsActive = dto.IsActive
            };
            var (newId, err) = await _crmSvc.SaveStateAsync(model);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = id > 0 ? "STATE_UPDATE" : "STATE_CREATE",
                EntityType = "State",
                EntityId = newId,
                Description = $"Saved state {dto.StateName} (#{newId}).",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<int>.Ok(newId, "State saved successfully."));
        }

        [HttpDelete("states/{id}")]
        public async Task<IActionResult> DeleteState(int companyId, int id)
        {
            var err = await _crmSvc.DeleteStateAsync(companyId, id);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "STATE_DELETE",
                EntityType = "State",
                EntityId = id,
                Description = $"Deleted state #{id}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<string>.Ok("State deleted successfully."));
        }

        [HttpGet("cities")]
        public async Task<IActionResult> GetAllCities(int companyId, [FromQuery] int? stateId = null)
        {
            var data = await _crmSvc.GetAllCitiesAsync(companyId, stateId);
            return Ok(ApiResponse<IEnumerable<CompanyCityDto>>.Ok(data));
        }

        [HttpPost("cities")]
        [HttpPut("cities/{id}")]
        public async Task<IActionResult> SaveCity(int companyId, int? id, [FromBody] SaveCompanyCityDto dto)
        {
            var model = new CompanyCityDto
            {
                Id = id ?? 0,
                CompanyId = companyId,
                StateId = dto.StateId,
                CityName = dto.CityName,
                IsActive = dto.IsActive
            };
            var (newId, err) = await _crmSvc.SaveCityAsync(model);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = id > 0 ? "CITY_UPDATE" : "CITY_CREATE",
                EntityType = "City",
                EntityId = newId,
                Description = $"Saved city {dto.CityName} (#{newId}).",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<int>.Ok(newId, "City saved successfully."));
        }

        [HttpDelete("cities/{id}")]
        public async Task<IActionResult> DeleteCity(int companyId, int id)
        {
            var err = await _crmSvc.DeleteCityAsync(companyId, id);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "CITY_DELETE",
                EntityType = "City",
                EntityId = id,
                Description = $"Deleted city #{id}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<string>.Ok("City deleted successfully."));
        }

        // ── BORG SALES CRM: FOLLOW-UP WORKSPACE ──────────────────────────────
        [HttpGet("followups")]
        public async Task<IActionResult> GetFollowUpWorkspace(
            int companyId,
            [FromQuery] int assignedEmployeeId = 0,
            [FromQuery] string scope = "today",
            [FromQuery] string followupType = "",
            [FromQuery] string search = "",
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            if (!IsCompanyOrSuperAdmin())
            {
                int currentUserId = GetUserId();
                if (currentUserId > 0) assignedEmployeeId = currentUserId;
            }
            var data = await _crmSvc.GetFollowUpWorkspaceAsync(companyId, assignedEmployeeId, scope, followupType, search, page, pageSize);
            return Ok(ApiResponse<FollowUpWorkspaceResponseDto>.Ok(data));
        }

        [HttpPut("followups/{id}/outcome")]
        public async Task<IActionResult> UpdateFollowUpOutcome(int companyId, int id, [FromBody] UpdateFollowUpOutcomeDto dto)
        {
            var err = await _crmSvc.UpdateFollowUpOutcomeAsync(companyId, id, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "FOLLOWUP_OUTCOME",
                EntityType = "FollowUp",
                EntityId = id,
                Description = $"Logged follow-up outcome: {dto.OutcomeStatus}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<string>.Ok("Follow-up outcome logged successfully."));
        }

        // ── BORG SALES CRM: LEAD AGING & UPDATES ─────────────────────────────
        [HttpGet("leads/aging")]
        public async Task<IActionResult> GetLeadAgingSummary(int companyId)
        {
            var data = await _crmSvc.GetLeadAgingSummaryAsync(companyId);
            return Ok(ApiResponse<LeadAgingSummaryDto>.Ok(data));
        }

        // ── BORG SALES CRM: TARGET SETTING ───────────────────────────────────
        [HttpGet("targets")]
        public async Task<IActionResult> GetSalesTargets(int companyId, [FromQuery] string periodKey = "")
        {
            var data = await _crmSvc.GetSalesTargetsAsync(companyId, periodKey);
            return Ok(ApiResponse<IEnumerable<CrmSalesTargetDto>>.Ok(data));
        }

        [HttpPost("targets")]
        public async Task<IActionResult> SaveSalesTarget(int companyId, [FromBody] SaveSalesTargetDto dto)
        {
            var (id, err) = await _crmSvc.SaveSalesTargetAsync(companyId, dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "TARGET_SAVE",
                EntityType = "SalesTarget",
                EntityId = id,
                Description = $"Saved sales target for employee #{dto.EmployeeId} for period {dto.PeriodKey}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<int>.Ok(id, "Sales target saved successfully."));
        }

        // ── BORG SALES CRM: PERFORMANCE TRACKING ─────────────────────────────
        [HttpGet("performance")]
        public async Task<IActionResult> GetPerformanceTrackingSummary(int companyId, [FromQuery] string periodKey = "")
        {
            var data = await _crmSvc.GetPerformanceTrackingSummaryAsync(companyId, periodKey);
            return Ok(ApiResponse<PerformanceTrackingSummaryDto>.Ok(data));
        }

        // ── BORG SALES CRM: TAX & PROFORMA CONVERSION ────────────────────────
        [HttpPost("invoices/{id}/convert-to-tax")]
        public async Task<IActionResult> ConvertProformaToTaxInvoice(int companyId, int id)
        {
            var (taxInvId, newInvNo, err) = await _crmSvc.ConvertProformaToTaxInvoiceAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));

            await _audit.LogAsync(companyId, new LogAuditEventDto
            {
                UserId = GetUserId(),
                UserName = User.FindFirst(ClaimTypes.Name)?.Value ?? "System",
                Action = "PROFORMA_CONVERTED",
                EntityType = "SalesInvoice",
                EntityId = taxInvId,
                Description = $"Converted Proforma #{id} to Tax Invoice #{newInvNo}.",
                IpAddress = Request.HttpContext.Connection.RemoteIpAddress?.ToString()
            });

            return Ok(ApiResponse<dynamic>.Ok(new { id = taxInvId, invoiceNo = newInvNo }, "Proforma converted to Tax Invoice successfully."));
        }

        // ── ACCOUNT / CUSTOMER 360 CRM HISTORY ────────────────────────────────
        [HttpGet("customers/{customerId:int}/crm-history")]
        public async Task<IActionResult> GetCustomerCrmHistory(int companyId, int customerId)
        {
            var data = await _crmSvc.GetCustomerCrmHistoryAsync(companyId, customerId);
            return Ok(ApiResponse<CustomerCrmHistoryDto>.Ok(data));
        }

        // ── CENTRALIZED MULTI-ENTITY FOLLOW-UPS ───────────────────────────────
        [HttpGet("entities/{entityType}/{entityId:int}/followups")]
        public async Task<IActionResult> GetEntityFollowUps(int companyId, string entityType, int entityId)
        {
            var data = await _crmSvc.GetEntityFollowUpsAsync(companyId, entityType, entityId);
            return Ok(ApiResponse<IEnumerable<CrmLeadFollowUpDto>>.Ok(data));
        }

        [HttpPost("entities/{entityType}/{entityId:int}/followups")]
        public async Task<IActionResult> SaveEntityFollowUp(int companyId, string entityType, int entityId, [FromBody] CrmLeadFollowUpDto dto)
        {
            dto.CompanyId = companyId;
            dto.EntityType = entityType;
            dto.EntityId = entityId;
            var err = await _crmSvc.SaveEntityFollowUpAsync(dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Follow-up scheduled successfully."));
        }

        // ── CENTRALIZED MULTI-ENTITY DOCUMENTS ────────────────────────────────
        [HttpGet("documents")]
        public async Task<IActionResult> GetCentralDocuments(int companyId, [FromQuery] string entityType, [FromQuery] int entityId)
        {
            var data = await _crmSvc.GetCentralDocumentsAsync(companyId, entityType, entityId);
            return Ok(ApiResponse<IEnumerable<CrmCentralDocumentDto>>.Ok(data));
        }

        [HttpPost("documents")]
        public async Task<IActionResult> SaveCentralDocument(int companyId, [FromBody] SaveCrmCentralDocumentRequest req)
        {
            var (id, err) = await _crmSvc.SaveCentralDocumentAsync(companyId, req, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(id, "Document saved successfully."));
        }

        [HttpPost("documents/{id:int}/version")]
        public async Task<IActionResult> UploadDocumentVersion(int companyId, int id, [FromBody] SaveCrmCentralDocumentRequest req)
        {
            var (newId, err) = await _crmSvc.SaveCentralDocumentAsync(companyId, req, GetUserId(), id);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(newId, "New document version uploaded."));
        }

        [HttpPost("documents/{id:int}/review")]
        public async Task<IActionResult> ReviewCentralDocument(int companyId, int id, [FromBody] ReviewCrmDocumentRequest req)
        {
            var err = await _crmSvc.ReviewCentralDocumentAsync(companyId, id, req, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Document review recorded."));
        }

        [HttpGet("documents/{id:int}/reviews")]
        public async Task<IActionResult> GetDocumentReviews(int companyId, int id)
        {
            var data = await _crmSvc.GetDocumentReviewsAsync(companyId, id);
            return Ok(ApiResponse<IEnumerable<CrmDocumentReviewDto>>.Ok(data));
        }

        [HttpDelete("documents/{id:int}")]
        public async Task<IActionResult> DeleteCentralDocument(int companyId, int id)
        {
            var err = await _crmSvc.DeleteCentralDocumentAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Document deleted."));
        }
    }
}
