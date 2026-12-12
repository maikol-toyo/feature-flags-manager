using Core.DTOs;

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
