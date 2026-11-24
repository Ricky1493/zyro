namespace CRMCommerce.MODEL.DTOs.Branding;

public class CompanyBrandingDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public string? LogoUrl { get; set; }
    public string? FaviconUrl { get; set; }
    public string ThemeColor { get; set; } = "#1976d2";
    public string PrimaryColor { get; set; } = "#1976d2";
    public string SecondaryColor { get; set; } = "#dc004e";
    public string HeaderStyle { get; set; } = "default";
    public string FooterStyle { get; set; } = "default";
    public string? WebsiteName { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }
    public string? ContactAddress { get; set; }
    public string? LoaderSubtitle { get; set; } = "Loading genuine parts & store catalog…";
    public string? LoaderBadge { get; set; } = "OEM Official";
    public bool ShowLoader { get; set; } = true;
    public DateTime UpdatedAt { get; set; }
}

public class SaveBrandingDto
{
    public string? LogoUrl { get; set; }
    public string? FaviconUrl { get; set; }
    public string ThemeColor { get; set; } = "#1976d2";
    public string PrimaryColor { get; set; } = "#1976d2";
    public string SecondaryColor { get; set; } = "#dc004e";
    public string HeaderStyle { get; set; } = "default";
    public string FooterStyle { get; set; } = "default";
    public string? WebsiteName { get; set; }
    public string? ContactEmail { get; set; }
    public string? ContactPhone { get; set; }
    public string? ContactAddress { get; set; }
    public string? LoaderSubtitle { get; set; }
    public string? LoaderBadge { get; set; }
    public bool? ShowLoader { get; set; }
}
