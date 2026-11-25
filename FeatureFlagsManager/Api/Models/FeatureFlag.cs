namespace Api.Models
{
    public class FeatureFlag
    {
        public Guid Id { get; set; } = Guid.NewGuid();
        public string Key { get; set; } = String.Empty;
        public string Description { get; set; } = String.Empty;
        public bool IsEnabled { get; set; } = true;
        public int DeploymentPercentage { get; set; }
        public List<string> AllowedUsers { get; set; } = [];
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    }
}