using Core.DTOs;
using Microsoft.AspNetCore.Mvc;
using Core.Services;
using Core.Interfaces;

namespace Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FeatureFlagController : ControllerBase
    {
        private readonly IFeatureFlagService _service;

        public FeatureFlagController(FeatureFlagService service)
        {
            _service = service;
        }

        [HttpGet]
        public ActionResult<IEnumerable<FeatureFlagResponseDTO>> GetAll()
        {
            return Ok(_service.GetAll());
        }

        [HttpGet("{key}")]
        public ActionResult<FeatureFlagResponseDTO> Get (string key)
        {
            var featureFlag = _service.Get(key);
            return featureFlag is null 
                ? NotFound(new {message = $"Feature Flag not found in database"})
                : Ok(featureFlag);
        }

        [HttpPost]
        public ActionResult<FeatureFlagResponseDTO> Create([FromBody] CreateFeatureFlagDTO dto)
        {
            var created = _service.Create(dto);

            if(created is null)
            {
                return Conflict(new {message = $"Feature Flag '{dto.Key}' already exists" });
            }

            return CreatedAtAction(
                nameof(Get),
                new { key = created.Key },
                created);
        }

        [HttpPut]
        public ActionResult<FeatureFlagResponseDTO> Update([FromBody] string key, UpdateFeatureFlagDTO dto)
        {
            var updated = _service.Update(key, dto);

            return updated is null 
                ? NotFound(new { message = $"Field '{key}' doesnt exists" })
                : Ok(updated);
        }

        [HttpDelete]
        public IActionResult Delete(string key)
        {
            var deleted = _service.Delete(key);
            return deleted is true
                ? NoContent()
                : NotFound(new { message = $"Field '{key}' doesnt exists" });
        }
    }
}
