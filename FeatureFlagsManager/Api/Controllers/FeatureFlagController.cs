using Core.DTOs;
using Core.Models;
using Microsoft.AspNetCore.Mvc;

namespace Api.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class FeatureFlagController : ControllerBase
    {
        private static readonly List<FeatureFlag> _featureFlags= [];

        [HttpGet]
        public ActionResult<IEnumerable<FeatureFlagResponseDTO>> GetAll()
        {
            var response = _featureFlags.Select(f => new FeatureFlagResponseDTO
            {
                Key = f.Key,
                Description = f.Description,
                DeploymentPercentage = f.DeploymentPercentage,
                AllowedUsers = f.AllowedUsers,
                IsEnabled = f.IsEnabled,
                CreatedAt = f.CreatedAt,
            });

            return Ok(response);
        }

        [HttpGet("{key}")]
        public ActionResult<FeatureFlagResponseDTO> Get (string key)
        {
            var featureFlag = _featureFlags.FirstOrDefault(f => f.Key.Equals(key, StringComparison.OrdinalIgnoreCase));

            if(featureFlag is null)
            {
                return NotFound(new { mensaje = $"No existe la clave '{key}'." });
            }

            return Ok(new FeatureFlagResponseDTO
            {
                Key = featureFlag.Key,
                Description = featureFlag.Description,
                DeploymentPercentage = featureFlag.DeploymentPercentage,
                AllowedUsers = featureFlag.AllowedUsers,
                IsEnabled = featureFlag.IsEnabled,
                CreatedAt = featureFlag.CreatedAt
            });
        }

        [HttpPost]
        public ActionResult<FeatureFlagResponseDTO> Create([FromBody] CreateFeatureFlagDTO dto)
        {
            bool exists = _featureFlags.Any(
                f => f.Key.Equals(dto.Key, StringComparison.OrdinalIgnoreCase));

            if (exists)
            {
                return Conflict(new { mensaje = $"La clave '{dto.Key}' ya existe." });
            }

            var newFlag = new FeatureFlag
            {
                Key = dto.Key.Trim().ToUpperInvariant(),
                Description = dto.Description,
                DeploymentPercentage = dto.DeploymentPercentage,
                AllowedUsers = dto.AllowedUsers,
                IsEnabled = dto.IsEnabled
            };

            _featureFlags.Add(newFlag);

            var response = new FeatureFlagResponseDTO
            {
                Key = newFlag.Key,
                Description = newFlag.Description,
                DeploymentPercentage = newFlag.DeploymentPercentage,
                AllowedUsers = newFlag.AllowedUsers,
                IsEnabled = newFlag.IsEnabled,
                CreatedAt = newFlag.CreatedAt
            };

            return CreatedAtAction(
                nameof(Get),
                new { key = newFlag.Key },
                response);
        }
    }
}
