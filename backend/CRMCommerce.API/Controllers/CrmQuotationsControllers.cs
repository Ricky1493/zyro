using System.Security.Claims;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs.Deals;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/crm/{companyId:int}/quotes")]
    [Authorize]
    public class CrmQuotationsControllers : ControllerBase
    {
        private readonly ICrmCpqServices _cpqSvc;

        public CrmQuotationsControllers(ICrmCpqServices cpqSvc)
        {
            _cpqSvc = cpqSvc;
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
                || role.Equals("CompanyAdmin", StringComparison.OrdinalIgnoreCase)
                || role.Equals("Super Admin", StringComparison.OrdinalIgnoreCase)
                || role.Equals("SuperAdmin", StringComparison.OrdinalIgnoreCase);
        }

        [HttpGet]
        public async Task<IActionResult> GetQuotations(
            int companyId,
            [FromQuery] int? dealId = null,
            [FromQuery] int? customerId = null,
            [FromQuery] int? leadId = null,
            [FromQuery] string? status = null,
            [FromQuery] string? search = null,
            [FromQuery] int page = 1,
            [FromQuery] int pageSize = 50)
        {
            int? ownerUserId = !IsCompanyOrSuperAdmin() && GetUserId() > 0 ? GetUserId() : (int?)null;
            var res = await _cpqSvc.GetQuotationsAsync(companyId, dealId, customerId, leadId, status, search, page, pageSize, ownerUserId);
            return Ok(ApiResponse<object>.Ok(new { items = res.Items, totalCount = res.TotalCount }));
        }

        [HttpGet("{id:int}")]
        public async Task<IActionResult> GetQuotationById(int companyId, int id)
        {
            var quote = await _cpqSvc.GetQuotationByIdAsync(companyId, id);
            if (quote == null) return NotFound(ApiResponse<string>.Fail("Quotation not found"));
            return Ok(ApiResponse<QuotationDto>.Ok(quote));
        }

        [HttpGet("{id:int}/revisions")]
        public async Task<IActionResult> GetRevisions(int companyId, int id)
        {
            var quote = await _cpqSvc.GetQuotationByIdAsync(companyId, id);
            if (quote == null) return NotFound(ApiResponse<string>.Fail("Quotation not found"));
            var revs = await _cpqSvc.GetQuotationRevisionsAsync(companyId, quote.QuoteNumber);
            return Ok(ApiResponse<List<QuotationDto>>.Ok(revs));
        }

        [HttpPost]
        public async Task<IActionResult> CreateQuotation(int companyId, [FromBody] CreateQuotationRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            int userId = GetUserId();
            var quoteId = await _cpqSvc.CreateQuotationAsync(companyId, req, userId);
            return Ok(ApiResponse<object>.Ok(new { id = quoteId, message = "Quotation generated successfully" }));
        }

        [HttpPost("{id:int}/revise")]
        public async Task<IActionResult> ReviseQuotation(int companyId, int id, [FromBody] ReviseQuotationRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            int userId = GetUserId();
            try
            {
                var newQuoteId = await _cpqSvc.ReviseQuotationAsync(companyId, id, req, userId);
                return Ok(ApiResponse<object>.Ok(new { id = newQuoteId, message = "New quotation revision created successfully" }));
            }
            catch (Exception ex)
            {
                return BadRequest(ApiResponse<string>.Fail(ex.Message));
            }
        }

        [HttpPatch("{id:int}/status")]
        public async Task<IActionResult> UpdateStatus(int companyId, int id, [FromBody] UpdateQuotationStatusRequest req)
        {
            int userId = GetUserId();
            var ok = await _cpqSvc.UpdateQuotationStatusAsync(companyId, id, req, userId);
            if (!ok) return NotFound(ApiResponse<string>.Fail("Quotation not found"));
            return Ok(ApiResponse<string>.Ok("Quotation status updated"));
        }

        [HttpPost("{id:int}/submit-review")]
        public async Task<IActionResult> SubmitForReview(int companyId, int id)
        {
            var (ok, err) = await _cpqSvc.SubmitForReviewAsync(companyId, id, GetUserId());
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Quotation submitted for internal review."));
        }

        [HttpPost("{id:int}/review")]
        public async Task<IActionResult> ReviewQuotation(int companyId, int id, [FromBody] ReviewQuotationRequest req)
        {
            string userName = User.FindFirst(System.Security.Claims.ClaimTypes.Name)?.Value ?? "Manager";
            var (ok, err) = await _cpqSvc.ReviewQuotationAsync(companyId, id, req, GetUserId(), userName);
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok($"Quotation marked as {req.ReviewStatus}."));
        }

        [HttpPost("{id:int}/send")]
        public async Task<IActionResult> SendQuotation(int companyId, int id, [FromBody] RecordQuotationCommunicationRequest req)
        {
            var (ok, err) = await _cpqSvc.SendQuotationAsync(companyId, id, req, GetUserId());
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Quotation sent and communication logged."));
        }

        [HttpPost("{id:int}/communications")]
        public async Task<IActionResult> RecordCommunication(int companyId, int id, [FromBody] RecordQuotationCommunicationRequest req)
        {
            var (ok, err) = await _cpqSvc.RecordCommunicationAsync(companyId, id, req, GetUserId());
            if (!ok) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Customer communication logged."));
        }

        [HttpGet("{id:int}/workflow")]
        public async Task<IActionResult> GetWorkflowDetails(int companyId, int id)
        {
            var data = await _cpqSvc.GetQuotationWorkflowDetailsAsync(companyId, id);
            return Ok(ApiResponse<QuotationWorkflowDetailsDto>.Ok(data));
        }
    }

    [ApiController]
    [Route("api/public/quotes")]
    [AllowAnonymous]
    public class PublicQuotationsController : ControllerBase
    {
        private readonly ICrmCpqServices _cpqSvc;

        public PublicQuotationsController(ICrmCpqServices cpqSvc)
        {
            _cpqSvc = cpqSvc;
        }

        [HttpGet("{publicToken}")]
        public async Task<IActionResult> GetPublicProposal(string publicToken)
        {
            var quote = await _cpqSvc.GetQuotationByPublicTokenAsync(publicToken);
            if (quote == null) return NotFound(ApiResponse<string>.Fail("Proposal not found or expired"));
            return Ok(ApiResponse<PublicQuotationDto>.Ok(quote));
        }

        [HttpPost("{publicToken}/accept")]
        public async Task<IActionResult> AcceptProposal(string publicToken, [FromBody] AcceptQuotationRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                var res = await _cpqSvc.AcceptQuotationPublicAsync(publicToken, req);
                return Ok(ApiResponse<AcceptQuotationResponse>.Ok(res));
            }
            catch (Exception ex)
            {
                return BadRequest(ApiResponse<string>.Fail(ex.Message));
            }
        }

        [HttpPost("{publicToken}/reject")]
        public async Task<IActionResult> RejectProposal(string publicToken, [FromBody] RejectQuotationRequest req)
        {
            if (!ModelState.IsValid) return BadRequest(ModelState);
            try
            {
                var res = await _cpqSvc.RejectQuotationPublicAsync(publicToken, req);
                return Ok(ApiResponse<RejectQuotationResponse>.Ok(res));
            }
            catch (Exception ex)
            {
                return BadRequest(ApiResponse<string>.Fail(ex.Message));
            }
        }
    }
}
