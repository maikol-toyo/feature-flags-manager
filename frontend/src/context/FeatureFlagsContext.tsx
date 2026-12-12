import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import { ApiError, featureFlagApi } from '../services/featureFlagApi';
import type {
  CreateFeatureFlagPayload,
  FeatureFlag,
  UpdateFeatureFlagPayload,
} from '../types/featureFlag';

export interface ToastState {
  type: 'success' | 'error';
  text: string;
}

interface FeatureFlagsContextValue {
  flags: FeatureFlag[];
  loading: boolean;
  apiOnline: boolean | null;
  loadError: string | null;
  togglingKey: string | null;
  deletingKey: string | null;
  toast: ToastState | null;
  refreshFlags: () => Promise<void>;
  createFlag: (payload: CreateFeatureFlagPayload) => Promise<FeatureFlag>;
  updateFlag: (key: string, payload: UpdateFeatureFlagPayload) => Promise<FeatureFlag>;
  toggleFlag: (flag: FeatureFlag) => Promise<void>;
  deleteFlag: (key: string) => Promise<void>;
  showToast: (type: 'success' | 'error', text: string) => void;
}

const FeatureFlagsContext = createContext<FeatureFlagsContextValue | null>(null);

export function FeatureFlagsProvider({ children }: { children: ReactNode }) {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const refreshFlags = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await featureFlagApi.getAll();
      setFlags(data);
      setApiOnline(true);
    } catch (err) {
      setApiOnline(false);
      setLoadError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo conectar con el servidor backend. Verifica que el servicio esté ejecutándose.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshFlags();
  }, [refreshFlags]);

  const createFlag = useCallback(
    async (payload: CreateFeatureFlagPayload) => {
      const created = await featureFlagApi.create(payload);
      setFlags((prev) => [...prev, created]);
      showToast('success', `Feature flag '${created.key}' creado correctamente.`);
      return created;
    },
    [showToast],
  );

  const updateFlag = useCallback(
    async (key: string, payload: UpdateFeatureFlagPayload) => {
      const updated = await featureFlagApi.update(key, payload);
      setFlags((prev) => prev.map((f) => (f.key === updated.key ? updated : f)));
      showToast('success', `Feature flag '${updated.key}' actualizado.`);
      return updated;
    },
    [showToast],
  );

  const toggleFlag = useCallback(
    async (flag: FeatureFlag) => {
      setTogglingKey(flag.key);
      try {
        const updated = await featureFlagApi.update(flag.key, {
          description: flag.description,
          deploymentPercentage: flag.deploymentPercentage,
          allowedUsers: flag.allowedUsers,
          isEnabled: !flag.isEnabled,
        });
        setFlags((prev) => prev.map((f) => (f.key === updated.key ? updated : f)));
        showToast(
          'success',
          `${updated.key} ahora está ${updated.isEnabled ? 'activo' : 'desactivado'}.`,
        );
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'No se pudo actualizar el estado.',
        );
      } finally {
        setTogglingKey(null);
      }
    },
    [showToast],
  );

  const deleteFlag = useCallback(
    async (key: string) => {
      setDeletingKey(key);
      try {
        await featureFlagApi.remove(key);
        setFlags((prev) => prev.filter((f) => f.key !== key));
        showToast('success', `Feature flag '${key}' eliminado.`);
      } catch (err) {
        showToast(
          'error',
          err instanceof Error ? err.message : 'No se pudo eliminar el flag.',
        );
      } finally {
        setDeletingKey(null);
      }
    },
    [showToast],
  );

  return (
    <FeatureFlagsContext.Provider
      value={{
        flags,
        loading,
        apiOnline,
        loadError,
        togglingKey,
        deletingKey,
        toast,
        refreshFlags,
        createFlag,
        updateFlag,
        toggleFlag,
        deleteFlag,
        showToast,
      }}
    >
      {children}
    </FeatureFlagsContext.Provider>
  );
}

export function useFeatureFlags() {
  const ctx = useContext(FeatureFlagsContext);
  if (!ctx) {
    throw new Error('useFeatureFlags debe usarse dentro de FeatureFlagsProvider');
  }
  return ctx;
}
