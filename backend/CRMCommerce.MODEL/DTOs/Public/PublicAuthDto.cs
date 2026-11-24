namespace CRMCommerce.MODEL.DTOs.Public
{
    public class PublicLoginRequestDto
    {
        public string Email { get; set; } = string.Empty;
        public string? EmailOrMobile { get; set; }
        public string Password { get; set; } = string.Empty;
    }

    public class PublicLoginResponseDto
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public string CustomerName => Name;
        public string Email { get; set; } = string.Empty;
        public string Mobile { get; set; } = string.Empty;
        public string UserType { get; set; } = string.Empty; // "Customer" or "Dealer"
        public string AccessToken { get; set; } = string.Empty;
        public string Token => AccessToken;
    }

    public class PublicSignupRequestDto
    {
        public string Name { get; set; } = string.Empty;
        public string Email { get; set; } = string.Empty;
        public string Mobile { get; set; } = string.Empty;
        public string Password { get; set; } = string.Empty;
        public string UserType { get; set; } = "Customer"; // "Customer" or "Dealer"
        public string CompanyCode { get; set; } = string.Empty; // To resolve which company they belong to
    }
}
