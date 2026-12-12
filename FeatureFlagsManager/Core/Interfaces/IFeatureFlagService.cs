using Core.DTOs;
using System;
using System.Collections.Generic;
using System.Text;

namespace Core.Interfaces
{
    public interface IFeatureFlagService
    {
        IEnumerable<FeatureFlagResponseDTO> GetAll();
        FeatureFlagResponseDTO? Get(string key);
        FeatureFlagResponseDTO? Create(CreateFeatureFlagDTO dto);
        FeatureFlagResponseDTO? Update(string key, UpdateFeatureFlagDTO dto);
        bool Delete(string key);
        EvaluateFlagResponseDTO? Evaluate(string key, string userId);
    }
}
