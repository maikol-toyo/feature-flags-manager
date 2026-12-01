using Core.Models;
using System;
using System.Collections.Generic;
using System.Text;

namespace Core.Interfaces
{
    public interface IFeatureFlagRepository
    {
        IEnumerable<FeatureFlag> GetAll();
        FeatureFlag? Get(string key);
        void Add(FeatureFlag model);
        void Create(FeatureFlag model);
        void Update(FeatureFlag model);
        bool Delete(string model);
    }
}
