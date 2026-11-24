using System.Security.Claims;
using CRMCommerce.COMMON.Constants;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;

namespace CRMCommerce.API.Filters;

public class CompanyAccessFilter : IAsyncActionFilter
{
    public async Task OnActionExecutionAsync(ActionExecutingContext context, ActionExecutionDelegate next)
    {
        if (!context.ActionArguments.TryGetValue("companyId", out var routeValue) ||
            !int.TryParse(routeValue?.ToString(), out var companyId))
        {
            await next();
            return;
        }

        var user = context.HttpContext.User;
        if (user.Identity?.IsAuthenticated != true)
        {
            await next();
            return;
        }

        if (user.IsInRole(AppConstants.SuperAdminRole))
        {
            await next();
            return;
        }

        var claimValue = user.FindFirstValue("company_id");
        if (!int.TryParse(claimValue, out var tokenCompanyId) || tokenCompanyId != companyId)
        {
            context.Result = new ForbidResult();
            return;
        }

        await next();
    }
}
