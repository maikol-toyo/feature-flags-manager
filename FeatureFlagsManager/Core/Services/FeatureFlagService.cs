using Core.DTOs;
using Core.Interfaces;
using Core.Models;
using System;
using System.Collections.Generic;
using System.Text;

namespace Core.Services
{
    public class FeatureFlagService : IFeatureFlagService
    {
        private readonly IFeatureFlagRepository _repository;

        public FeatureFlagService(IFeatureFlagRepository repository)
        {
            _repository = repository;
        }

        public IEnumerable<FeatureFlagResponseDTO> GetAll()
        {
            return _repository.GetAll().Select(MapResponse);
        }

        public FeatureFlagResponseDTO? Get(string key)
        {
            var flag = _repository.Get(key);
            return flag is null ? null : MapResponse(flag);
        }

        public FeatureFlagResponseDTO? Create(CreateFeatureFlagDTO dto)
        {
            var normalizedKey = dto.Key.Trim().ToUpperInvariant();

            if(_repository.Get(normalizedKey) is not null)
            {
                return null;
            }

            var newFlag = new FeatureFlag
            {
                Key = normalizedKey,
                Description = dto.Description,
                DeploymentPercentage = dto.DeploymentPercentage,
                AllowedUsers = dto.AllowedUsers,
                IsEnabled = dto.IsEnabled
            };

            _repository.Add(newFlag);
            return MapResponse(newFlag);
        }

        public FeatureFlagResponseDTO? Update(string key, UpdateFeatureFlagDTO dto)
        {
            var flag = _repository.Get(key);
            if(flag is null)
            {
                return null;
            }

            flag.Description = dto.Description;
            flag.DeploymentPercentage = dto.DeploymentPercentage;
            flag.AllowedUsers = dto.AllowedUsers;
            flag.IsEnabled = dto.IsEnabled;

            _repository.Update(flag);
            return MapResponse(flag);
        }

        public bool Delete(string key)
        {
            return _repository.Delete(key);
        }

        private static FeatureFlagResponseDTO MapResponse(FeatureFlag flag)
        {
            return new()
            {
                Key = flag.Key,
                Description = flag.Description,
                DeploymentPercentage = flag.DeploymentPercentage,
                AllowedUsers = flag.AllowedUsers,
                IsEnabled = flag.IsEnabled,
                CreatedAt = flag.CreatedAt
            };
        }
    }
}
