import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Hash,
  Percent,
  Play,
  PowerOff,
  ShieldCheck,
  Store,
  XCircle,
} from 'lucide-react';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { featureFlagApi } from '../services/featureFlagApi';
import type { EvaluateFlagResponse, FeatureFlag } from '../types/featureFlag';

interface DemoPreset {
  userId: string;
  hint: string;
}

function getSuggestedUsers(flag: FeatureFlag | undefined): DemoPreset[] {
  if (!flag) return [];

  if (flag.key === 'DARK_MODE') {
    return [
      { userId: 'ana_dev', hint: 'whitelist' },
      { userId: 'carlos_99', hint: 'bucket 42' },
      { userId: 'sofia_22', hint: 'bucket 69' },
    ];
  }
  if (flag.key === 'NEW_CHECKOUT_UI') {
    return [
      { userId: 'qa_tester', hint: 'whitelist' },
      { userId: 'elena_05', hint: 'bucket 30' },
      { userId: 'carlos_99', hint: 'bucket 86' },
    ];
  }
  if (flag.key === 'BETA_AI_ASSISTANT') {
    return [
      { userId: 'maria_beta', hint: 'whitelist' },
      { userId: 'carlos_99', hint: 'fuera de whitelist' },
    ];
  }
  if (flag.key === 'BLACK_FRIDAY_BANNER') {
    return [
      { userId: 'admin_01', hint: 'kill-switch' },
      { userId: 'carlos_99', hint: 'kill-switch' },
    ];
  }

  const presets: DemoPreset[] = [];
  for (const user of flag.allowedUsers.slice(0, 2)) {
    presets.push({ userId: user, hint: 'whitelist' });
  }
  presets.push(
    { userId: 'carlos_99', hint: 'prueba' },
    { userId: 'sofia_22', hint: 'prueba' },
  );
  return presets;
}

function getReasonDetails(reason: string) {
  switch (reason) {
    case 'Disabled':
      return {
        label: 'Disabled',
        description:
          'El interruptor global del flag está desactivado y prevalece sobre la whitelist y el porcentaje.',
        badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
        icon: PowerOff,
      };
    case 'Whitelisted':
      return {
        label: 'Whitelisted',
        description:
          'El usuario figura en la lista de usuarios permitidos (AllowedUsers) y recibe acceso garantizado.',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        icon: ShieldCheck,
      };
    case 'PercentageRollout':
      return {
        label: 'PercentageRollout',
        description:
          'Decisión calculada con hashing determinístico SHA-256 sobre la combinación de clave y usuario.',
        badgeClass: 'bg-indigo-100 text-indigo-700 border-indigo-200',
        icon: Percent,
      };
    default:
      return {
        label: reason,
        description: 'Motivo devuelto por el motor de evaluación.',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: Hash,
      };
  }
}

