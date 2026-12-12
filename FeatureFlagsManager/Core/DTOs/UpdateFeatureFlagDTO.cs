using System.ComponentModel.DataAnnotations;

namespace Core.DTOs
{
    public record UpdateFeatureFlagDTO
    {
        [StringLength(200, ErrorMessage = "Description cannot exceed 200 characters")]
        public string Description { get; init; } = string.Empty;

        [Range(0, 100, ErrorMessage = "Percentage should be set between 0 and 100")]
        public int DeploymentPercentage { get; init; }

        public List<string> AllowedUsers { get; init; } = [];

        public bool IsEnabled { get; init; }
    }
}
