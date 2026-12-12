using System.ComponentModel.DataAnnotations;

namespace Core.DTOs
{
    public record CreateFeatureFlagDTO
    {
        [Required(ErrorMessage = "You must introduce a key value")]
        [RegularExpression(@"^\s*[a-zA-Z0-9_-]{3,50}\s*$", ErrorMessage = "Key must be 3 to 50 characters and only contain letters, numbers, hyphens, or underscores")]
        public string Key { get; init; } = string.Empty;

        [StringLength(200, ErrorMessage = "Description cannot exceed 200 characters")]
        public string Description { get; init; } = string.Empty;

        [Range(0, 100, ErrorMessage = "Percentage should be set between 0 and 100")]
        public int DeploymentPercentage { get; init; }

        public List<string> AllowedUsers { get; init; } = [];

        public bool IsEnabled { get; init; } = true;
    }
}
