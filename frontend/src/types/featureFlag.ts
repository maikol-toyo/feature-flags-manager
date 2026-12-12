export interface FeatureFlag {
  key: string;
  description: string;
  deploymentPercentage: number;
  allowedUsers: string[];
  isEnabled: boolean;
  createdAt: string;
}

export interface CreateFeatureFlagPayload {
  key: string;
  description: string;
  deploymentPercentage: number;
  allowedUsers: string[];
  isEnabled: boolean;
}

export interface UpdateFeatureFlagPayload {
  description: string;
  deploymentPercentage: number;
  allowedUsers: string[];
  isEnabled: boolean;
}

export type EvaluationReason = 'Disabled' | 'Whitelisted' | 'PercentageRollout' | string;

export interface EvaluateFlagResponse {
  key: string;
  userId: string;
  isEnabled: boolean;
  reason: EvaluationReason;
  bucket: number | null;
  deploymentPercentage: number;
}
