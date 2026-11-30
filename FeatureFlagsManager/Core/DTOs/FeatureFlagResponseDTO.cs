namespace Core.DTOs
{
    public record FeatureFlagResponseDTO
    {
        public string Key { get; init; } = string.Empty;
        public string Description { get; init; } = string.Empty;
        public int DeploymentPercentage { get; init; }
        public List<string> AllowedUsers { get; init; } = [];
        public bool IsEnabled { get; init; }
        public DateTime CreatedAt { get; init; }
    }
}