export function SimulatorPage() {
  const { flags } = useFeatureFlags();
  const [searchParams, setSearchParams] = useSearchParams();

  const paramFlag = searchParams.get('flag') ?? '';
  const [selectedKey, setSelectedKey] = useState(paramFlag);
  const [userId, setUserId] = useState('carlos_99');
  const [result, setResult] = useState<EvaluateFlagResponse | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (flags.length === 0) {
      setSelectedKey('');
      return;
    }

    if (paramFlag && flags.some((f) => f.key === paramFlag)) {
      setSelectedKey(paramFlag);
      return;
    }

    setSelectedKey((current) =>
      current && flags.some((f) => f.key === current) ? current : flags[0].key,
    );
  }, [flags, paramFlag]);

  const runEvaluate = useCallback(
    async (keyOverride?: string, userOverride?: string) => {
      const targetKey = keyOverride ?? selectedKey;
      const targetUser = (userOverride ?? userId).trim();

      if (!targetKey || !targetUser) {
        setError('Selecciona un feature flag e introduce un identificador de usuario.');
        return;
      }

      setEvaluating(true);
      setError(null);
      try {
        const res = await featureFlagApi.evaluate(targetKey, targetUser);
        setResult(res);
      } catch (err) {
        setResult(null);
        setError(
          err instanceof Error ? err.message : 'No se pudo evaluar el feature flag.',
        );
      } finally {
        setEvaluating(false);
      }
    },
    [selectedKey, userId],
  );

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void runEvaluate();
  }

  const activeFlag = flags.find((f) => f.key === selectedKey);
  const presets = getSuggestedUsers(activeFlag);
  const reasonInfo = result ? getReasonDetails(result.reason) : null;
  const ReasonIcon = reasonInfo?.icon ?? Hash;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Simulador de Evaluación
          </h1>
          <p className="mt-0.5 text-sm text-slate-500">
            Comprueba en vivo cómo el motor evalúa cada regla de precedencia y asigna el bucket determinístico.
          </p>
        </div>

        <Link
          to={`/demo?user=${encodeURIComponent(userId.trim() || 'carlos_99')}`}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-100"
        >
          <Store className="h-4 w-4" />
          Ver App Demo como {userId.trim() || 'carlos_99'}
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* Spacious 2-column Simulator Grid */}
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left: Input Controls */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="text-base font-semibold text-slate-900">Parámetros de prueba</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Elige un flag y un usuario para calcular el resultado en tiempo real.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 space-y-5">
            <div>
              <label
                htmlFor="sim-flag"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Feature Flag
              </label>
              <select
                id="sim-flag"
                value={selectedKey}
                onChange={(e) => {
                  const nextKey = e.target.value;
                  setSelectedKey(nextKey);
                  setSearchParams(nextKey ? { flag: nextKey } : {});
                  setResult(null);
                  setError(null);
                }}
                disabled={flags.length === 0}
                className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:bg-slate-100"
              >
                {flags.length === 0 ? (
                  <option value="">No hay flags disponibles</option>
                ) : (
                  flags.map((flag) => (
                    <option key={flag.key} value={flag.key}>
                      {flag.key} — {flag.isEnabled ? `${flag.deploymentPercentage}%` : 'Desactivado'}
                    </option>
                  ))
                )}
              </select>
              {activeFlag?.description && (
                <p className="mt-1.5 text-xs text-slate-500">{activeFlag.description}</p>
              )}
            </div>

            <div>
              <label
                htmlFor="sim-user"
                className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
              >
                Identificador de usuario (User ID)
              </label>
              <input
                id="sim-user"
                type="text"
                value={userId}
                onChange={(e) => setUserId(e.target.value)}
                placeholder="Ej: carlos_99, ana_dev..."
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />

              {presets.length > 0 && (
                <div className="mt-3">
                  <span className="block text-[11px] font-medium text-slate-400">
                    Usuarios rápidos para demostración:
                  </span>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {presets.map((preset) => (
                      <button
                        key={`${selectedKey}-${preset.userId}`}
                        type="button"
                        onClick={() => {
                          setUserId(preset.userId);
                          void runEvaluate(selectedKey, preset.userId);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                      >
                        <span className="font-mono">{preset.userId}</span>
                        <span className="text-[11px] text-slate-400">({preset.hint})</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {error && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={evaluating || !selectedKey || !userId.trim()}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="h-4 w-4 fill-current" />
              {evaluating ? 'Evaluando...' : 'Evaluar ahora'}
            </button>
          </form>
        </section>

        {/* Right: Detailed Result Panel */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="text-base font-semibold text-slate-900">Resultado de la evaluación</h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Orden de prioridad: Interruptor global → Whitelist → Porcentaje determinístico.
          </p>

          {!result || !reasonInfo ? (
            <div className="mt-6 flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-16 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-500">
                <FlaskConical className="h-6 w-6" />
              </div>
              <p className="text-sm font-semibold text-slate-700">
                Listo para evaluar
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Selecciona un flag y haz clic en <strong>Evaluar ahora</strong> o en cualquiera de los
                usuarios rápidos para ver el veredicto y el bucket asignado.
              </p>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {/* Verdict Hero Card */}
              <div
                className={`rounded-2xl border p-5 ${
                  result.isEnabled
                    ? 'border-emerald-200 bg-emerald-50/70'
                    : 'border-rose-200 bg-rose-50/70'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div
                    className={`inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-base font-bold shadow-xs ${
                      result.isEnabled
                        ? 'bg-emerald-600 text-white'
                        : 'bg-rose-600 text-white'
                    }`}
                  >
                    {result.isEnabled ? (
                      <CheckCircle2 className="h-5 w-5" />
                    ) : (
                      <XCircle className="h-5 w-5" />
                    )}
                    {result.isEnabled ? 'Habilitado' : 'Deshabilitado'}
                  </div>

                  <span
                    className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 font-mono text-xs font-semibold ${reasonInfo.badgeClass}`}
                  >
                    <ReasonIcon className="h-4 w-4" />
                    {reasonInfo.label}
                  </span>
                </div>

                <p className="mt-3 text-sm text-slate-700">{reasonInfo.description}</p>
              </div>

              {/* Clean metadata summary */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
                  <p className="text-[11px] font-medium text-slate-500">Feature Flag</p>
                  <p className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900">
                    {result.key}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3">
                  <p className="text-[11px] font-medium text-slate-500">Usuario</p>
                  <p className="mt-0.5 truncate font-mono text-sm font-semibold text-slate-900">
                    {result.userId}
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-3 sm:col-span-1">
                  <p className="text-[11px] font-medium text-slate-500">Despliegue actual</p>
                  <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900">
                    {result.deploymentPercentage}%
                  </p>
                </div>
              </div>

              {/* Deterministic Bucket Visualization */}
              {result.bucket !== null ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                  <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="font-semibold text-slate-800">
                      Bucket asignado:{' '}
                      <span className="font-mono text-indigo-700">{result.bucket}</span> de 100
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        result.isEnabled ? 'text-emerald-700' : 'text-rose-700'
                      }`}
                    >
                      {result.isEnabled
                        ? `Entra dentro del ${result.deploymentPercentage}% (${result.bucket} < ${result.deploymentPercentage})`
                        : `Queda fuera del ${result.deploymentPercentage}% (${result.bucket} ≥ ${result.deploymentPercentage})`}
                    </span>
                  </div>

                  <div className="relative h-3.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full bg-indigo-500/85 transition-all duration-300"
                      style={{ width: `${result.deploymentPercentage}%` }}
                    />
                    <div
                      className={`absolute top-0 bottom-0 w-2 -translate-x-1/2 rounded-full ring-2 ring-white ${
                        result.isEnabled ? 'bg-emerald-600' : 'bg-rose-600'
                      }`}
                      style={{ left: `${Math.min(Math.max(result.bucket, 1), 99)}%` }}
                      title={`Bucket: ${result.bucket}`}
                    />
                  </div>

                  <div className="mt-1.5 flex justify-between font-mono text-[11px] text-slate-400">
                    <span>0</span>
                    <span>Umbral activo: {result.deploymentPercentage}%</span>
                    <span>99</span>
                  </div>
                </div>
              ) : (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs text-slate-600">
                  No fue necesario calcular el bucket hash porque la regla{' '}
                  <strong className="font-mono text-slate-800">{result.reason}</strong> resolvió
                  la evaluación antes de llegar al despliegue porcentual.
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
