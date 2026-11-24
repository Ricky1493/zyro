using FluentValidation;
using CRMCommerce.MODEL.DTOs.Auth;
using CRMCommerce.MODEL.DTOs.Company;
using CRMCommerce.MODEL.DTOs.CompanyAdmin;
using CRMCommerce.MODEL.DTOs.Subscription;
using CRMCommerce.MODEL.DTOs;

namespace CRMCommerce.BAL.Validators;

public class LoginRequestValidator : AbstractValidator<LoginRequestDto>
{
    public LoginRequestValidator()
    {
        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email is required.")
            .EmailAddress().WithMessage("Invalid email format.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Password is required.")
            .MinimumLength(6).WithMessage("Password must be at least 6 characters.");
    }
}

public class CreateCompanyValidator : AbstractValidator<CreateCompanyDto>
{
    public CreateCompanyValidator()
    {
        RuleFor(x => x.CompanyName).NotEmpty().MaximumLength(200);
        RuleFor(x => x.CompanyCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.ContactPerson).NotEmpty().MaximumLength(150);
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        RuleFor(x => x.Mobile).NotEmpty().MaximumLength(20);
        RuleFor(x => x.ThemeColor).NotEmpty().Matches(@"^#[0-9A-Fa-f]{6}$")
            .WithMessage("Theme color must be a valid hex color (e.g., #1976d2).");
        RuleFor(x => x.Status).Must(s => new[] { "active", "inactive", "suspended" }.Contains(s))
            .WithMessage("Status must be active, inactive, or suspended.");
    }
}

public class SavePlanValidator : AbstractValidator<SavePlanDto>
{
    public SavePlanValidator()
    {
        RuleFor(x => x.PlanName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.PlanType).Must(t => new[] { "crm", "commerce", "business" }.Contains(t))
            .WithMessage("Plan type must be crm, commerce, or business.");
        RuleFor(x => x.MonthlyPrice).GreaterThanOrEqualTo(0);
        RuleFor(x => x.YearlyPrice).GreaterThanOrEqualTo(0);
        RuleFor(x => x.UserLimit).GreaterThan(0);
        RuleFor(x => x.StorageLimitGb).GreaterThan(0);
    }
}

public class CreateFirstCompanyAdminValidator : AbstractValidator<CreateFirstCompanyAdminDto>
{
    public CreateFirstCompanyAdminValidator()
    {
        RuleFor(x => x.EmployeeCode)
            .NotEmpty().WithMessage("Employee code is required.")
            .MaximumLength(50);

        RuleFor(x => x.FirstName)
            .NotEmpty().WithMessage("First name is required.")
            .MaximumLength(100);

        RuleFor(x => x.LastName)
            .NotEmpty().WithMessage("Last name is required.")
            .MaximumLength(100);

        RuleFor(x => x.Mobile)
            .NotEmpty().WithMessage("Mobile number is required.")
            .MaximumLength(20);

        RuleFor(x => x.Email)
            .NotEmpty().WithMessage("Email is required.")
            .EmailAddress().WithMessage("Invalid email format.");

        RuleFor(x => x.Password)
            .NotEmpty().WithMessage("Password is required.")
            .MinimumLength(8).WithMessage("Password must be at least 8 characters.")
            .Matches(@"[A-Z]").WithMessage("Password must contain at least one uppercase letter.")
            .Matches(@"[0-9]").WithMessage("Password must contain at least one number.");
    }
}

public class UpdateCompanyAdminValidator : AbstractValidator<UpdateCompanyAdminDto>
{
    public UpdateCompanyAdminValidator()
    {
        RuleFor(x => x.EmployeeCode).NotEmpty().MaximumLength(50);
        RuleFor(x => x.FirstName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.LastName).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Mobile).NotEmpty().MaximumLength(20);
        RuleFor(x => x.Email).NotEmpty().EmailAddress();
        
        RuleFor(x => x.Password)
            .MinimumLength(8).WithMessage("Password must be at least 8 characters.")
            .Matches(@"[A-Z]").WithMessage("Password must contain at least one uppercase letter.")
            .Matches(@"[0-9]").WithMessage("Password must contain at least one number.")
            .When(x => !string.IsNullOrEmpty(x.Password));
    }
}

