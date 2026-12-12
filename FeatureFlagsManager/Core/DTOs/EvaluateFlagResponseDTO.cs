namespace Core.DTOs
{
    public record EvaluateFlagResponseDTO
    {
        public string Key { get; init; } = string.Empty;
        public string UserId { get; init; } = string.Empty;
        public bool IsEnabled { get; init; }
        public string Reason { get; init; } = string.Empty;
        public int? Bucket { get; init; }
        public int DeploymentPercentage { get; init; }
    }
}