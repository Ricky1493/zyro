using FluentValidation;
using CRMCommerce.MODEL.DTOs;
using System.Linq;

namespace CRMCommerce.BAL.Validators
{
    public class SaveOrderItemValidator : AbstractValidator<SaveOrderItemDto>
    {
        public SaveOrderItemValidator()
        {
            RuleFor(x => x.ProductId).GreaterThan(0).WithMessage("Product ID must be greater than 0.");
            RuleFor(x => x.Quantity).GreaterThan(0).WithMessage("Quantity must be greater than 0.");
            RuleFor(x => x.Rate).GreaterThanOrEqualTo(0).WithMessage("Rate must be greater than or equal to 0.");
            RuleFor(x => x.Discount).GreaterThanOrEqualTo(0).WithMessage("Discount must be greater than or equal to 0.");
            RuleFor(x => x.Tax).GreaterThanOrEqualTo(0).WithMessage("Tax must be greater than or equal to 0.");
            RuleFor(x => x.Amount).GreaterThanOrEqualTo(0).WithMessage("Amount must be greater than or equal to 0.");
            RuleFor(x => x.NetAmount).GreaterThanOrEqualTo(0).WithMessage("Net amount must be greater than or equal to 0.");
        }
    }

    public class SaveOrderAddressValidator : AbstractValidator<SaveOrderAddressDto>
    {
        public SaveOrderAddressValidator()
        {
            RuleFor(x => x.AddressType).Must(x => new[] { "Billing", "Shipping" }.Contains(x))
                .WithMessage("Address type must be Billing or Shipping.");
            RuleFor(x => x.ContactPerson).NotEmpty().WithMessage("Contact person is required.").MaximumLength(255);
            RuleFor(x => x.Mobile).NotEmpty().WithMessage("Mobile number is required.").Matches(@"^\d{10,20}$").WithMessage("Invalid mobile number format.");
            RuleFor(x => x.AddressLine1).NotEmpty().WithMessage("Address Line 1 is required.").MaximumLength(255);
            RuleFor(x => x.City).NotEmpty().WithMessage("City is required.").MaximumLength(100);
            RuleFor(x => x.State).NotEmpty().WithMessage("State is required.").MaximumLength(100);
            RuleFor(x => x.Pincode).NotEmpty().WithMessage("Pincode is required.").MaximumLength(20);
        }
    }

    public class SaveOrderValidator : AbstractValidator<SaveOrderDto>
    {
        public SaveOrderValidator()
        {
            RuleFor(x => x.OrderSource).NotEmpty().WithMessage("Order source is required.");
            RuleFor(x => x.OrderType).Must(x => new[] { "Customer Order", "Dealer Order", "Order On Behalf", "Internal Order" }.Contains(x))
                .WithMessage("Order type must be Customer Order, Dealer Order, Order On Behalf, or Internal Order.");
            
            RuleFor(x => x.CustomerId).NotNull().When(x => x.OrderType == "Customer Order" || x.OrderType == "Order On Behalf")
                .WithMessage("Customer is required for customer orders.");
            
            RuleFor(x => x.DealerId).NotNull().When(x => x.OrderType == "Dealer Order")
                .WithMessage("Dealer is required for dealer orders.");

            RuleFor(x => x.PaymentMode).NotEmpty().WithMessage("Payment mode is required.");
            RuleFor(x => x.OrderStatus).Must(x => new[] { "Draft", "New", "Pending Approval", "Approved", "Processing", "Partially Dispatched", "Dispatched", "Delivered", "Cancelled", "Rejected" }.Contains(x))
                .WithMessage("Invalid order status.");

            RuleFor(x => x.TotalQty).GreaterThan(0).WithMessage("Total quantity must be greater than 0.");
            RuleFor(x => x.TotalAmount).GreaterThanOrEqualTo(0).WithMessage("Total amount must be greater than or equal to 0.");
            RuleFor(x => x.NetAmount).GreaterThanOrEqualTo(0).WithMessage("Net amount must be greater than or equal to 0.");

            RuleFor(x => x.Items).NotEmpty().WithMessage("Order must contain at least one item.");
            RuleForEach(x => x.Items).SetValidator(new SaveOrderItemValidator());

            RuleFor(x => x.Addresses).NotEmpty().WithMessage("Billing and shipping addresses are required.");
            RuleForEach(x => x.Addresses).SetValidator(new SaveOrderAddressValidator());
        }
    }

    public class SaveDispatchItemValidator : AbstractValidator<SaveDispatchItemDto>
    {
        public SaveDispatchItemValidator()
        {
            RuleFor(x => x.ProductId).GreaterThan(0).WithMessage("Product ID is required.");
            RuleFor(x => x.QuantityDispatched).GreaterThan(0).WithMessage("Quantity dispatched must be greater than 0.");
        }
    }

    public class SaveDispatchValidator : AbstractValidator<SaveDispatchDto>
    {
        public SaveDispatchValidator()
        {
            RuleFor(x => x.OrderId).GreaterThan(0).WithMessage("Order ID is required.");
            RuleFor(x => x.CourierName).NotEmpty().WithMessage("Courier name is required.").MaximumLength(150);
            RuleFor(x => x.TrackingNumber).NotEmpty().WithMessage("Tracking number is required.").MaximumLength(150);
            RuleFor(x => x.Status).Must(x => new[] { "Dispatched", "Delivered", "Cancelled" }.Contains(x))
                .WithMessage("Status must be Dispatched, Delivered, or Cancelled.");

            RuleFor(x => x.Items).NotEmpty().WithMessage("Dispatch must contain at least one item.");
            RuleForEach(x => x.Items).SetValidator(new SaveDispatchItemValidator());
        }
    }
}
