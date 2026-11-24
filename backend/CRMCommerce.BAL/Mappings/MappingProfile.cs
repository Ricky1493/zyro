using AutoMapper;
using CRMCommerce.MODEL.Entities;
using CRMCommerce.MODEL.DTOs.Company;
using CRMCommerce.MODEL.DTOs.Subscription;
using CRMCommerce.MODEL.DTOs.Module;
using CRMCommerce.MODEL.DTOs.ProductHierarchy;
using CRMCommerce.MODEL.DTOs.CRMConfig;
using CRMCommerce.MODEL.DTOs.CommerceConfig;
using CRMCommerce.MODEL.DTOs.Branding;

namespace CRMCommerce.BAL.Mappings;

public class MappingProfile : Profile
{
    public MappingProfile()
    {
        CreateMap<Company, CompanyDto>().ReverseMap();
        CreateMap<Company, CreateCompanyDto>().ReverseMap();
        CreateMap<SubscriptionPlan, PlanDto>().ReverseMap();
        CreateMap<SubscriptionPlan, SavePlanDto>().ReverseMap();
        CreateMap<CompanySubscription, CompanySubscriptionDto>().ReverseMap();
        CreateMap<CompanyModule, CompanyModuleDto>().ReverseMap();
        CreateMap<ProductHierarchyConfig, ProductHierarchyDto>().ReverseMap();
        CreateMap<CRMConfig, CRMConfigDto>().ReverseMap();
        CreateMap<CommerceConfig, CommerceConfigDto>().ReverseMap();
        CreateMap<CompanyBranding, CompanyBrandingDto>().ReverseMap();
    }
}
