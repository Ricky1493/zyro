using System.Text;
using AutoMapper;
using CRMCommerce.API.Filters;
using CRMCommerce.API.Middleware;
using CRMCommerce.BAL.Interfaces;
using CRMCommerce.BAL.Mappings;
using CRMCommerce.BAL.Services;
using CRMCommerce.BAL.Validators;
using CRMCommerce.COMMON.Constants;
using CRMCommerce.COMMON.Helpers;
using CRMCommerce.DAL.Interfaces;
using CRMCommerce.DAL.Repositories;
using FluentValidation;
using FluentValidation.AspNetCore;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using Microsoft.OpenApi.Models;

var builder = WebApplication.CreateBuilder(args);

// ── Connection String ─────────────────────────────────────────────────
var connectionString = builder.Configuration.GetConnectionString("Default")
    ?? throw new InvalidOperationException("Connection string 'Default' not found.");

Dapper.DefaultTypeMap.MatchNamesWithUnderscores = true;


// ── Repositories (DAL) ────────────────────────────────────────────────
builder.Services.AddScoped<IAuthRepository>(_ => new AuthRepository(connectionString));
builder.Services.AddScoped<ICompanyRepository>(_ => new CompanyRepository(connectionString));
builder.Services.AddScoped<IDashboardRepository>(_ => new DashboardRepository(connectionString));
builder.Services.AddScoped<IModuleRepository>(_ => new ModuleRepository(connectionString));
builder.Services.AddScoped<ISubscriptionRepository>(_ => new SubscriptionRepository(connectionString));
builder.Services.AddScoped<IProductHierarchyRepository>(_ => new ProductHierarchyRepository(connectionString));
builder.Services.AddScoped<ICRMConfigRepository>(_ => new CRMConfigRepository(connectionString));
builder.Services.AddScoped<ICommerceConfigRepository>(_ => new CommerceConfigRepository(connectionString));
builder.Services.AddScoped<IBrandingRepository>(_ => new BrandingRepository(connectionString));
builder.Services.AddScoped<IReportsRepository>(_ => new ReportsRepository(connectionString));
builder.Services.AddScoped<ISuperAdminCompanyUserRepository>(_ => new SuperAdminCompanyUserRepository(connectionString));

// ── Phase 1: Company Admin Repositories ──────────────────────────────
builder.Services.AddScoped<ICompanyAdminAuthRepository>(_ => new CompanyAdminAuthRepository(connectionString));
builder.Services.AddScoped<ICompanyAdminDashboardRepository>(_ => new CompanyAdminDashboardRepository(connectionString));
builder.Services.AddScoped<IEmployeeRepository>(_ => new EmployeeRepository(connectionString));
builder.Services.AddScoped<IRoleRepository>(_ => new RoleRepository(connectionString));
builder.Services.AddScoped<IPermissionRepository>(_ => new PermissionRepository(connectionString));
builder.Services.AddScoped<ICompanySettingsRepository>(_ => new CompanySettingsRepository(connectionString));
builder.Services.AddScoped<IAuditLogRepository>(_ => new AuditLogRepository(connectionString));

// ── Phase 2: CRM Repositories ──────────────────────────────────────────
builder.Services.AddScoped<IPhase2CrmRepositories>(_ => new Phase2CrmRepositories(connectionString));
builder.Services.AddScoped<ICrmDealsRepositories>(_ => new CrmDealsRepositories(connectionString));
builder.Services.AddScoped<ICrmCpqRepositories>(_ => new CrmCpqRepositories(connectionString));

// ── Phase 3: Catalog Repositories ────────────────────────────────────────
builder.Services.AddScoped<IPhase3CatalogRepositories>(_ => new Phase3CatalogRepositories(connectionString));

// ── Phase 4: Commerce Repositories ─────────────────────────────────────────
builder.Services.AddScoped<IPhase4CommerceRepositories>(_ => new Phase4CommerceRepositories(connectionString));

// ── Phase 5: Orders Repositories ──────────────────────────────────
builder.Services.AddScoped<IPhase5OrderRepositories>(_ => new Phase5OrderRepositories(connectionString));

// ── Phase 6: Visit Repositories ───────────────────────────────────────────────
builder.Services.AddScoped<IPhase6VisitRepositories>(_ => new Phase6VisitRepositories(connectionString));
builder.Services.AddScoped<IPhase7WebsiteRepositories>(_ => new Phase7WebsiteRepositories(builder.Configuration));
builder.Services.AddScoped<ICmsRepositories>(_ => new CmsRepositories(builder.Configuration));
builder.Services.AddScoped<IPublicRepository>(_ => new PublicRepository(builder.Configuration));

// ── Phase 8: Inventory Repositories ───────────────────────────────────
builder.Services.AddScoped<IPhase8InventoryRepositories>(_ => new Phase8InventoryRepositories(connectionString));
builder.Services.AddScoped<IShippingRepositories>(_ => new ShippingRepositories(connectionString));
builder.Services.AddScoped<IBillingRepository>(_ => new BillingRepository(connectionString));

// ── Application Services ───────────────────────────────────────────
builder.Services.AddScoped<IAuthService, AuthService>();
builder.Services.AddScoped<IDashboardService, DashboardService>();
builder.Services.AddScoped<ICompanyService, CompanyService>();
builder.Services.AddScoped<IModuleService, ModuleService>();
builder.Services.AddScoped<ISubscriptionService, SubscriptionService>();
builder.Services.AddScoped<IProductHierarchyService, ProductHierarchyService>();
builder.Services.AddScoped<ICRMConfigService, CRMConfigService>();
builder.Services.AddScoped<ICommerceConfigService, CommerceConfigService>();
builder.Services.AddScoped<IBrandingService, BrandingService>();
builder.Services.AddScoped<IReportsService, ReportsService>();
builder.Services.AddScoped<ISuperAdminCompanyUserService, SuperAdminCompanyUserService>();

