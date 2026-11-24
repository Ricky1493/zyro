namespace CRMCommerce.MODEL.DTOs.ProductHierarchy;

public class ProductHierarchyDto
{
    public int Id { get; set; }
    public int CompanyId { get; set; }
    public int LevelNo { get; set; }
    public string LevelName { get; set; } = string.Empty;
    public bool IsRequired { get; set; }
    public bool IsActive { get; set; }
    public DateTime CreatedAt { get; set; }
}

public class SaveHierarchyLevelDto
{
    public int Id { get; set; }
    public int LevelNo { get; set; }
    public string LevelName { get; set; } = string.Empty;
    public bool IsRequired { get; set; }
    public bool IsActive { get; set; } = true;
}
