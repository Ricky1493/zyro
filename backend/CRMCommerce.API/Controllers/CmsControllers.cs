using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Http;
using System.Threading.Tasks;
using System.IO;
using System;
using Microsoft.AspNetCore.Hosting;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.MODEL.DTOs.Cms;
using System.Collections.Generic;
using Dapper;

namespace CRMCommerce.API.Controllers
{
    [ApiController]
    [Route("api/companies/{companyId}/cms")]
    [Authorize(Roles = "SuperAdmin,CompanyAdmin")]
    public class CmsControllers : ControllerBase
    {
        private readonly ICmsRepositories _cmsRepo;
        private readonly IWebHostEnvironment _env;

        public CmsControllers(ICmsRepositories cmsRepo, IWebHostEnvironment env)
        {
            _cmsRepo = cmsRepo;
            _env = env;
        }

        // ==========================================
        // 1. Homepage Management
        // ==========================================
        [HttpGet("homepage")]
        public async Task<IActionResult> GetHomepageSections(int companyId)
        {
            var data = await _cmsRepo.GetHomepageSectionsAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("homepage")]
        public async Task<IActionResult> SaveHomepageSection(int companyId, [FromBody] SaveHomepageSectionDto dto)
        {
            var id = await _cmsRepo.SaveHomepageSectionAsync(0, companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully", Data = id });
        }

        [HttpPut("homepage/{id}")]
        public async Task<IActionResult> UpdateHomepageSection(int companyId, int id, [FromBody] SaveHomepageSectionDto dto)
        {
            await _cmsRepo.SaveHomepageSectionAsync(id, companyId, dto);
            return Ok(new { Success = true, Message = "Updated successfully" });
        }

        // ==========================================
        // 2. Banner Management
        // ==========================================
        [HttpGet("banners")]
        public async Task<IActionResult> GetBanners(int companyId)
        {
            var data = await _cmsRepo.GetBannersAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("banners")]
        public async Task<IActionResult> SaveBanner(int companyId, [FromBody] SaveBannerDto dto)
        {
            var id = await _cmsRepo.SaveBannerAsync(0, companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully", Data = id });
        }

        [HttpPut("banners/{id}")]
        public async Task<IActionResult> UpdateBanner(int companyId, int id, [FromBody] SaveBannerDto dto)
        {
            await _cmsRepo.SaveBannerAsync(id, companyId, dto);
            return Ok(new { Success = true, Message = "Updated successfully" });
        }

        [HttpDelete("banners/{id}")]
        public async Task<IActionResult> DeleteBanner(int companyId, int id)
        {
            await _cmsRepo.DeleteBannerAsync(id, companyId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        // ==========================================
        // 2.1 Featured Management
        // ==========================================
        [HttpGet("featured-products")]
        public async Task<IActionResult> GetFeaturedProducts(int companyId)
        {
            var data = await _cmsRepo.GetFeaturedProductsAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("featured-products")]
        public async Task<IActionResult> SaveFeaturedProduct(int companyId, [FromBody] SaveFeaturedProductDto dto)
        {
            await _cmsRepo.SaveFeaturedProductAsync(companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully" });
        }

        [HttpDelete("featured-products/{productId}")]
        public async Task<IActionResult> DeleteFeaturedProduct(int companyId, int productId)
        {
            await _cmsRepo.DeleteFeaturedProductAsync(companyId, productId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        [HttpGet("featured-categories")]
        public async Task<IActionResult> GetFeaturedCategories(int companyId)
        {
            var data = await _cmsRepo.GetFeaturedCategoriesAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("featured-categories")]
        public async Task<IActionResult> SaveFeaturedCategory(int companyId, [FromBody] SaveFeaturedCategoryDto dto)
        {
            await _cmsRepo.SaveFeaturedCategoryAsync(companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully" });
        }

        [HttpDelete("featured-categories/{categoryId}")]
        public async Task<IActionResult> DeleteFeaturedCategory(int companyId, int categoryId)
        {
            await _cmsRepo.DeleteFeaturedCategoryAsync(companyId, categoryId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        // ==========================================
        // 2.2 Product Collections
        // ==========================================
        [HttpGet("collections")]
        public async Task<IActionResult> GetProductCollections(int companyId)
        {
            var data = await _cmsRepo.GetProductCollectionsAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("collections")]
        public async Task<IActionResult> SaveProductCollection(int companyId, [FromBody] SaveProductCollectionDto dto)
        {
            var id = await _cmsRepo.SaveProductCollectionAsync(0, companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully", Data = id });
        }

        [HttpPut("collections/{id}")]
        public async Task<IActionResult> UpdateProductCollection(int companyId, int id, [FromBody] SaveProductCollectionDto dto)
        {
            await _cmsRepo.SaveProductCollectionAsync(id, companyId, dto);
            return Ok(new { Success = true, Message = "Updated successfully" });
        }

        [HttpDelete("collections/{id}")]
        public async Task<IActionResult> DeleteProductCollection(int companyId, int id)
        {
            await _cmsRepo.DeleteProductCollectionAsync(id, companyId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        [HttpGet("collections/{collectionId}/products")]
        public async Task<IActionResult> GetCollectionProducts(int companyId, int collectionId)
        {
            var data = await _cmsRepo.GetCollectionProductsAsync(collectionId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("collections/{collectionId}/products")]
        public async Task<IActionResult> SaveCollectionProduct(int companyId, int collectionId, [FromBody] SaveCollectionProductDto dto)
        {
            await _cmsRepo.SaveCollectionProductAsync(collectionId, dto);
            return Ok(new { Success = true, Message = "Saved successfully" });
        }

        [HttpPost("collections/{collectionId}/products/bulk")]
        public async Task<IActionResult> SaveCollectionProductsBulk(int companyId, int collectionId, [FromBody] List<SaveCollectionProductDto> dtos)
        {
            foreach(var dto in dtos) {
                await _cmsRepo.SaveCollectionProductAsync(collectionId, dto);
            }
            return Ok(new { Success = true, Message = "Saved successfully" });
        }

        [HttpDelete("collections/{collectionId}/products/{productId}")]
        public async Task<IActionResult> DeleteCollectionProduct(int companyId, int collectionId, int productId)
        {
            await _cmsRepo.DeleteCollectionProductAsync(collectionId, productId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        // ==========================================
        // 3. Static Pages
        // ==========================================
        [HttpGet("pages")]
        public async Task<IActionResult> GetPages(int companyId)
        {
            var data = await _cmsRepo.GetPagesAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("pages")]
        public async Task<IActionResult> SavePage(int companyId, [FromBody] SavePageDto dto)
        {
            var id = await _cmsRepo.SavePageAsync(0, companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully", Data = id });
        }

        [HttpPut("pages/{id}")]
        public async Task<IActionResult> UpdatePage(int companyId, int id, [FromBody] SavePageDto dto)
        {
            await _cmsRepo.SavePageAsync(id, companyId, dto);
            return Ok(new { Success = true, Message = "Updated successfully" });
        }

        [HttpDelete("pages/{id}")]
        public async Task<IActionResult> DeletePage(int companyId, int id)
        {
            await _cmsRepo.DeletePageAsync(id, companyId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        // ==========================================
        // 3.5 Menus
        // ==========================================
        [HttpGet("menus")]
        public async Task<IActionResult> GetMenus(int companyId)
        {
            var data = await _cmsRepo.GetMenusAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("menus")]
        public async Task<IActionResult> SaveMenus(int companyId, [FromBody] List<CmsMenuDto> menus)
        {
            try {
                await _cmsRepo.SaveMenusAsync(companyId, menus);
                return Ok(new { Success = true, Message = "Menus saved successfully" });
            } catch (Exception ex) {
                return BadRequest(new { Success = false, Message = ex.Message });
            }
        }

        // ==========================================
        // 3.6 Footer Settings
        // ==========================================
        [HttpGet("footer")]
        public async Task<IActionResult> GetFooterSettings(int companyId)
        {
            var data = await _cmsRepo.GetFooterSettingsAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("footer")]
        public async Task<IActionResult> SaveFooterSettings(int companyId, [FromBody] FooterSettingsDto dto)
        {
            try {
                await _cmsRepo.SaveFooterSettingsAsync(companyId, dto);
                return Ok(new { Success = true, Message = "Footer settings saved successfully" });
            } catch (Exception ex) {
                Console.WriteLine("Footer settings save error: " + ex.Message);
                return BadRequest(new { Success = false, Message = ex.Message });
            }
        }

        // ==========================================
        // 4. Blog Management
        // ==========================================
        [HttpGet("blogs/categories")]
        public async Task<IActionResult> GetBlogCategories(int companyId)
        {
            var data = await _cmsRepo.GetBlogCategoriesAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("blogs/categories")]
        public async Task<IActionResult> SaveBlogCategory(int companyId, [FromBody] SaveBlogCategoryDto dto)
        {
            var id = await _cmsRepo.SaveBlogCategoryAsync(0, companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully", Data = id });
        }

        [HttpPut("blogs/categories/{id}")]
        public async Task<IActionResult> UpdateBlogCategory(int companyId, int id, [FromBody] SaveBlogCategoryDto dto)
        {
            await _cmsRepo.SaveBlogCategoryAsync(id, companyId, dto);
            return Ok(new { Success = true, Message = "Updated successfully" });
        }

        [HttpDelete("blogs/categories/{id}")]
        public async Task<IActionResult> DeleteBlogCategory(int companyId, int id)
        {
            await _cmsRepo.DeleteBlogCategoryAsync(id, companyId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        [HttpGet("blogs")]
        public async Task<IActionResult> GetBlogPosts(int companyId)
        {
            var data = await _cmsRepo.GetBlogPostsAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("blogs")]
        public async Task<IActionResult> SaveBlogPost(int companyId, [FromBody] SaveBlogPostDto dto)
        {
            var id = await _cmsRepo.SaveBlogPostAsync(0, companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully", Data = id });
        }

        [HttpPut("blogs/{id}")]
        public async Task<IActionResult> UpdateBlogPost(int companyId, int id, [FromBody] SaveBlogPostDto dto)
        {
            await _cmsRepo.SaveBlogPostAsync(id, companyId, dto);
            return Ok(new { Success = true, Message = "Updated successfully" });
        }

        [HttpDelete("blogs/{id}")]
        public async Task<IActionResult> DeleteBlogPost(int companyId, int id)
        {
            await _cmsRepo.DeleteBlogPostAsync(id, companyId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        // ==========================================
        // 5. Testimonials
        // ==========================================
        [HttpGet("testimonials")]
        public async Task<IActionResult> GetTestimonials(int companyId)
        {
            var data = await _cmsRepo.GetTestimonialsAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("testimonials")]
        public async Task<IActionResult> SaveTestimonial(int companyId, [FromBody] SaveTestimonialDto dto)
        {
            var id = await _cmsRepo.SaveTestimonialAsync(0, companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully", Data = id });
        }

        [HttpPut("testimonials/{id}")]
        public async Task<IActionResult> UpdateTestimonial(int companyId, int id, [FromBody] SaveTestimonialDto dto)
        {
            await _cmsRepo.SaveTestimonialAsync(id, companyId, dto);
            return Ok(new { Success = true, Message = "Updated successfully" });
        }

        [HttpDelete("testimonials/{id}")]
        public async Task<IActionResult> DeleteTestimonial(int companyId, int id)
        {
            await _cmsRepo.DeleteTestimonialAsync(id, companyId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        // ==========================================
        // 6. FAQs
        // ==========================================
        [HttpGet("faqs")]
        public async Task<IActionResult> GetFaqs(int companyId)
        {
            var data = await _cmsRepo.GetFaqsAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("faqs")]
        public async Task<IActionResult> SaveFaq(int companyId, [FromBody] SaveFaqDto dto)
        {
            var id = await _cmsRepo.SaveFaqAsync(0, companyId, dto);
            return Ok(new { Success = true, Message = "Saved successfully", Data = id });
        }

        [HttpPut("faqs/{id}")]
        public async Task<IActionResult> UpdateFaq(int companyId, int id, [FromBody] SaveFaqDto dto)
        {
            await _cmsRepo.SaveFaqAsync(id, companyId, dto);
            return Ok(new { Success = true, Message = "Updated successfully" });
        }

        [HttpDelete("faqs/{id}")]
        public async Task<IActionResult> DeleteFaq(int companyId, int id)
        {
            await _cmsRepo.DeleteFaqAsync(id, companyId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }

        // ==========================================
        // 7. Media Library
        // ==========================================
        [HttpGet("media")]
        public async Task<IActionResult> GetMediaLibrary(int companyId)
        {
            var data = await _cmsRepo.GetMediaLibraryAsync(companyId);
            return Ok(new { Success = true, Data = data });
        }

        [HttpPost("media")]
        public async Task<IActionResult> UploadMedia(int companyId, IFormFile file, [FromForm] string folderName = "General")
        {
            if (file == null || file.Length == 0)
                return BadRequest(new { Success = false, Message = "No file uploaded." });

            var uploadsDir = Path.Combine(_env.WebRootPath, "uploads", "cms");
            if (!Directory.Exists(uploadsDir))
                Directory.CreateDirectory(uploadsDir);

            var fileExt = Path.GetExtension(file.FileName);
            var fileType = fileExt.TrimStart('.').ToUpper();
            var fileName = $"{companyId}_{Guid.NewGuid()}{fileExt}";
            var filePath = Path.Combine(uploadsDir, fileName);

            using (var stream = new FileStream(filePath, FileMode.Create))
            {
                await file.CopyToAsync(stream);
            }

            var fileUrl = $"/uploads/cms/{fileName}";
            var newId = await _cmsRepo.SaveMediaAsync(companyId, file.FileName, fileUrl, fileType, folderName, file.Length);

            return Ok(new { 
                Success = true, 
                Message = "File uploaded successfully.", 
                Data = new {
                    Id = newId,
                    FileUrl = fileUrl,
                    FileName = file.FileName,
                    FileType = fileType,
                    FolderName = folderName,
                    SizeBytes = file.Length
                } 
            });
        }

        [HttpDelete("media/{id}")]
        public async Task<IActionResult> DeleteMedia(int companyId, int id)
        {
            await _cmsRepo.DeleteMediaAsync(id, companyId);
            return Ok(new { Success = true, Message = "Deleted successfully" });
        }
    }
}
