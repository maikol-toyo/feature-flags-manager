using Core.Models;

namespace Core.Interfaces
{
    public interface IFeatureFlagRepository
    {
        Task<IEnumerable<FeatureFlag>> GetAll();
        Task<FeatureFlag?> Get(string key);
        Task Add(FeatureFlag model);
        Task Update(FeatureFlag model);
        Task<bool> Delete(string key);
    }
}
