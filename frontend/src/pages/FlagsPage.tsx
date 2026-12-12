import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, Gauge, Plus, ToggleLeft, ToggleRight } from 'lucide-react';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { FlagList } from '../components/FlagList';
import { FlagFormModal } from '../components/FlagFormModal';
import type {
  CreateFeatureFlagPayload,
  FeatureFlag,
  UpdateFeatureFlagPayload,
} from '../types/featureFlag';

export function FlagsPage() {
  const navigate = useNavigate();
  const {
    flags,
    loading,
    togglingKey,
    deletingKey,
    createFlag,
    updateFlag,
    toggleFlag,
    deleteFlag,
  } = useFeatureFlags();

  const [modalOpen, setModalOpen] = useState(false);
  const [editingFlag, setEditingFlag] = useState<FeatureFlag | null>(null);
  const [submittingForm, setSubmittingForm] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const enabledCount = flags.filter((f) => f.isEnabled).length;
  const disabledCount = flags.length - enabledCount;
  const avgRollout =
    flags.length > 0
      ? Math.round(
          flags.reduce((acc, f) => acc + f.deploymentPercentage, 0) / flags.length,
        )
      : 0;

  async function handleCreate(payload: CreateFeatureFlagPayload) {
    setSubmittingForm(true);
    setFormError(null);
    try {
      await createFlag(payload);
      setModalOpen(false);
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
      await updateFlag(key, payload);
      setModalOpen(false);
      setEditingFlag(null);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'No se pudo actualizar el feature flag.',
      );
    } finally {
      setSubmittingForm(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Page title & primary CTA */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Gestión de Feature Flags
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Administra funcionalidades, porcentajes de despliegue gradual y usuarios permitidos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            setEditingFlag(null);
            setFormError(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Nuevo Flag
        </button>
      </div>

      {/* Compact KPI summary */}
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

      {/* Full-width Flag List */}
      <FlagList
        flags={flags}
        loading={loading}
        togglingKey={togglingKey}
        deletingKey={deletingKey}
        onToggle={(flag) => void toggleFlag(flag)}
        onEdit={(flag) => {
          setEditingFlag(flag);
          setFormError(null);
          setModalOpen(true);
        }}
        onDelete={(key) => void deleteFlag(key)}
        onSimulate={(key) => navigate(`/simulator?flag=${encodeURIComponent(key)}`)}
        onOpenCreate={() => {
          setEditingFlag(null);
          setFormError(null);
          setModalOpen(true);
        }}
      />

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
