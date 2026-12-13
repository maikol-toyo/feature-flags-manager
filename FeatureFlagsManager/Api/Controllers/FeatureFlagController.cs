using Core.DTOs;
using Microsoft.AspNetCore.Mvc;
using Core.Interfaces;

namespace Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FeatureFlagController : ControllerBase
    {
        private readonly IFeatureFlagService _service;

        public FeatureFlagController(IFeatureFlagService service)
        {
            _service = service;
        }

        [HttpGet]
        public async Task<ActionResult<IEnumerable<FeatureFlagResponseDTO>>> GetAll()
        {
            return Ok(await _service.GetAll());
        }

        [HttpGet("{key}")]
        public async Task<ActionResult<FeatureFlagResponseDTO>> Get(string key)
        {
            var featureFlag = await _service.Get(key);
            return featureFlag is null
                ? NotFound(new { message = $"Feature Flag '{key}' doesn't exist." })
                : Ok(featureFlag);
        }

        [HttpPost]
        public async Task<ActionResult<FeatureFlagResponseDTO>> Create([FromBody] CreateFeatureFlagDTO dto)
        {
            var created = await _service.Create(dto);

            if (created is null)
            {
                return Conflict(new { message = $"Feature Flag '{dto.Key.Trim().ToUpperInvariant()}' already exists." });
            }

            return CreatedAtAction(
                nameof(Get),
                new { key = created.Key },
                created);
        }

        [HttpPut("{key}")]
        public async Task<ActionResult<FeatureFlagResponseDTO>> Update(string key, [FromBody] UpdateFeatureFlagDTO dto)
        {
            var updated = await _service.Update(key, dto);

            return updated is null
                ? NotFound(new { message = $"Feature Flag '{key}' doesn't exist." })
                : Ok(updated);
        }

        [HttpDelete("{key}")]
        public async Task<IActionResult> Delete(string key)
        {
            var deleted = await _service.Delete(key);
            return deleted
                ? NoContent()
                : NotFound(new { message = $"Feature Flag '{key}' doesn't exist." });
        }

        [HttpGet("{key}/evaluate")]
        public async Task<ActionResult<EvaluateFlagResponseDTO>> Evaluate(string key, [FromQuery] string? userId)
        {
            if (string.IsNullOrWhiteSpace(userId))
            {
                return BadRequest(new { message = "The 'userId' query parameter is required." });
            }

            var result = await _service.Evaluate(key, userId);

            return result is null
                ? NotFound(new { message = $"Feature Flag '{key}' doesn't exist." })
                : Ok(result);
        }
    }
}
