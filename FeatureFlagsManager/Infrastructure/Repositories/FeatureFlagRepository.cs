using Core.Interfaces;
using Core.Models;
using Infrastructure.Data;

namespace Infrastructure.Repositories
{
    public class FeatureFlagRepository : IFeatureFlagRepository
    {
        private readonly AppDbContext _context;

        public FeatureFlagRepository(AppDbContext context)
        {
            _context = context;
        }

        public IEnumerable<FeatureFlag> GetAll()
        {
            return _context.FeatureFlags
                .OrderBy(f => f.CreatedAt)
                .ToList();
        }

        public FeatureFlag? Get(string key)
        {
            var normalizedKey = key.Trim().ToUpperInvariant();
            return _context.FeatureFlags
                .FirstOrDefault(f => f.Key.ToUpper() == normalizedKey);
        }

        public void Add(FeatureFlag model)
        {
            _context.FeatureFlags.Add(model);
            _context.SaveChanges();
        }

        public void Update(FeatureFlag model)
        {
            _context.FeatureFlags.Update(model);
            _context.SaveChanges();
        }

        public bool Delete(string key)
        {
            var flag = Get(key);
            if (flag is null)
            {
                return false;
            }

            _context.FeatureFlags.Remove(flag);
            _context.SaveChanges();
            return true;
        }
    }
}