using Core.Models;
using Microsoft.EntityFrameworkCore;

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

                entity.Property(f => f.Description)
                      .HasMaxLength(200);

                entity.HasIndex(f => f.Key)
                      .IsUnique();
            });
        }
    }
}