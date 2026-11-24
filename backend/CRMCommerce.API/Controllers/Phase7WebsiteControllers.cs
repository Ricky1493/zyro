using CRMCommerce.BAL.Interfaces;
using CRMCommerce.MODEL.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using System.Security.Claims;
using System.Threading.Tasks;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/companies/{companyId}/website")]
    [Authorize]
    public class Phase7WebsiteControllers : ControllerBase
    {
        private readonly IPhase7WebsiteServices _websiteServices;
        private readonly IEmailService _emailService;

        public Phase7WebsiteControllers(IPhase7WebsiteServices websiteServices, IEmailService emailService)
        {
            _websiteServices = websiteServices;
            _emailService = emailService;
        }

        private bool IsSuperAdmin() => User.FindFirst(ClaimTypes.Role)?.Value == "SuperAdmin";

        // Payment Gateways
        [HttpGet("gateways")]
        public async Task<IActionResult> GetPaymentGateways(int companyId)
        {
            var data = await _websiteServices.GetPaymentGatewaysAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("gateways")]
        public async Task<IActionResult> CreatePaymentGateway(int companyId, [FromBody] SavePaymentGatewayDto dto)
        {
            var (id, error) = await _websiteServices.SavePaymentGatewayAsync(companyId, 0, dto);
            if (!string.IsNullOrEmpty(error)) return BadRequest(new { Success = false, Message = error });
            return Ok(new { Success = true, Message = "Payment gateway created successfully.", Id = id });
        }

        [HttpPut("gateways/{id}")]
        public async Task<IActionResult> UpdatePaymentGateway(int companyId, int id, [FromBody] SavePaymentGatewayDto dto)
        {
            var (newId, error) = await _websiteServices.SavePaymentGatewayAsync(companyId, id, dto);
            if (!string.IsNullOrEmpty(error)) return BadRequest(new { Success = false, Message = error });
            return Ok(new { Success = true, Message = "Payment gateway updated successfully." });
        }

        [HttpDelete("gateways/{id}")]
        public async Task<IActionResult> DeletePaymentGateway(int companyId, int id)
        {
            var error = await _websiteServices.DeletePaymentGatewayAsync(companyId, id);
            if (!string.IsNullOrEmpty(error)) return BadRequest(new { Success = false, Message = error });
            return Ok(new { Success = true, Message = "Payment gateway deleted successfully." });
        }

        // Email Settings
        [HttpGet("email-settings")]
        public async Task<IActionResult> GetEmailSettings(int companyId)
        {
            var data = await _websiteServices.GetEmailSettingsAsync(companyId);
            if (data == null)
            {
                return Ok(new { Success = true, Data = new EmailSettingsDto { CompanyId = companyId } });
            }
            
            if (!IsSuperAdmin())
            {
                // Mask API credentials if not SuperAdmin
                data.ApiUsername = null;
                data.ApiPassword = null;
                data.BaseUrl = null;
            }
            
            return Ok(new { Success = true, Data = data });
        }

        [HttpPut("email-settings")]
        public async Task<IActionResult> UpdateEmailSettings(int companyId, [FromBody] SaveEmailSettingsDto dto)
        {
            var (id, error) = await _websiteServices.SaveEmailSettingsAsync(companyId, dto);
            if (!string.IsNullOrEmpty(error)) return BadRequest(new { Success = false, Message = error });
            return Ok(new { Success = true, Message = "Email settings updated successfully.", Id = id });
        }

        [HttpPost("email-settings/test")]
        public async Task<IActionResult> SendTestEmail(int companyId, [FromBody] EmailRequest request)
        {
            var response = await _emailService.SendEmailAsync(companyId, request);
            if (!response.Success) return BadRequest(new { Success = false, Message = response.Message });
            return Ok(new { Success = true, Message = response.Message });
        }

        // Social Media Links
        [HttpGet("social-media")]
        public async Task<IActionResult> GetSocialMediaLinks(int companyId)
        {
            var data = await _websiteServices.GetSocialMediaLinksAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("social-media")]
        public async Task<IActionResult> CreateSocialMediaLink(int companyId, [FromBody] SaveSocialMediaLinkDto dto)
        {
            var (id, error) = await _websiteServices.SaveSocialMediaLinkAsync(companyId, 0, dto);
            if (!string.IsNullOrEmpty(error)) return BadRequest(new { Success = false, Message = error });
            return Ok(new { Success = true, Message = "Social media link created successfully.", Id = id });
        }

        [HttpPut("social-media/{id}")]
        public async Task<IActionResult> UpdateSocialMediaLink(int companyId, int id, [FromBody] SaveSocialMediaLinkDto dto)
        {
            var (newId, error) = await _websiteServices.SaveSocialMediaLinkAsync(companyId, id, dto);
            if (!string.IsNullOrEmpty(error)) return BadRequest(new { Success = false, Message = error });
            return Ok(new { Success = true, Message = "Social media link updated successfully." });
        }

        [HttpDelete("social-media/{id}")]
        public async Task<IActionResult> DeleteSocialMediaLink(int companyId, int id)
        {
            var error = await _websiteServices.DeleteSocialMediaLinkAsync(companyId, id);
            if (!string.IsNullOrEmpty(error)) return BadRequest(new { Success = false, Message = error });
            return Ok(new { Success = true, Message = "Social media link deleted successfully." });
        }
    }
}
