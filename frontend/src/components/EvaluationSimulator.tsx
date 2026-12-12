import { type FormEvent } from 'react';
import {
  CheckCircle2,
  XCircle,
  Play,
  ShieldCheck,
  Percent,
  PowerOff,
  Hash,
  Sparkles,
} from 'lucide-react';
import type { EvaluateFlagResponse, FeatureFlag } from '../types/featureFlag';

interface EvaluationSimulatorProps {
  flags: FeatureFlag[];
  selectedKey: string;
  userId: string;
  result: EvaluateFlagResponse | null;
  evaluating: boolean;
  error: string | null;
  onSelectKey: (key: string) => void;
  onChangeUserId: (userId: string) => void;
  onEvaluate: (keyOverride?: string, userIdOverride?: string) => void;
}

interface DemoPreset {
  userId: string;
  hint: string;
}

function getSuggestedUsers(flag: FeatureFlag | undefined): DemoPreset[] {
  if (!flag) return [];

  const presets: DemoPreset[] = [];

  if (flag.key === 'DARK_MODE') {
    presets.push(
      { userId: 'ana_dev', hint: 'whitelist' },
      { userId: 'carlos_99', hint: 'bucket 42' },
      { userId: 'sofia_22', hint: 'bucket 69' },
    );
  } else if (flag.key === 'NEW_CHECKOUT_UI') {
    presets.push(
      { userId: 'qa_tester', hint: 'whitelist' },
      { userId: 'elena_05', hint: 'bucket 30' },
      { userId: 'carlos_99', hint: 'bucket 86' },
    );
  } else if (flag.key === 'BETA_AI_ASSISTANT') {
    presets.push(
      { userId: 'maria_beta', hint: 'whitelist' },
      { userId: 'carlos_99', hint: 'no whitelist' },
    );
  } else if (flag.key === 'BLACK_FRIDAY_BANNER') {
    presets.push(
      { userId: 'admin_01', hint: 'kill-switch' },
      { userId: 'carlos_99', hint: 'kill-switch' },
    );
  } else {
    for (const user of flag.allowedUsers.slice(0, 2)) {
      presets.push({ userId: user, hint: 'whitelist' });
    }
    presets.push(
      { userId: 'carlos_99', hint: 'demo' },
      { userId: 'sofia_22', hint: 'demo' },
    );
  }

  return presets;
}

function getReasonDetails(reason: string): {
  label: string;
  description: string;
  badgeClass: string;
  icon: typeof ShieldCheck;
} {
  switch (reason) {
    case 'Disabled':
      return {
        label: 'Disabled',
        description: 'El interruptor global está apagado; prevalece sobre whitelist y porcentaje.',
        badgeClass: 'bg-rose-100 text-rose-700 border-rose-200',
        icon: PowerOff,
      };
    case 'Whitelisted':
      return {
        label: 'Whitelisted',
        description: 'El usuario está incluido explícitamente en AllowedUsers.',
        badgeClass: 'bg-amber-100 text-amber-800 border-amber-200',
        icon: ShieldCheck,
      };
    case 'PercentageRollout':
      return {
        label: 'PercentageRollout',
        description: 'Decidido por hashing determinístico SHA-256 (flagKey:userId % 100).',
        badgeClass: 'bg-indigo-100 text-indigo-700 border-indigo-200',
        icon: Percent,
      };
    default:
      return {
        label: reason,
        description: 'Motivo reportado por el motor de evaluación.',
        badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
        icon: Hash,
      };
  }
}

