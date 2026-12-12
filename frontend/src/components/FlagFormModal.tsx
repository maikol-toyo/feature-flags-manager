import { useEffect, useState, type FormEvent } from 'react';
import { X, Save, PlusCircle } from 'lucide-react';
import type {
  CreateFeatureFlagPayload,
  FeatureFlag,
  UpdateFeatureFlagPayload,
} from '../types/featureFlag';

interface FlagFormModalProps {
  isOpen: boolean;
  editingFlag: FeatureFlag | null;
  submitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onCreate: (payload: CreateFeatureFlagPayload) => Promise<void>;
  onUpdate: (key: string, payload: UpdateFeatureFlagPayload) => Promise<void>;
}

const KEY_REGEX = /^[a-zA-Z0-9_-]{3,50}$/;

function parseUsersInput(raw: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of raw.split(',')) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const lower = trimmed.toLowerCase();
    if (!seen.has(lower)) {
      seen.add(lower);
      result.push(trimmed);
    }
  }

  return result;
}

export function FlagFormModal({
  isOpen,
  editingFlag,
  submitting,
  errorMessage,
  onClose,
  onCreate,
  onUpdate,
}: FlagFormModalProps) {
  const isEditing = editingFlag !== null;

  const [key, setKey] = useState('');
  const [description, setDescription] = useState('');
  const [deploymentPercentage, setDeploymentPercentage] = useState(0);
  const [allowedUsersText, setAllowedUsersText] = useState('');
  const [isEnabled, setIsEnabled] = useState(true);
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (editingFlag) {
      setKey(editingFlag.key);
      setDescription(editingFlag.description);
      setDeploymentPercentage(editingFlag.deploymentPercentage);
      setAllowedUsersText(editingFlag.allowedUsers.join(', '));
      setIsEnabled(editingFlag.isEnabled);
    } else {
      setKey('');
      setDescription('');
      setDeploymentPercentage(50);
      setAllowedUsersText('');
      setIsEnabled(true);
    }
    setLocalError(null);
  }, [isOpen, editingFlag]);

  if (!isOpen) return null;

  const parsedUsersPreview = parseUsersInput(allowedUsersText);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setLocalError(null);

    const trimmedKey = key.trim().toUpperCase();
    if (!isEditing && !KEY_REGEX.test(trimmedKey)) {
      setLocalError(
        'La clave debe tener entre 3 y 50 caracteres y solo usar letras, números, guiones (-) o guiones bajos (_).',
      );
      return;
    }

    if (description.trim().length > 200) {
      setLocalError('La descripción no puede superar los 200 caracteres.');
      return;
    }

    const allowedUsers = parseUsersInput(allowedUsersText);

    if (isEditing && editingFlag) {
      await onUpdate(editingFlag.key, {
        description: description.trim(),
        deploymentPercentage,
        allowedUsers,
        isEnabled,
      });
    } else {
      await onCreate({
        key: trimmedKey,
        description: description.trim(),
        deploymentPercentage,
        allowedUsers,
        isEnabled,
      });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="flag-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="flag-modal-title" className="text-base font-semibold text-slate-900">
              {isEditing ? `Editar ${editingFlag.key}` : 'Crear Nuevo Feature Flag'}
            </h2>
            <p className="text-xs text-slate-500">
              {isEditing
                ? 'Actualiza el porcentaje de despliegue, whitelist o estado.'
                : 'Define la clave única y las reglas de activación iniciales.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {(localError || errorMessage) && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {localError || errorMessage}
            </div>
          )}

          {/* Key */}
          <div>
            <label
              htmlFor="flag-key"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
            >
              Clave (Key)
            </label>
            <input
              id="flag-key"
              type="text"
              value={key}
              disabled={isEditing}
              onChange={(e) => setKey(e.target.value.toUpperCase().replace(/\s+/g, '_'))}
              placeholder="Ej: MODO_OSCURO"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
              required
            />
            <p className="mt-1 text-[11px] text-slate-500">
              {isEditing
                ? 'La clave no se puede modificar después de crear el flag.'
                : 'Se normaliza automáticamente en mayúsculas. Solo letras, números, "_" y "-".'}
            </p>
          </div>

          {/* Description */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="flag-description"
                className="text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Descripción
              </label>
              <span className="text-[11px] text-slate-400">{description.length}/200</span>
            </div>
            <textarea
              id="flag-description"
              rows={2}
              maxLength={200}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe brevemente qué funcionalidad controla este flag..."
              className="w-full resize-none rounded-xl border border-slate-300 px-3.5 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
          </div>

          {/* Deployment Percentage Slider */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
            <div className="mb-2 flex items-center justify-between">
              <label
                htmlFor="flag-percentage"
                className="text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Porcentaje de despliegue
              </label>
              <span className="rounded-md bg-indigo-600 px-2.5 py-0.5 font-mono text-sm font-bold text-white">
                {deploymentPercentage}%
              </span>
            </div>
            <input
              id="flag-percentage"
              type="range"
              min={0}
              max={100}
              step={1}
              value={deploymentPercentage}
              onChange={(e) => setDeploymentPercentage(Number(e.target.value))}
              className="h-2 w-full cursor-pointer accent-indigo-600"
            />
            <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-400">
              <span>0% (solo whitelist)</span>
              <span>25%</span>
              <span>50%</span>
              <span>75%</span>
              <span>100%</span>
            </div>
          </div>

          {/* Allowed Users (Whitelist) */}
          <div>
            <label
              htmlFor="flag-users"
              className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
            >
              Usuarios en Whitelist (separados por coma)
            </label>
            <input
              id="flag-users"
              type="text"
              value={allowedUsersText}
              onChange={(e) => setAllowedUsersText(e.target.value)}
              placeholder="ana_dev, carlos_42, profe_demo"
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            {parsedUsersPreview.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {parsedUsersPreview.map((u) => (
                  <span
                    key={u}
                    className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono text-[11px] font-medium text-indigo-700"
                  >
                    {u}
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* IsEnabled Toggle */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
            <div>
              <p className="text-sm font-medium text-slate-900">Estado inicial (Master Switch)</p>
              <p className="text-xs text-slate-500">
                Si está desactivado, ningún usuario recibirá la funcionalidad.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isEnabled}
              onClick={() => setIsEnabled((prev) => !prev)}
              className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors ${
                isEnabled ? 'bg-emerald-500' : 'bg-slate-300'
              }`}
            >
              <span
                className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ${
                  isEnabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-wait disabled:opacity-60"
            >
              {isEditing ? <Save className="h-4 w-4" /> : <PlusCircle className="h-4 w-4" />}
              {submitting
                ? 'Guardando...'
                : isEditing
                  ? 'Guardar cambios'
                  : 'Crear Feature Flag'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
