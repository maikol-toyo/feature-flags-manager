import type {
  CreateFeatureFlagPayload,
  EvaluateFlagResponse,
  FeatureFlag,
  UpdateFeatureFlagPayload,
} from '../types/featureFlag';

const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/+$/, '') ?? '';
const ENDPOINT = `${API_BASE}/api/featureflag`;

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const data = (await response.json()) as {
      message?: string;
      title?: string;
      errors?: Record<string, string[]>;
    };

    if (data.message) {
      return data.message;
    }

    if (data.errors) {
      const messages = Object.values(data.errors).flat();
      if (messages.length > 0) {
        return messages.join(' ');
      }
    }

    if (data.title) {
      return data.title;
    }
  } catch {
    // Ignore JSON parsing failure and fall back to status text
  }

  return `Error HTTP ${response.status}: ${response.statusText || 'Solicitud fallida'}`;
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: 'application/json',
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(response.status, message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const featureFlagApi = {
  getAll(): Promise<FeatureFlag[]> {
    return request<FeatureFlag[]>(ENDPOINT);
  },

  getByKey(key: string): Promise<FeatureFlag> {
    return request<FeatureFlag>(`${ENDPOINT}/${encodeURIComponent(key)}`);
  },

  create(payload: CreateFeatureFlagPayload): Promise<FeatureFlag> {
    return request<FeatureFlag>(ENDPOINT, {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  update(key: string, payload: UpdateFeatureFlagPayload): Promise<FeatureFlag> {
    return request<FeatureFlag>(`${ENDPOINT}/${encodeURIComponent(key)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  remove(key: string): Promise<void> {
    return request<void>(`${ENDPOINT}/${encodeURIComponent(key)}`, {
      method: 'DELETE',
    });
  },

  evaluate(key: string, userId: string): Promise<EvaluateFlagResponse> {
    const params = new URLSearchParams({ userId });
    return request<EvaluateFlagResponse>(
      `${ENDPOINT}/${encodeURIComponent(key)}/evaluate?${params.toString()}`,
    );
  },
};
