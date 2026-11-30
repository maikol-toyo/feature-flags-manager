using Core.Models;
using System;
using System.Collections.Generic;
using System.Text;
using Core.Interfaces;

namespace Infrastructure.Repositories
{
    public class FeatureFlagRespository : IFeatureFlagRepository
    {
        private readonly List<FeatureFlag> _featureFlags = [];

        public IEnumerable<FeatureFlag> GetAll()
        {
            return _featureFlags;
        }

        public FeatureFlag? Get(string key)
        {
            return _featureFlags.FirstOrDefault(f => f.Key.Equals(key, StringComparison.OrdinalIgnoreCase));
        }

        public void Create(FeatureFlag dto)
        {
            _featureFlags.Add(dto);
        }

        public void Update(FeatureFlag dto)
        {
            var index = _featureFlags.FindIndex(f => f.Key.Equals(dto.Key, StringComparison.OrdinalIgnoreCase));

            if(index != -1)
            {
                _featureFlags[index] = dto;
            }
        }

        public bool Delete(string key)
        {
            var flag = Get(key);

            return flag is not null && _featureFlags.Remove(flag);
        }
    }
}