public class SaveCustomerValidator : AbstractValidator<SaveCustomerDto>
{
    public SaveCustomerValidator()
    {
        RuleFor(x => x.CustomerName).NotEmpty().MaximumLength(255);
        RuleFor(x => x.Mobile).NotEmpty().Matches(@"^\d{10,20}$");
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Status).Must(x => new[] { "Active", "Inactive", "Blocked" }.Contains(x));
    }
}

public class SaveDealerValidator : AbstractValidator<SaveDealerDto>
{
    public SaveDealerValidator()
    {
        RuleFor(x => x.DealerName).NotEmpty().MaximumLength(255);
        RuleFor(x => x.Mobile).NotEmpty().Matches(@"^\d{10,20}$");
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Status).Must(x => new[] { "Active", "Inactive", "Blocked" }.Contains(x));
    }
}

public class SaveCustomerAddressValidator : AbstractValidator<SaveCustomerAddressDto>
{
    public SaveCustomerAddressValidator()
    {
        RuleFor(x => x.AddressType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.AddressLine1).NotEmpty().MaximumLength(255);
        RuleFor(x => x.City).NotEmpty().MaximumLength(100);
        RuleFor(x => x.State).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Pincode).NotEmpty().MaximumLength(20);
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Status).Must(x => string.IsNullOrWhiteSpace(x) || new[] { "Active", "Inactive" }.Contains(x));
    }
}

public class SaveDealerAddressValidator : AbstractValidator<SaveDealerAddressDto>
{
    public SaveDealerAddressValidator()
    {
        RuleFor(x => x.AddressType).NotEmpty().MaximumLength(50);
        RuleFor(x => x.AddressLine1).NotEmpty().MaximumLength(255);
        RuleFor(x => x.City).NotEmpty().MaximumLength(100);
        RuleFor(x => x.State).NotEmpty().MaximumLength(100);
        RuleFor(x => x.Pincode).NotEmpty().MaximumLength(20);
        RuleFor(x => x.Email).EmailAddress().When(x => !string.IsNullOrWhiteSpace(x.Email));
        RuleFor(x => x.Status).Must(x => string.IsNullOrWhiteSpace(x) || new[] { "Active", "Inactive" }.Contains(x));
    }
}

public class SaveDealerPricingValidator : AbstractValidator<SaveDealerPricingDto>
{
    public SaveDealerPricingValidator()
    {
        RuleFor(x => x.PricingType).Must(x => new[] { "Global", "Category", "Product" }.Contains(x));
        RuleFor(x => x.ProductId).NotNull().When(x => x.PricingType == "Product");
        RuleFor(x => x.CategoryId).NotNull().When(x => x.PricingType == "Category");
        RuleFor(x => x.ProductId).Null().When(x => x.PricingType != "Product");
        RuleFor(x => x.CategoryId).Null().When(x => x.PricingType != "Category");
        RuleFor(x => x.DiscountPercentage).InclusiveBetween(0, 100).When(x => x.DiscountPercentage.HasValue);
        RuleFor(x => x.FixedPrice).GreaterThanOrEqualTo(0).When(x => x.FixedPrice.HasValue);
        RuleFor(x => x).Must(x => x.DiscountPercentage.HasValue || x.FixedPrice.HasValue)
            .WithMessage("Discount percentage or fixed price is required.");
        RuleFor(x => x.EndDate).GreaterThanOrEqualTo(x => x.StartDate)
            .When(x => x.StartDate.HasValue && x.EndDate.HasValue);
    }
}

public class DealerCreditValidator : AbstractValidator<DealerCreditDto>
{
    public DealerCreditValidator()
    {
        RuleFor(x => x.CreditLimit).GreaterThanOrEqualTo(0);
    }
}

public class AddDealerLedgerValidator : AbstractValidator<AddDealerLedgerDto>
{
    public AddDealerLedgerValidator()
    {
        RuleFor(x => x.TransactionDate).NotEmpty();
        RuleFor(x => x.TransactionType)
            .Must(x => new[] { "Invoice", "Payment", "Credit Note", "Debit Note", "Adjustment" }.Contains(x));
        RuleFor(x => x.DebitAmount).GreaterThanOrEqualTo(0);
        RuleFor(x => x.CreditAmount).GreaterThanOrEqualTo(0);
        RuleFor(x => x).Must(x => (x.DebitAmount > 0) ^ (x.CreditAmount > 0))
            .WithMessage("Enter either a debit amount or a credit amount.");
    }
}
