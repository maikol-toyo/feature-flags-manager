using Core.Models;
using Microsoft.EntityFrameworkCore;
using System.Reflection.Emit;

namespace Infrastructure.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<FeatureFlag> FeatureFlags => Set<FeatureFlag>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            modelBuilder.Entity<FeatureFlag>(entity =>
            {
                entity.HasKey(f => f.Id);

                entity.Property(f => f.Key)
                      .IsRequired()
                      .HasMaxLength(50);

                entity.HasIndex(f => f.Key)
                      .IsUnique();
            });
        }
    }
}