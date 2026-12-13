using Core.Interfaces;
using Core.Models;
using Core.Services;
using Infrastructure.Data;
using Infrastructure.Repositories;
using Microsoft.Data.Sqlite;
using Microsoft.EntityFrameworkCore;

namespace Api
{
    public class Program
    {
        public static void Main(string[] args)
        {
            var builder = WebApplication.CreateBuilder(args);

            // Add services to the container.
            builder.Services.AddControllers();
            builder.Services.AddOpenApi();

            var rawConnectionString = builder.Configuration.GetConnectionString("DefaultConnection")
                ?? "Data Source=featureflags.db";
            var connectionBuilder = new SqliteConnectionStringBuilder(rawConnectionString);
            if (!string.IsNullOrWhiteSpace(connectionBuilder.DataSource)
                && connectionBuilder.DataSource != ":memory:"
                && !Path.IsPathRooted(connectionBuilder.DataSource))
            {
                connectionBuilder.DataSource = Path.Combine(
                    builder.Environment.ContentRootPath,
                    connectionBuilder.DataSource);
            }

            builder.Services.AddDbContext<AppDbContext>(options =>
                options.UseSqlite(connectionBuilder.ToString()));

            builder.Services.AddScoped<IFeatureFlagRepository, FeatureFlagRepository>();
            builder.Services.AddScoped<IFeatureFlagService, FeatureFlagService>();

            builder.Services.AddCors(options =>
            {
                options.AddPolicy("AllowFrontend", policy =>
                {
                    policy.AllowAnyOrigin()
                          .AllowAnyHeader()
                          .AllowAnyMethod();
                });
            });

            var app = builder.Build();

            using (var scope = app.Services.CreateScope())
            {
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                db.Database.EnsureCreated();
                SeedDemoFlags(db);
            }

            // Configure the HTTP request pipeline.
            if (app.Environment.IsDevelopment())
            {
                app.MapOpenApi();
                app.UseSwaggerUI(options =>
                {
                    options.SwaggerEndpoint("/openapi/v1.json", "Feature Flags Manager API v1");
                });
            }

            app.UseCors("AllowFrontend");

            if (!app.Environment.IsDevelopment())
            {
                app.UseHttpsRedirection();
            }

            app.UseAuthorization();

            app.MapControllers();

            app.Run();
        }

        private static void SeedDemoFlags(AppDbContext db)
        {
            if (db.FeatureFlags.Any())
            {
                return;
            }

            var now = DateTime.UtcNow;

            db.FeatureFlags.AddRange(
                new FeatureFlag
                {
                    Key = "DARK_MODE",
                    Description = "Habilita el tema oscuro en la aplicación cliente",
                    DeploymentPercentage = 50,
                    AllowedUsers = ["ana_dev", "profe_demo"],
                    IsEnabled = true,
                    CreatedAt = now.AddMinutes(-4)
                },
                new FeatureFlag
                {
                    Key = "NEW_CHECKOUT_UI",
                    Description = "Nuevo diseño de carrito y flujo de pago simplificado",
                    DeploymentPercentage = 25,
                    AllowedUsers = ["qa_tester"],
                    IsEnabled = true,
                    CreatedAt = now.AddMinutes(-3)
                },
                new FeatureFlag
                {
                    Key = "BETA_AI_ASSISTANT",
                    Description = "Asistente inteligente solo para usuarios en whitelist",
                    DeploymentPercentage = 0,
                    AllowedUsers = ["maria_beta", "carlos_vip"],
                    IsEnabled = true,
                    CreatedAt = now.AddMinutes(-2)
                },
                new FeatureFlag
                {
                    Key = "BLACK_FRIDAY_BANNER",
                    Description = "Banner promocional desactivado por kill-switch global",
                    DeploymentPercentage = 100,
                    AllowedUsers = ["admin_01"],
                    IsEnabled = false,
                    CreatedAt = now.AddMinutes(-1)
                }
            );

            db.SaveChanges();
        }
    }
}