// ── Feature Services ───────────────────────────────────────────────
builder.Services.AddScoped<IPhase2CrmServices, Phase2CrmServices>();
builder.Services.AddScoped<ICrmDealsServices, CrmDealsServices>();
builder.Services.AddScoped<ICrmCpqServices, CrmCpqServices>();
builder.Services.AddScoped<IPhase3CatalogServices, Phase3CatalogServices>();
builder.Services.AddScoped<IPhase4CommerceServices, Phase4CommerceServices>();
builder.Services.AddScoped<IPhase5OrderServices, Phase5OrderServices>();
builder.Services.AddScoped<IPhase6VisitServices, Phase6VisitServices>();
builder.Services.AddScoped<IPhase7WebsiteServices, Phase7WebsiteServices>();
builder.Services.AddScoped<IPhase8InventoryServices, Phase8InventoryServices>();
builder.Services.AddScoped<IShiprocketService, ShiprocketService>();
builder.Services.AddScoped<IVamashipService, VamashipService>();
builder.Services.AddScoped<IShippingOrchestratorService, ShippingOrchestratorService>();
builder.Services.AddScoped<IBillingService, BillingService>();
builder.Services.AddHttpClient<IEmailService, Way2WebWorldEmailService>();

// ── JwtHelper (singleton) ────────────────────────────────────────────────
var jwtSecret = builder.Configuration["Jwt:SecretKey"] ?? "";
builder.Services.AddSingleton(_ => new JwtHelper(jwtSecret,
    builder.Configuration["Jwt:Issuer"]   ?? "ZyroCRM",
    builder.Configuration["Jwt:Audience"] ?? "ZyroCRMClients"));

// ── Phase 1: Company Admin Services ──────────────────────────────────
builder.Services.AddScoped<ICompanyAdminAuthService, CompanyAdminAuthService>();
builder.Services.AddScoped<ICompanyAdminDashboardService, CompanyAdminDashboardService>();
builder.Services.AddScoped<IEmployeeService, EmployeeService>();
builder.Services.AddScoped<IRoleService, RoleService>();
builder.Services.AddScoped<IPermissionService, PermissionService>();
builder.Services.AddScoped<ICompanySettingsService, CompanySettingsService>();
builder.Services.AddScoped<IAuditLogService, AuditLogService>();

// ── AutoMapper ────────────────────────────────────────────────────────
builder.Services.AddAutoMapper(typeof(MappingProfile));

// ── FluentValidation ──────────────────────────────────────────────────
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddValidatorsFromAssemblyContaining<LoginRequestValidator>();

// ── JWT Authentication ────────────────────────────────────────────────
var jwtKey = builder.Configuration["Jwt:SecretKey"]
    ?? throw new InvalidOperationException("JWT SecretKey not configured");

builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddJwtBearer(options =>
    {
        options.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuerSigningKey = true,
            IssuerSigningKey         = new SymmetricSecurityKey(Encoding.UTF8.GetBytes(jwtKey)),
            ValidateIssuer           = true,
            ValidIssuer              = builder.Configuration["Jwt:Issuer"],
            ValidateAudience         = true,
            ValidAudience            = builder.Configuration["Jwt:Audience"],
            ClockSkew                = TimeSpan.Zero
        };
    });

builder.Services.AddAuthorization();

// ── CORS ──────────────────────────────────────────────────────────────
builder.Services.AddCors(options =>
{
    options.AddPolicy("ZyroFrontend", policy =>
        policy.SetIsOriginAllowed(origin => true) // Or explicitly add "https://demo8.way2webhost.com", "https://demo6.way2webhost.com"
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials());
});

// ── Controllers ───────────────────────────────────────────────────────
builder.Services.AddControllers(options => options.Filters.Add<CompanyAccessFilter>())
    .AddJsonOptions(options =>
    {
        options.JsonSerializerOptions.Converters.Add(new CRMCommerce.COMMON.Helpers.NullableDateTimeConverter());
    });

// ── Swagger ───────────────────────────────────────────────────────────
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title   = "Zyro CRM + Commerce — Super Admin API",
        Version = "v1",
        Description = "Production-ready Multi-Tenant SaaS API"
    });

    c.AddSecurityDefinition("Bearer", new OpenApiSecurityScheme
    {
        In          = ParameterLocation.Header,
        Description = "Enter: Bearer {your_jwt_token}",
        Name        = "Authorization",
        Type        = SecuritySchemeType.ApiKey,
        Scheme      = "Bearer"
    });

    c.AddSecurityRequirement(new OpenApiSecurityRequirement
    {
        {
            new OpenApiSecurityScheme
            {
                Reference = new OpenApiReference { Type = ReferenceType.SecurityScheme, Id = "Bearer" }
            },
            Array.Empty<string>()
        }
    });
});

// ── Build ─────────────────────────────────────────────────────────────
var app = builder.Build();

app.UseMiddleware<ExceptionMiddleware>();

app.UseSwagger();
app.UseSwaggerUI(c => c.SwaggerEndpoint("/swagger/v1/swagger.json", "Zyro API v1"));

app.UseStaticFiles();
app.UseCors("ZyroFrontend");
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();

app.Run();
