using Microsoft.AspNetCore.Mvc;
using CRMCommerce.DAL.Interfaces;

namespace CRMCommerce.API.Controllers;

[ApiController]
[Route("api/test")]
public class TestController : ControllerBase
{
    private readonly IModuleRepository _repo;
    public TestController(IModuleRepository repo)
    {
        _repo = repo;
    }

    [HttpGet("modules/{id}")]
    public async Task<IActionResult> GetModules(int id)
    {
        var result = await _repo.GetByCompanyIdAsync(id);
        return Ok(result);
    }
}
