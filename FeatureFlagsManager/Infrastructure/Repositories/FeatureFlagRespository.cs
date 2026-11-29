using Core.Models;
using System;
using System.Collections.Generic;
using System.Text;
using Core.DTOs;

namespace Infrastructure.Repositories
{
    public class FeatureFlagRespository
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

        public void Create(CreateFeatureFlagDTO dto)
        {
            _featureFlags.Add(dto);
        }

        public FeatureFlag Update(FeatureFlag dto)
        {
            var index = _featureFlags.FindIndex(f => f.Key.Equals(dto.Key, StringComparison.OrdinalIgnoreCase));

            if(index != -1)
            {
                return _featureFlags[index] = dto;
            }
        }

        //TODO delete method
    }
}
