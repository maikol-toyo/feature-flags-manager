using System;
using System.Collections.Generic;
using System.Text;
using System.ComponentModel.DataAnnotations;


namespace Core.DTOs
{
    public class UpdateFeatureFlagDTO
    {
        [StringLength(50, MinimumLength = 10)]
        public string Description { get; init; } = string.Empty;

        [Range(0, 100, ErrorMessage = "Percentage should be set between 1 and 100")]
        public int DeploymentPercentage { get; init; }

        public List<string> AllowedUsers { get; init; } = [];

        public bool IsEnabled { get; init; }
    }
}
