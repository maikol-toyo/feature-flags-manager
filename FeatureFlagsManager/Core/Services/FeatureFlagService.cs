using Core.DTOs;
using Core.Models;
using System;
using System.Collections.Generic;
using System.Text;

namespace Core.Services
{
    internal class FeatureFlagService
    {
        //TODO all methods left

        private FeatureFlagResponseDTO MapResponse(FeatureFlag dto)
        {
            return new()
            {
                Key = dto.Key,
                Description = dto.Description,
                DeploymentPercentage = dto.DeploymentPercentage,
                AllowedUsers = dto.AllowedUsers,
                IsEnabled = dto.IsEnabled,
                CreatedAt = dto.CreatedAt
            };
        }
    }
}
