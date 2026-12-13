using Core.DTOs;
using Core.Interfaces;
using Core.Models;
using System.Security.Cryptography;
using System.Text;

namespace Core.Services
{
    public class FeatureFlagService : IFeatureFlagService
    {
        private readonly IFeatureFlagRepository _repository;

        public FeatureFlagService(IFeatureFlagRepository repository)
        {
            _repository = repository;
        }

        public async Task<IEnumerable<FeatureFlagResponseDTO>> GetAll()
        {
            var flags = await _repository.GetAll();
            return flags.Select(MapResponse);
        }

        public async Task<FeatureFlagResponseDTO?> Get(string key)
        {
            var flag = await _repository.Get(key);
            return flag is null ? null : MapResponse(flag);
        }

        public async Task<FeatureFlagResponseDTO?> Create(CreateFeatureFlagDTO dto)
        {
            var normalizedKey = dto.Key.Trim().ToUpperInvariant();

            if (await _repository.Get(normalizedKey) is not null)
            {
                return null;
            }

            var newFlag = new FeatureFlag
            {
                Key = normalizedKey,
                Description = dto.Description?.Trim() ?? string.Empty,
                DeploymentPercentage = dto.DeploymentPercentage,
                AllowedUsers = NormalizeUsers(dto.AllowedUsers),
                IsEnabled = dto.IsEnabled
            };

            await _repository.Add(newFlag);
            return MapResponse(newFlag);
        }

        public async Task<FeatureFlagResponseDTO?> Update(string key, UpdateFeatureFlagDTO dto)
        {
            var flag = await _repository.Get(key);
            if (flag is null)
            {
                return null;
            }

            flag.Description = dto.Description?.Trim() ?? string.Empty;
            flag.DeploymentPercentage = dto.DeploymentPercentage;
            flag.AllowedUsers = NormalizeUsers(dto.AllowedUsers);
            flag.IsEnabled = dto.IsEnabled;

            await _repository.Update(flag);
            return MapResponse(flag);
        }

        private static List<string> NormalizeUsers(List<string>? users)
        {
            if (users is null || users.Count == 0)
            {
                return [];
            }

            return users
                .Select(u => u.Trim())
                .Where(u => !string.IsNullOrWhiteSpace(u))
                .Distinct(StringComparer.OrdinalIgnoreCase)
                .ToList();
        }

        public Task<bool> Delete(string key)
        {
            return _repository.Delete(key);
        }

        private static FeatureFlagResponseDTO MapResponse(FeatureFlag flag)
        {
            return new()
            {
                Key = flag.Key,
                Description = flag.Description,
                DeploymentPercentage = flag.DeploymentPercentage,
                AllowedUsers = flag.AllowedUsers,
                IsEnabled = flag.IsEnabled,
                CreatedAt = flag.CreatedAt
            };
        }

        public async Task<EvaluateFlagResponseDTO?> Evaluate(string key, string userId)
        {
            var flag = await _repository.Get(key);
            if (flag is null)
            {
                return null;
            }

            var normalizedUser = userId.Trim();

            if (!flag.IsEnabled)
            {
                return new EvaluateFlagResponseDTO
                {
                    Key = flag.Key,
                    UserId = normalizedUser,
                    IsEnabled = false,
                    Reason = "Disabled",
                    Bucket = null,
                    DeploymentPercentage = flag.DeploymentPercentage
                };
            }

            bool isWhitelisted = flag.AllowedUsers.Any(
                u => u.Trim().Equals(normalizedUser, StringComparison.OrdinalIgnoreCase));

            if (isWhitelisted)
            {
                return new EvaluateFlagResponseDTO
                {
                    Key = flag.Key,
                    UserId = normalizedUser,
                    IsEnabled = true,
                    Reason = "Whitelisted",
                    Bucket = null,
                    DeploymentPercentage = flag.DeploymentPercentage
                };
            }

            int bucket = ComputeBucket(flag.Key, normalizedUser);
            bool enabledByPercentage = bucket < flag.DeploymentPercentage;

            return new EvaluateFlagResponseDTO
            {
                Key = flag.Key,
                UserId = normalizedUser,
                IsEnabled = enabledByPercentage,
                Reason = "PercentageRollout",
                Bucket = bucket,
                DeploymentPercentage = flag.DeploymentPercentage
            };
        }

        private static int ComputeBucket(string flagKey, string userId)
        {
            var input = $"{flagKey.Trim().ToUpperInvariant()}:{userId.ToLowerInvariant()}";
            byte[] hashBytes = SHA256.HashData(Encoding.UTF8.GetBytes(input));
            uint hashNumber = BitConverter.ToUInt32(hashBytes, 0);

            return (int)(hashNumber % 100);
        }
    }
}
