namespace CRMCommerce.MODEL.DTOs.Cms;

public class CmsMenuDto {
    public string Id { get; set; } = string.Empty;
    public string Type { get; set; } = string.Empty;
    public string? ParentId { get; set; }
    public string Label { get; set; } = string.Empty;
    public string Url { get; set; } = string.Empty;
    public bool NewTab { get; set; }
    public int Order { get; set; }
}
