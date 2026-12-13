using Core.DTOs;

namespace Core.Interfaces
{
    public interface IFeatureFlagService
    {
        Task<IEnumerable<FeatureFlagResponseDTO>> GetAll();
        Task<FeatureFlagResponseDTO?> Get(string key);
        Task<FeatureFlagResponseDTO?> Create(CreateFeatureFlagDTO dto);
        Task<FeatureFlagResponseDTO?> Update(string key, UpdateFeatureFlagDTO dto);
        Task<bool> Delete(string key);
        Task<EvaluateFlagResponseDTO?> Evaluate(string key, string userId);
    }
}
