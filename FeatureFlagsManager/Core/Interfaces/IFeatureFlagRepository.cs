using Core.Models;

namespace Core.Interfaces
{
    public interface IFeatureFlagRepository
    {
        IEnumerable<FeatureFlag> GetAll();
        FeatureFlag? Get(string key);
        void Add(FeatureFlag model);
        void Update(FeatureFlag model);
        bool Delete(string key);
    }
}
