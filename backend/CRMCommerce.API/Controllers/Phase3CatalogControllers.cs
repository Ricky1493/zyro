using System;
using System.Collections.Generic;
using System.Security.Claims;
using System.Threading.Tasks;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.COMMON.Models;
using CRMCommerce.MODEL.DTOs;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/catalog/{companyId:int}")]
    [Authorize]
    public class Phase3CatalogControllers : ControllerBase
    {
        private readonly IPhase3CatalogServices _svc;

        public Phase3CatalogControllers(IPhase3CatalogServices svc)
        {
            _svc = svc;
        }

        private int GetUserId()
        {
            var idClaim = User.FindFirst(ClaimTypes.NameIdentifier)?.Value;
            return int.TryParse(idClaim, out var id) ? id : 0;
        }

        // ── Dashboard ─────────────────────────────────────────────────────────

        [HttpGet("dashboard")]
        public async Task<IActionResult> GetDashboard(int companyId)
        {
            var data = await _svc.GetDashboardMetricsAsync(companyId);
            return Ok(ApiResponse<CatalogDashboardMetricsDto>.Ok(data));
        }

        // ── Hierarchy Levels ──────────────────────────────────────────────────

        [HttpGet("hierarchy-levels")]
        public async Task<IActionResult> GetHierarchyLevels(int companyId)
        {
            var data = await _svc.GetHierarchyLevelsAsync(companyId);
            return Ok(ApiResponse<IEnumerable<HierarchyLevelDto>>.Ok(data));
        }

        [HttpPost("hierarchy-levels")]
        [HttpPut("hierarchy-levels")]
        public async Task<IActionResult> SaveHierarchyLevel(int companyId, [FromBody] HierarchyLevelDto dto)
        {
            dto.CompanyId = companyId;
            var (id, err) = await _svc.SaveHierarchyLevelAsync(dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(id, "Level saved successfully."));
        }

        [HttpDelete("hierarchy-levels/{id}")]
        public async Task<IActionResult> DeleteHierarchyLevel(int companyId, int id)
        {
            var err = await _svc.DeleteHierarchyLevelAsync(id, companyId);
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Level deleted."));
        }

        // ── Hierarchy Nodes ───────────────────────────────────────────────────

        [HttpGet("hierarchy-nodes")]
        public async Task<IActionResult> GetHierarchyNodes(int companyId, [FromQuery] int levelId = 0, [FromQuery] int parentId = 0)
        {
            if (levelId == 0)
            {
                var all = await _svc.GetAllHierarchyNodesAsync(companyId);
                return Ok(ApiResponse<IEnumerable<HierarchyNodeDto>>.Ok(all));
            }
            var data = await _svc.GetHierarchyNodesByLevelAsync(companyId, levelId, parentId);
            return Ok(ApiResponse<IEnumerable<HierarchyNodeDto>>.Ok(data));
        }

        [HttpPost("hierarchy-nodes")]
        [HttpPut("hierarchy-nodes")]
        public async Task<IActionResult> SaveHierarchyNode(int companyId, [FromBody] HierarchyNodeDto dto)
        {
            dto.CompanyId = companyId;
            var (id, err) = await _svc.SaveHierarchyNodeAsync(dto, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(id, "Node saved successfully."));
        }

        [HttpDelete("hierarchy-nodes/{id}")]
        public async Task<IActionResult> DeleteHierarchyNode(int id, int companyId)
        {
            var result = await _svc.DeleteHierarchyNodeAsync(id, companyId);
            if (!string.IsNullOrEmpty(result) && result.StartsWith("Failed")) return BadRequest(ApiResponse<string>.Fail(result));
            return Ok(ApiResponse<string>.Ok(result ?? "Deleted successfully"));
        }

        [HttpPost("hierarchy-nodes/{levelId}/import")]
        public async Task<IActionResult> ImportHierarchyNodes(int companyId, int levelId, IFormFile file)
        {
            if (file == null || file.Length == 0) return BadRequest(ApiResponse<string>.Fail("No file uploaded."));
            using var stream = file.OpenReadStream();
            var result = await _svc.ImportHierarchyNodesAsync(companyId, levelId, stream, GetUserId());
            if (result.StartsWith("Failed")) return BadRequest(ApiResponse<string>.Fail(result));
            return Ok(ApiResponse<string>.Ok(result));
        }

        // ── Products ──────────────────────────────────────────────────────────

        [HttpGet("products")]
        public async Task<IActionResult> GetAllProducts(int companyId,
            [FromQuery] string search = "", [FromQuery] string status = "",
            [FromQuery] int nodeId = 0, [FromQuery] int page = 1, [FromQuery] int pageSize = 20)
        {
            var result = await _svc.GetAllProductsAsync(companyId, search, status, nodeId, page, pageSize);
            return Ok(ApiResponse<object>.Ok(new { items = result.Items, totalCount = result.TotalCount }));
        }

        [HttpGet("products/{id}")]
        public async Task<IActionResult> GetProductById(int companyId, int id)
        {
            var data = await _svc.GetProductByIdAsync(companyId, id);
            if (data?.Product == null) return NotFound(ApiResponse<string>.Fail("Product not found."));
            return Ok(ApiResponse<ProductDetailDto>.Ok(data));
        }

        [HttpPost("products")]
        [HttpPut("products/{id?}")]
        public async Task<IActionResult> SaveProduct(int companyId, [FromBody] ProductSaveRequestDto request, int? id = null)
        {
            if (id.HasValue) request.Product.Id = id.Value;
            var (newId, err) = await _svc.SaveProductAsync(request, companyId, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(newId, "Product saved successfully."));
        }

        [HttpPatch("products/{id}/status")]
        public async Task<IActionResult> UpdateProductStatus(int companyId, int id, [FromBody] string status)
        {
            var err = await _svc.UpdateProductStatusAsync(id, companyId, status, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<string>.Ok("Status updated."));
        }

        [HttpPost("products/{id}/clone")]
        public async Task<IActionResult> CloneProduct(int companyId, int id)
        {
            var (newId, err) = await _svc.CloneProductAsync(companyId, id, GetUserId());
            if (!string.IsNullOrEmpty(err)) return BadRequest(ApiResponse<string>.Fail(err));
            return Ok(ApiResponse<int>.Ok(newId, "Product cloned successfully."));
        }

        [HttpPost("products/import")]
        public async Task<IActionResult> ImportProducts(int companyId, IFormFile file, [FromQuery] bool upsert = true)
        {
            if (file == null || file.Length == 0) return BadRequest(ApiResponse<string>.Fail("No file uploaded."));
            using var stream = file.OpenReadStream();
            var result = await _svc.ImportProductsAsync(companyId, stream, GetUserId(), upsert);
            return Ok(ApiResponse<ProductBulkImportResultDto>.Ok(result, "Bulk product import processed."));
        }

        [HttpGet("products/import-template")]
        public async Task<IActionResult> GetImportTemplate(int companyId)
        {
            var csv = await _svc.GetProductImportTemplateAsync(companyId);
            return File(csv, "text/csv", "Zyro_Product_Import_Template.csv");
        }

        [HttpGet("products/export")]
        public async Task<IActionResult> ExportProducts(int companyId, [FromQuery] string search = "", [FromQuery] string status = "")
        {
            var csv = await _svc.ExportProductsAsync(companyId, search, status);
            return File(csv, "text/csv", $"Products_Export_{DateTime.Now:yyyyMMdd}.csv");
        }

        [HttpPost("products/upload-media")]
        public async Task<IActionResult> UploadMedia(int companyId, IFormFile file)
        {
            if (file == null || file.Length == 0) return BadRequest(ApiResponse<string>.Fail("No file uploaded."));
            
            var ext = System.IO.Path.GetExtension(file.FileName).ToLower();
            var dir = "uploads/products";
            var envPath = System.IO.Path.Combine(System.IO.Directory.GetCurrentDirectory(), "wwwroot", dir);
            System.IO.Directory.CreateDirectory(envPath);

            var fileName = $"{Guid.NewGuid()}{ext}";
            var filePath = System.IO.Path.Combine(envPath, fileName);

            using (var stream = new System.IO.FileStream(filePath, System.IO.FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            return Ok(ApiResponse<string>.Ok($"/{dir}/{fileName}"));
        }
    }
}
