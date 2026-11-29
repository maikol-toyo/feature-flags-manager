namespace Core.Models
{
    public class FeatureFlag
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Key { get; set; } = string.Empty;
        public string Description { get; set; } = string.Empty;
        public int DeploymentPercentage { get; set; }
        public List<string> AllowedUsers { get; set; } = [];
        public bool IsEnabled { get; set; } = true;
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}