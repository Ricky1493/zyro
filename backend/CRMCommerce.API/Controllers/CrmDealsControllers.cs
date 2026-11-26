using System.Security.Claims;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.Deals;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/crm/{companyId:int}")]
    [Authorize]
    public class CrmDealsControllers : ControllerBase
    {
        private readonly ICrmDealsServices _dealsSvc;

        public CrmDealsControllers(ICrmDealsServices dealsSvc)
        {
            _dealsSvc = dealsSvc;
        }

        private int GetUserId()
        {
            var idClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(idClaim, out var id) ? id : 0;
        }

        private bool IsManagerOrAdmin()
        {
            var role = User.FindFirst(ClaimTypes.Role)?.Value ?? User.FindFirst("role")?.Value ?? "";
            return role.Equals("Company Admin", StringComparison.OrdinalIgnoreCase)
                || role.Equals("Super Admin", StringComparison.OrdinalIgnoreCase)
                || role.Equals("Sales Manager", StringComparison.OrdinalIgnoreCase)
                || role.Equals("Field Sales Manager", StringComparison.OrdinalIgnoreCase);
        }

        #region Pipelines

        [HttpGet("pipelines")]
        public async Task<IActionResult> GetPipelines(int companyId)
        {
            var list = await _dealsSvc.GetPipelinesAsync(companyId);
            return Ok(ApiResponse<List<PipelineDto>>.Ok(list));
        }

        [HttpGet("pipelines/{id:int}")]
        public async Task<IActionResult> GetPipelineById(int companyId, int id)
        {
            var pipe = await _dealsSvc.GetPipelineByIdAsync(companyId, id);
            if (pipe == null) return NotFound(ApiResponse<string>.Fail("Pipeline not found"));
            return Ok(ApiResponse<PipelineDto>.Ok(pipe));
        }

        [HttpPost("pipelines")]
        public async Task<IActionResult> CreatePipeline(int companyId, [FromBody] SavePipelineRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            var id = await _dealsSvc.SavePipelineAsync(companyId, req);
            return Ok(ApiResponse<object>.Ok(new { id, message = "Pipeline created successfully" }));
        }

        [HttpPut("pipelines/{id:int}")]
        public async Task<IActionResult> UpdatePipeline(int companyId, int id, [FromBody] SavePipelineRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            await _dealsSvc.SavePipelineAsync(companyId, req, id);
            return Ok(ApiResponse<object>.Ok(new { id, message = "Pipeline updated successfully" }));
        }

        [HttpDelete("pipelines/{id:int}")]
        public async Task<IActionResult> DeletePipeline(int companyId, int id)
        {
            var ok = await _dealsSvc.DeletePipelineAsync(companyId, id);
            if (!ok) return NotFound(ApiResponse<string>.Fail("Pipeline not found"));
            return Ok(ApiResponse<string>.Ok("Pipeline deactivated successfully"));
        }

        #endregion

        #region Deals & Kanban

        [HttpGet("deals/kanban/{pipelineId:int}")]
        public async Task<IActionResult> GetKanbanBoard(int companyId, int pipelineId, [FromQuery] int? dealOwnerId = null, [FromQuery] string? search = null)
        {
            if (!IsManagerOrAdmin())
            {
                int currentUserId = GetUserId();
                if (currentUserId > 0) dealOwnerId = currentUserId;
            }
            var board = await _dealsSvc.GetKanbanBoardAsync(companyId, pipelineId, dealOwnerId, search);
            return Ok(ApiResponse<DealKanbanBoardDto>.Ok(board));
        }

        [HttpGet("deals")]
        public async Task<IActionResult> GetDealsList(
            int companyId,
            [FromQuery] int pipelineId = 0,
            [FromQuery] int? stageId = null,
            [FromQuery] string? status = null,
            [FromQuery] int? dealOwnerId = null,
            [FromQuery] string? search = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 20)
        {
            if (!IsManagerOrAdmin())
            {
                int currentUserId = GetUserId();
                if (currentUserId > 0) dealOwnerId = currentUserId;
            }
            var result = await _dealsSvc.GetDealsListAsync(companyId, pipelineId, stageId, status, dealOwnerId, search, page, pageSize);
            return Ok(ApiResponse<object>.Ok(new { items = result.Items, totalCount = result.TotalCount }));
        }

        [HttpGet("deals/{id:int}")]
        public async Task<IActionResult> GetDealById(int companyId, int id)
        {
            var deal = await _dealsSvc.GetDealByIdAsync(companyId, id);
            if (deal == null) return NotFound(ApiResponse<string>.Fail("Deal not found"));
            return Ok(ApiResponse<DealDto>.Ok(deal));
        }

        [HttpPost("deals")]
        public async Task<IActionResult> CreateDeal(int companyId, [FromBody] CreateDealRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            int userId = GetUserId();
            var dealId = await _dealsSvc.CreateDealAsync(companyId, req, userId);
            return Ok(ApiResponse<object>.Ok(new { id = dealId, message = "Deal created successfully" }));
        }

        [HttpPut("deals/{id:int}")]
        public async Task<IActionResult> UpdateDeal(int companyId, int id, [FromBody] UpdateDealRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            int userId = GetUserId();
            var ok = await _dealsSvc.UpdateDealAsync(companyId, id, req, userId);
            if (!ok) return NotFound(ApiResponse<string>.Fail("Deal not found"));
            return Ok(ApiResponse<string>.Ok("Deal updated successfully"));
        }

        [HttpPatch("deals/{id:int}/move-stage")]
        public async Task<IActionResult> MoveDealStage(int companyId, int id, [FromBody] MoveDealStageRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            int userId = GetUserId();
            var ok = await _dealsSvc.MoveDealStageAsync(companyId, id, req, userId);
            if (!ok) return NotFound(ApiResponse<string>.Fail("Deal or target stage not found"));
            return Ok(ApiResponse<string>.Ok("Deal stage moved successfully"));
        }

        [HttpDelete("deals/{id:int}")]
        public async Task<IActionResult> DeleteDeal(int companyId, int id)
        {
            var ok = await _dealsSvc.DeleteDealAsync(companyId, id);
            if (!ok) return NotFound(ApiResponse<string>.Fail("Deal not found"));
            return Ok(ApiResponse<string>.Ok("Deal deleted successfully"));
        }

        #endregion

        #region Lead Conversion

        [HttpPost("leads/{leadId:int}/convert")]
        public async Task<IActionResult> ConvertLead(int companyId, int leadId, [FromBody] ConvertLeadToDealRequest req)
        {
            req.LeadId = leadId;
            int userId = GetUserId();
            try
            {
                var resp = await _dealsSvc.ConvertLeadToAccountDealAsync(companyId, req, userId);
                return Ok(ApiResponse<ConvertLeadToDealResponse>.Ok(resp));
            }
            catch (Exception ex)
            {
                return BadRequest(ApiResponse<string>.Fail(ex.Message));
            }
        }

        #endregion

        #region Forecast

        [HttpGet("deals/forecast")]
        public async Task<IActionResult> GetDealForecast(int companyId, [FromQuery] string? periodKey = null)
        {
            var forecast = await _dealsSvc.GetDealForecastAsync(companyId, periodKey);
            return Ok(ApiResponse<DealForecastSummaryDto>.Ok(forecast));
        }

        #endregion

        #region Account Contacts

        [HttpGet("customers/{customerId:int}/contacts")]
        public async Task<IActionResult> GetAccountContacts(int companyId, int customerId)
        {
            var list = await _dealsSvc.GetAccountContactsAsync(companyId, customerId);
            return Ok(ApiResponse<List<AccountContactDto>>.Ok(list));
        }

        [HttpPost("customers/{customerId:int}/contacts")]
        public async Task<IActionResult> CreateAccountContact(int companyId, int customerId, [FromBody] SaveAccountContactRequest req)
        {
            req.CustomerId = customerId;
            var contactId = await _dealsSvc.SaveAccountContactAsync(companyId, req);
            return Ok(ApiResponse<object>.Ok(new { id = contactId, message = "Contact added successfully" }));
        }

        [HttpPut("customers/{customerId:int}/contacts/{contactId:int}")]
        public async Task<IActionResult> UpdateAccountContact(int companyId, int customerId, int contactId, [FromBody] SaveAccountContactRequest req)
        {
            req.CustomerId = customerId;
            await _dealsSvc.SaveAccountContactAsync(companyId, req, contactId);
            return Ok(ApiResponse<object>.Ok(new { id = contactId, message = "Contact updated successfully" }));
        }

        [HttpDelete("customers/{customerId:int}/contacts/{contactId:int}")]
        public async Task<IActionResult> DeleteAccountContact(int companyId, int customerId, int contactId)
        {
            var ok = await _dealsSvc.DeleteAccountContactAsync(companyId, contactId);
            if (!ok) return NotFound(ApiResponse<string>.Fail("Contact not found"));
            return Ok(ApiResponse<string>.Ok("Contact deleted successfully"));
        }

        #endregion
    }
}
