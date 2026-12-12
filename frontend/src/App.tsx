import { useCallback, useEffect, useState } from 'react';
import {
  Flag,
  Plus,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Activity,
  ToggleRight,
  ToggleLeft,
  Gauge,
} from 'lucide-react';
import { ApiError, featureFlagApi } from './services/featureFlagApi';
import type {
  CreateFeatureFlagPayload,
  EvaluateFlagResponse,
  FeatureFlag,
  UpdateFeatureFlagPayload,
} from './types/featureFlag';
import { FlagList } from './components/FlagList';
import { FlagFormModal } from './components/FlagFormModal';
import { EvaluationSimulator } from './components/EvaluationSimulator';
import { DemoPreviewCard } from './components/DemoPreviewCard';

interface ToastState {
  type: 'success' | 'error';
  text: string;
}

export default function App() {
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [loading, setLoading] = useState(true);
  const [apiOnline, setApiOnline] = useState<boolean | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // CRUD state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingFlag, setEditingFlag] = useState<FeatureFlag | null>(null);
  const [submittingForm, setSubmittingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [deletingKey, setDeletingKey] = useState<string | null>(null);

  // Simulator state
  const [selectedKey, setSelectedKey] = useState('');
  const [simUserId, setSimUserId] = useState('carlos_99');
  const [evalResult, setEvalResult] = useState<EvaluateFlagResponse | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);

  // Toast feedback
  const [toast, setToast] = useState<ToastState | null>(null);

  const showToast = useCallback((type: 'success' | 'error', text: string) => {
    setToast({ type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3500);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const fetchFlags = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await featureFlagApi.getAll();
      setFlags(data);
      setApiOnline(true);
      setSelectedKey((current) => {
        if (current && data.some((f) => f.key === current)) {
          return current;
        }
        return data[0]?.key ?? '';
      });
    } catch (err) {
      setApiOnline(false);
      setLoadError(
        err instanceof ApiError
          ? err.message
          : 'No se pudo conectar con la API en http://localhost:5125. Verifica que el backend esté en ejecución.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchFlags();
  }, [fetchFlags]);

  const runEvaluate = useCallback(
    async (keyOverride?: string, userOverride?: string) => {
      const targetKey = keyOverride ?? selectedKey;
      const targetUser = (userOverride ?? simUserId).trim();

      if (!targetKey || !targetUser) {
        setEvalError('Selecciona un flag e introduce un User ID.');
        return;
      }

      setEvaluating(true);
      setEvalError(null);
      try {
        const res = await featureFlagApi.evaluate(targetKey, targetUser);
        setEvalResult(res);
      } catch (err) {
        setEvalResult(null);
        setEvalError(
          err instanceof Error ? err.message : 'Error al evaluar el feature flag.',
        );
      } finally {
        setEvaluating(false);
      }
    },
    [selectedKey, simUserId],
  );

  async function handleToggle(flag: FeatureFlag) {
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

      // Keep simulator in sync automatically if evaluating this flag
      if (evalResult && evalResult.key === updated.key) {
        void runEvaluate(updated.key, evalResult.userId);
      }
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo actualizar el estado.',
      );
    } finally {
      setTogglingKey(null);
    }
  }

  async function handleCreate(payload: CreateFeatureFlagPayload) {
    setSubmittingForm(true);
    setFormError(null);
    try {
      const created = await featureFlagApi.create(payload);
      setFlags((prev) => [...prev, created]);
      setSelectedKey(created.key);
      setModalOpen(false);
      showToast('success', `Feature flag '${created.key}' creado correctamente.`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo crear el feature flag.',
      );
    } finally {
      setSubmittingForm(false);
    }
  }

  async function handleUpdate(key: string, payload: UpdateFeatureFlagPayload) {
    setSubmittingForm(true);
    setFormError(null);
    try {
      const updated = await featureFlagApi.update(key, payload);
      setFlags((prev) => prev.map((f) => (f.key === updated.key ? updated : f)));
      setModalOpen(false);
      setEditingFlag(null);
      showToast('success', `Feature flag '${updated.key}' actualizado.`);

      if (evalResult && evalResult.key === updated.key) {
        void runEvaluate(updated.key, evalResult.userId);
      }
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo actualizar el feature flag.',
      );
    } finally {
      setSubmittingForm(false);
    }
  }

  async function handleDelete(key: string) {
    setDeletingKey(key);
    try {
      await featureFlagApi.remove(key);
      const remaining = flags.filter((f) => f.key !== key);
      setFlags(remaining);
      if (selectedKey === key) {
        setSelectedKey(remaining[0]?.key ?? '');
      }
      if (evalResult?.key === key) {
        setEvalResult(null);
      }
      showToast('success', `Feature flag '${key}' eliminado.`);
    } catch (err) {
      showToast(
        'error',
        err instanceof Error ? err.message : 'No se pudo eliminar el flag.',
      );
    } finally {
      setDeletingKey(null);
    }
  }

  const enabledCount = flags.filter((f) => f.isEnabled).length;
  const disabledCount = flags.length - enabledCount;
  const avgRollout =
    flags.length > 0
      ? Math.round(
          flags.reduce((acc, f) => acc + f.deploymentPercentage, 0) / flags.length,
        )
      : 0;

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Flag className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900">
                Feature Flags Manager
              </h1>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span>Panel de control &amp; motor determinístico</span>
                <span className="text-slate-300">•</span>
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    apiOnline === true
                      ? 'text-emerald-600'
                      : apiOnline === false
                        ? 'text-rose-600'
                        : 'text-slate-400'
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      apiOnline === true
                        ? 'bg-emerald-500'
                        : apiOnline === false
                          ? 'bg-rose-500'
                          : 'bg-slate-300'
                    }`}
                  />
                  {apiOnline === true
                    ? 'API conectada'
                    : apiOnline === false
                      ? 'API desconectada'
                      : 'Conectando...'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchFlags()}
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 shadow-2xs transition hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Recargar</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingFlag(null);
                setFormError(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Nuevo Flag
            </button>
          </div>
        </div>
      </header>

      {/* Toast notification */}
      {toast && (
        <div className="fixed right-4 bottom-4 z-50">
          <div
            className={`flex items-center gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-rose-200 bg-rose-50 text-rose-800'
            }`}
          >
            {toast.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600" />
            )}
            {toast.text}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        {loadError && (
          <div className="flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void fetchFlags()}
              className="self-start rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 sm:self-auto"
            >
              Reintentar
            </button>
          </div>
        )}

        {/* KPI Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-xs font-medium text-slate-500">Total Flags</span>
              <Activity className="h-4 w-4" />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold text-slate-900">
              {flags.length}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-emerald-500">
              <span className="text-xs font-medium text-slate-500">Activos</span>
              <ToggleRight className="h-4 w-4" />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold text-emerald-600">
              {enabledCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-rose-500">
              <span className="text-xs font-medium text-slate-500">Desactivados</span>
              <ToggleLeft className="h-4 w-4" />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold text-rose-600">
              {disabledCount}
            </p>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between text-indigo-500">
              <span className="text-xs font-medium text-slate-500">Rollout promedio</span>
              <Gauge className="h-4 w-4" />
            </div>
            <p className="mt-1.5 font-mono text-2xl font-bold text-indigo-600">
              {avgRollout}%
            </p>
          </div>
        </div>

        {/* 2-column Dashboard: Left = Flag List, Right = Live Simulator + App Preview */}
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <FlagList
              flags={flags}
              loading={loading}
              togglingKey={togglingKey}
              deletingKey={deletingKey}
              selectedSimulatorKey={selectedKey}
              onToggle={(flag) => void handleToggle(flag)}
              onEdit={(flag) => {
                setEditingFlag(flag);
                setFormError(null);
                setModalOpen(true);
              }}
              onDelete={(key) => void handleDelete(key)}
              onSelectForSimulator={(key) => {
                setSelectedKey(key);
                setEvalError(null);
                if (simUserId.trim()) {
                  void runEvaluate(key, simUserId);
                }
              }}
              onOpenCreate={() => {
                setEditingFlag(null);
                setFormError(null);
                setModalOpen(true);
              }}
            />
          </div>

          <div className="space-y-6 lg:col-span-5">
            <EvaluationSimulator
              flags={flags}
              selectedKey={selectedKey}
              userId={simUserId}
              result={evalResult}
              evaluating={evaluating}
              error={evalError}
              onSelectKey={(key) => {
                setSelectedKey(key);
                setEvalResult(null);
                setEvalError(null);
              }}
              onChangeUserId={setSimUserId}
              onEvaluate={(keyOverride, userOverride) =>
                void runEvaluate(keyOverride, userOverride)
              }
            />

            <DemoPreviewCard result={evalResult} />
          </div>
        </div>
      </main>

      {/* Create / Edit Modal */}
      <FlagFormModal
        isOpen={modalOpen}
        editingFlag={editingFlag}
        submitting={submittingForm}
        errorMessage={formError}
        onClose={() => {
          setModalOpen(false);
          setEditingFlag(null);
          setFormError(null);
        }}
        onCreate={handleCreate}
        onUpdate={handleUpdate}
      />
    </div>
  );
}
