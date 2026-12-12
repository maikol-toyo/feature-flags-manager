import { useState } from 'react';
import {
  FlaskConical,
  Pencil,
  Search,
  Trash2,
  Users,
  Check,
  X,
  Plus,
} from 'lucide-react';
import type { FeatureFlag } from '../types/featureFlag';

interface FlagListProps {
  flags: FeatureFlag[];
  loading: boolean;
  togglingKey: string | null;
  deletingKey: string | null;
  selectedSimulatorKey: string;
  onToggle: (flag: FeatureFlag) => void;
  onEdit: (flag: FeatureFlag) => void;
  onDelete: (key: string) => void;
  onSelectForSimulator: (key: string) => void;
  onOpenCreate: () => void;
}

export function FlagList({
  flags,
  loading,
  togglingKey,
  deletingKey,
  selectedSimulatorKey,
  onToggle,
  onEdit,
  onDelete,
  onSelectForSimulator,
  onOpenCreate,
}: FlagListProps) {
  const [search, setSearch] = useState('');
  const [confirmDeleteKey, setConfirmDeleteKey] = useState<string | null>(null);

  const filteredFlags = flags.filter((flag) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return (
      flag.key.toLowerCase().includes(query) ||
      flag.description.toLowerCase().includes(query) ||
      flag.allowedUsers.some((u) => u.toLowerCase().includes(query))
    );
  });

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Listado de Feature Flags
          </h2>
          <p className="text-xs text-slate-500">
            Gestiona el estado global, porcentaje de despliegue y whitelist en tiempo real.
          </p>
        </div>

        <div className="relative w-full sm:w-60">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar flag o usuario..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3 p-5">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-xl border border-slate-100 bg-slate-100/70"
            />
          ))}
        </div>
      ) : filteredFlags.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-400">
            <FlaskConical className="h-6 w-6" />
          </div>
          <p className="text-sm font-medium text-slate-700">
            {flags.length === 0
              ? 'Todavía no hay feature flags registrados'
              : 'Ningún flag coincide con tu búsqueda'}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {flags.length === 0
              ? 'Crea el primero para probar el motor de evaluación.'
              : 'Prueba con otro término o limpia el filtro.'}
          </p>
          {flags.length === 0 && (
            <button
              type="button"
              onClick={onOpenCreate}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-indigo-700"
            >
              <Plus className="h-4 w-4" />
              Crear primer flag
            </button>
          )}
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {filteredFlags.map((flag) => {
            const isToggling = togglingKey === flag.key;
            const isDeleting = deletingKey === flag.key;
            const isConfirmingDelete = confirmDeleteKey === flag.key;
            const isSelectedInSim = selectedSimulatorKey === flag.key;

            return (
              <div
                key={flag.key}
                className={`p-5 transition-colors ${
                  isSelectedInSim ? 'bg-indigo-50/40' : 'hover:bg-slate-50/80'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <code className="rounded-md bg-slate-900 px-2.5 py-0.5 text-xs font-semibold tracking-wide text-slate-50">
                        {flag.key}
                      </code>
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                          flag.isEnabled
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-rose-100 text-rose-700'
                        }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${
                            flag.isEnabled ? 'bg-emerald-500' : 'bg-rose-500'
                          }`}
                        />
                        {flag.isEnabled ? 'Activo' : 'Desactivado'}
                      </span>
                      {isSelectedInSim && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                          En simulador
                        </span>
                      )}
                    </div>

                    <p className="text-sm text-slate-600">
                      {flag.description || (
                        <span className="italic text-slate-400">Sin descripción</span>
                      )}
                    </p>

                    {/* Deployment percentage bar */}
                    <div className="pt-1">
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-500">
                          Despliegue porcentual
                        </span>
                        <span className="font-mono font-semibold text-slate-700">
                          {flag.deploymentPercentage}%
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            !flag.isEnabled
                              ? 'bg-slate-300'
                              : flag.deploymentPercentage === 100
                                ? 'bg-emerald-500'
                                : flag.deploymentPercentage > 0
                                  ? 'bg-indigo-500'
                                  : 'bg-slate-200'
                          }`}
                          style={{ width: `${flag.deploymentPercentage}%` }}
                        />
                      </div>
                    </div>

                    {/* Whitelist badges */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1">
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                        <Users className="h-3.5 w-3.5" />
                        Whitelist:
                      </span>
                      {flag.allowedUsers.length === 0 ? (
                        <span className="text-xs italic text-slate-400">Ninguno</span>
                      ) : (
                        <>
                          {flag.allowedUsers.slice(0, 4).map((user) => (
                            <span
                              key={user}
                              className="rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-[11px] text-slate-700"
                            >
                              {user}
                            </span>
                          ))}
                          {flag.allowedUsers.length > 4 && (
                            <span className="rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                              +{flag.allowedUsers.length - 4} más
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Quick Toggle & Action Buttons */}
                  <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end">
                    <button
                      type="button"
                      role="switch"
                      aria-checked={flag.isEnabled}
                      aria-label={`Alternar estado de ${flag.key}`}
                      disabled={isToggling}
                      onClick={() => onToggle(flag)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border-2 border-transparent transition-colors focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 focus:outline-none disabled:cursor-wait disabled:opacity-60 ${
                        flag.isEnabled ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ${
                          flag.isEnabled ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectForSimulator(flag.key)}
                        title="Probar en el simulador"
                        className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-xs font-medium text-indigo-700 transition hover:bg-indigo-100"
                      >
                        <FlaskConical className="h-3.5 w-3.5" />
                        Probar
                      </button>

                      <button
                        type="button"
                        onClick={() => onEdit(flag)}
                        title="Editar flag"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Editar
                      </button>

                      {isConfirmingDelete ? (
                        <div className="flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-1.5 py-1">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => {
                              onDelete(flag.key);
                              setConfirmDeleteKey(null);
                            }}
                            title="Confirmar eliminación"
                            className="inline-flex items-center gap-0.5 rounded bg-rose-600 px-2 py-0.5 text-xs font-medium text-white hover:bg-rose-700 disabled:opacity-50"
                          >
                            <Check className="h-3 w-3" />
                            Sí
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteKey(null)}
                            title="Cancelar"
                            className="inline-flex items-center rounded p-0.5 text-rose-700 hover:bg-rose-100"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteKey(flag.key)}
                          title="Eliminar flag"
                          className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 transition hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
