using System.ComponentModel.DataAnnotations;

namespace CRMCommerce.MODEL.DTOs.Deals
{
    public class QuotationDto
    {
        public int Id { get; set; }
        public int CompanyId { get; set; }
        public string? CompanyName { get; set; }
        public string? CompanyLogo { get; set; }
        public string? CompanyAddress { get; set; }
        public string? CompanyGstin { get; set; }
        public string? CompanyEmail { get; set; }
        public string? CompanyMobile { get; set; }
        public string? CompanyWebsite { get; set; }
        public int DealId { get; set; }
        public string? DealName { get; set; }
        public string? DealCode { get; set; }
        public int CustomerId { get; set; }
        public int? LeadId { get; set; }
        public string? CustomerName { get; set; }
        public string? ContactPerson { get; set; }
        public string? CustomerMobile { get; set; }
        public string? CustomerEmail { get; set; }
        public string? CustomerGstin { get; set; }
        public string QuoteNumber { get; set; } = string.Empty;
        public int RevisionNumber { get; set; } = 1;
        public decimal Subtotal { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal TaxAmount { get; set; }
        public decimal GrandTotal { get; set; }
        public string Status { get; set; } = "Draft"; // Draft, PendingApproval, Approved, Sent, Accepted, Rejected
        public string? TermsConditions { get; set; }
        public string PublicToken { get; set; } = string.Empty;
        public DateTime ValidUntil { get; set; }
        public int CreatedBy { get; set; }
        public string? CreatedByName { get; set; }
        public string? CreatorDesignation { get; set; }
        public string? CreatorDepartment { get; set; }
        public string? CreatorEmail { get; set; }
        public string? CreatorMobile { get; set; }
        public DateTime CreatedAt { get; set; }
        public DateTime UpdatedAt { get; set; }
        public List<QuotationItemDto> Items { get; set; } = new();
    }

    public class QuotationItemDto
    {
        public int Id { get; set; }
        public int QuotationId { get; set; }
        public int? ProductId { get; set; }
        public string ItemName { get; set; } = string.Empty;
        public string? ProductName { get; set; }
        public string? Description { get; set; }
        public string? Sku { get; set; }
        public int Quantity { get; set; } = 1;
        public decimal UnitPrice { get; set; }
        public decimal DiscountPercent { get; set; }
        public decimal TaxPercent { get; set; } = 18.00m;
        public decimal LineTotal { get; set; }
    }

    public class CreateQuotationRequest
    {
        [Required]
        public int DealId { get; set; }
        [Required]
        public int CustomerId { get; set; }
        public int? LeadId { get; set; }
        public DateTime ValidUntil { get; set; } = DateTime.UtcNow.AddDays(30);
        public string? TermsConditions { get; set; }
        [Required]
        public List<QuotationItemDto> Items { get; set; } = new();
    }

    public class ReviseQuotationRequest
    {
        public DateTime ValidUntil { get; set; } = DateTime.UtcNow.AddDays(30);
        public string? TermsConditions { get; set; }
        [Required]
        public List<QuotationItemDto> Items { get; set; } = new();
        public string? RevisionRemarks { get; set; }
    }

    public class UpdateQuotationStatusRequest
    {
        [Required]
        public string Status { get; set; } = "Approved"; // PendingApproval, Approved, Sent, Rejected
        public string? Remarks { get; set; }
    }

    public class PublicQuotationDto
    {
        public string QuoteNumber { get; set; } = string.Empty;
        public int RevisionNumber { get; set; } = 1;
        public string CompanyName { get; set; } = string.Empty;
        public string? CompanyLogo { get; set; }
        public string? CompanyAddress { get; set; }
        public string? CustomerName { get; set; }
        public string? ContactPerson { get; set; }
        public string? CustomerMobile { get; set; }
        public string? CustomerEmail { get; set; }
        public string? DealName { get; set; }
        public decimal Subtotal { get; set; }
        public decimal DiscountAmount { get; set; }
        public decimal TaxAmount { get; set; }
        public decimal GrandTotal { get; set; }
        public string Status { get; set; } = "Sent";
        public DateTime ValidUntil { get; set; }
        public string? TermsConditions { get; set; }
        public List<QuotationItemDto> Items { get; set; } = new();
    }

    public class AcceptQuotationRequest
    {
        [Required]
        public string SignerName { get; set; } = string.Empty;
        public string? SignatureDataUrl { get; set; } // Base64 signature image
        public string? SignerDesignation { get; set; }
        public string? ClientRemarks { get; set; }
    }

    public class AcceptQuotationResponse
    {
        public bool Success { get; set; } = true;
        public string Message { get; set; } = "Quotation accepted successfully!";
        public int? OrderId { get; set; }
        public string? OrderNumber { get; set; }
    }
}
