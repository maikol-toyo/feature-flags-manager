using Core.Interfaces;
using Core.Models;
using Infrastructure.Data;
using Microsoft.EntityFrameworkCore;

namespace Infrastructure.Repositories
{
    public class FeatureFlagRepository : IFeatureFlagRepository
    {
        private readonly AppDbContext _context;

        public FeatureFlagRepository(AppDbContext context)
        {
            _context = context;
        }

        public async Task<IEnumerable<FeatureFlag>> GetAll()
        {
            return await _context.FeatureFlags
                .OrderBy(f => f.CreatedAt)
                .ToListAsync();
        }

        public async Task<FeatureFlag?> Get(string key)
        {
            var normalizedKey = key.Trim().ToUpperInvariant();
            return await _context.FeatureFlags
                .FirstOrDefaultAsync(f => f.Key.ToUpper() == normalizedKey);
        }

        public async Task Add(FeatureFlag model)
        {
            await _context.FeatureFlags.AddAsync(model);
            await _context.SaveChangesAsync();
        }

        public async Task Update(FeatureFlag model)
        {
            _context.FeatureFlags.Update(model);
            await _context.SaveChangesAsync();
        }

        public async Task<bool> Delete(string key)
        {
            var flag = await Get(key);
            if (flag is null)
            {
                return false;
            }

            _context.FeatureFlags.Remove(flag);
            await _context.SaveChangesAsync();
            return true;
        }
    }
}