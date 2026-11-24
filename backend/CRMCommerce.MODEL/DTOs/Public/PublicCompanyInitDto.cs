using System.Collections.Generic;
using CRMCommerce.MODEL.DTOs.Cms;

namespace CRMCommerce.MODEL.DTOs.Public
{
    public class PublicCompanyInitDto
    {
        public int CompanyId { get; set; }
        public string CompanyName { get; set; } = string.Empty;
        public string CompanyCode { get; set; } = string.Empty;
        
        // Modules
        public bool IsCrmEnabled { get; set; }
        public bool IsCommerceEnabled { get; set; }
        public bool IsStaticWebsiteEnabled { get; set; }

        public PublicBrandingDto Branding { get; set; } = new();
        public List<CmsMenuDto> Menus { get; set; } = new();
        public FooterSettingsDto Footer { get; set; } = new();
        public List<PageDto> Pages { get; set; } = new();
    }
}
