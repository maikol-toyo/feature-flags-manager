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
        void Create(FeatureFlag dto);
        void Update(FeatureFlag dto);
        bool Delete(string key);
    }
}