export function EvaluationSimulator({
  flags,
  selectedKey,
  userId,
  result,
  evaluating,
  error,
  onSelectKey,
  onChangeUserId,
  onEvaluate,
}: EvaluationSimulatorProps) {
  const activeFlag = flags.find((f) => f.key === selectedKey);
  const presets = getSuggestedUsers(activeFlag);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onEvaluate();
  }

  const reasonInfo = result ? getReasonDetails(result.reason) : null;
  const ReasonIcon = reasonInfo?.icon ?? Hash;

  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-indigo-600" />
          <h2 className="text-base font-semibold text-slate-900">
            Simulador de Evaluación en Vivo
          </h2>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Consulta <code className="text-indigo-600">GET /api/featureflag/&#123;key&#125;/evaluate</code>{' '}
          para comprobar el resultado determinístico de cualquier usuario.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4 p-5">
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
            onChange={(e) => onSelectKey(e.target.value)}
            disabled={flags.length === 0}
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none disabled:bg-slate-100"
          >
            {flags.length === 0 ? (
              <option value="">No hay flags disponibles</option>
            ) : (
              flags.map((flag) => (
                <option key={flag.key} value={flag.key}>
                  {flag.key} ({flag.isEnabled ? `${flag.deploymentPercentage}%` : 'OFF'})
                </option>
              ))
            )}
          </select>
        </div>

        <div>
          <label
            htmlFor="sim-user"
            className="mb-1.5 block text-xs font-semibold tracking-wide text-slate-700 uppercase"
          >
            User ID
          </label>
          <div className="flex gap-2">
            <input
              id="sim-user"
              type="text"
              value={userId}
              onChange={(e) => onChangeUserId(e.target.value)}
              placeholder="Ej: carlos_99, ana_dev..."
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 font-mono text-sm text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
            />
            <button
              type="submit"
              disabled={evaluating || !selectedKey || !userId.trim()}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Play className="h-4 w-4 fill-current" />
              {evaluating ? '...' : 'Evaluar'}
            </button>
          </div>

          {/* Quick-click presets for live demo */}
          {presets.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-slate-400">
                Usuarios rápidos:
              </span>
              {presets.map((preset) => (
                <button
                  key={`${selectedKey}-${preset.userId}`}
                  type="button"
                  onClick={() => {
                    onChangeUserId(preset.userId);
                    onEvaluate(selectedKey, preset.userId);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
                >
                  <span className="font-mono">{preset.userId}</span>
                  <span className="text-slate-400">({preset.hint})</span>
                </button>
              ))}
            </div>
          )}
        </div>

        {error && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
            {error}
          </div>
        )}

        {/* Evaluation Result Box */}
        {result && reasonInfo && (
          <div
            className={`rounded-2xl border p-4 transition-all ${
              result.isEnabled
                ? 'border-emerald-200 bg-emerald-50/70'
                : 'border-rose-200 bg-rose-50/70'
            }`}
          >
            {/* Large Green/Red Status Badge */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold shadow-xs ${
                  result.isEnabled
                    ? 'bg-emerald-600 text-white'
                    : 'bg-rose-600 text-white'
                }`}
              >
                {result.isEnabled ? (
                  <CheckCircle2 className="h-4 w-4" />
                ) : (
                  <XCircle className="h-4 w-4" />
                )}
                {result.isEnabled ? 'Habilitado' : 'Deshabilitado'}
              </div>

              <span
                className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold ${reasonInfo.badgeClass}`}
              >
                <ReasonIcon className="h-3.5 w-3.5" />
                {reasonInfo.label}
              </span>
            </div>

            <p className="mt-2.5 text-xs text-slate-600">{reasonInfo.description}</p>

            {/* Bucket visualization when PercentageRollout */}
            {result.bucket !== null ? (
              <div className="mt-3.5 rounded-xl border border-white/80 bg-white/90 p-3 shadow-2xs">
                <div className="mb-2 flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-700">
                    Bucket <span className="font-mono text-indigo-700">{result.bucket}</span> de 100
                  </span>
                  <span
                    className={`font-medium ${
                      result.isEnabled ? 'text-emerald-700' : 'text-rose-700'
                    }`}
                  >
                    {result.isEnabled
                      ? `entra dentro del ${result.deploymentPercentage}%`
                      : `queda fuera del ${result.deploymentPercentage}%`}
                  </span>
                </div>

                {/* 0..100 gauge bar with deployment cutoff + user bucket pin */}
                <div className="relative h-3 w-full overflow-hidden rounded-full bg-slate-200">
                  <div
                    className="h-full bg-indigo-500/80 transition-all duration-300"
                    style={{ width: `${result.deploymentPercentage}%` }}
                  />
                  <div
                    className={`absolute top-0 bottom-0 w-1.5 -translate-x-1/2 rounded-full ring-2 ring-white ${
                      result.isEnabled ? 'bg-emerald-600' : 'bg-rose-600'
                    }`}
                    style={{ left: `${Math.min(Math.max(result.bucket, 1), 99)}%` }}
                    title={`Bucket del usuario: ${result.bucket}`}
                  />
                </div>
                <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400">
                  <span>0</span>
                  <span>Corte: {result.deploymentPercentage}%</span>
                  <span>99</span>
                </div>
              </div>
            ) : (
              <div className="mt-3 rounded-xl border border-white/80 bg-white/80 px-3 py-2 text-xs text-slate-600">
                No se calculó bucket SHA-256 porque se aplicó la regla{' '}
                <code className="font-semibold text-slate-800">{result.reason}</code> con mayor
                prioridad.
              </div>
            )}

            {/* Collapsible raw JSON response */}
            <details className="mt-3">
              <summary className="cursor-pointer text-[11px] font-medium text-slate-500 hover:text-slate-700">
                Ver respuesta JSON de la API
              </summary>
              <pre className="mt-2 overflow-x-auto rounded-xl bg-slate-900 p-3 font-mono text-[11px] text-emerald-300">
                {JSON.stringify(result, null, 2)}
              </pre>
            </details>
          </div>
        )}
      </form>
    </section>
  );
}
