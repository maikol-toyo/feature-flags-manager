using System.ComponentModel.DataAnnotations;

namespace Core.DTOs
{
    public record CreateFeatureFlagDTO
    {
        [Required(ErrorMessage = "You must introduce a key value")]
        [StringLength(30, MinimumLength = 3)]
        public string Key { get; init; } = string.Empty;

        [StringLength(50, MinimumLength = 10)]
        public string Description { get; init; } = string.Empty;


        [Range(0, 100, ErrorMessage = "Percentage should be set between 1 and 100")]
        public int DeploymentPercentage { get; init; }

        public List<string> AllowedUsers { get; init; } = [];

        public bool IsEnabled { get; init; } = true;
    }
}
