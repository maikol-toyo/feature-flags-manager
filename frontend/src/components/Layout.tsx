import { NavLink, Outlet } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Flag,
  FlaskConical,
  RefreshCw,
  Store,
} from 'lucide-react';
import { useFeatureFlags } from '../context/FeatureFlagsContext';

export function Layout() {
  const { flags, loading, apiOnline, loadError, toast, refreshFlags } = useFeatureFlags();

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-indigo-600 text-white shadow-sm'
        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          {/* Brand */}
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm">
              <Flag className="h-4.5 w-4.5" />
            </div>
            <div>
              <p className="text-sm font-bold tracking-tight text-slate-900">
                Feature Flags Manager
              </p>
              <div className="flex items-center gap-1.5 text-[11px]">
                <span
                  className={`h-2 w-2 rounded-full ${
                    apiOnline === true
                      ? 'bg-emerald-500'
                      : apiOnline === false
                        ? 'bg-rose-500'
                        : 'bg-slate-300'
                  }`}
                />
                <span
                  className={
                    apiOnline === true
                      ? 'font-medium text-emerald-600'
                      : apiOnline === false
                        ? 'font-medium text-rose-600'
                        : 'text-slate-400'
                  }
                >
                  {apiOnline === true
                    ? 'Servicio activo'
                    : apiOnline === false
                      ? 'Sin conexión'
                      : 'Conectando...'}
                </span>
              </div>
            </div>
          </div>

          {/* Multi-page navigation */}
          <nav
            aria-label="Navegación principal"
            className="order-3 flex w-full items-center justify-center gap-1 rounded-2xl border border-slate-200 bg-slate-50/80 p-1 sm:order-2 sm:w-auto"
          >
            <NavLink to="/" end className={navLinkClass}>
              <Flag className="h-4 w-4" />
              <span>Feature Flags</span>
              <span className="rounded-full bg-black/10 px-1.5 py-0.5 font-mono text-[11px] leading-none">
                {flags.length}
              </span>
            </NavLink>

            <NavLink to="/simulator" className={navLinkClass}>
              <FlaskConical className="h-4 w-4" />
              <span>Simulador</span>
            </NavLink>

            <NavLink to="/demo" className={navLinkClass}>
              <Store className="h-4 w-4" />
              <span>App Demo</span>
            </NavLink>
          </nav>

          {/* Refresh button */}
          <div className="order-2 sm:order-3">
            <button
              type="button"
              onClick={() => void refreshFlags()}
              disabled={loading}
              title="Sincronizar datos"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span className="hidden md:inline">Actualizar</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main page container */}
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6">
        {loadError && (
          <div className="mb-6 flex flex-col gap-2 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-2.5">
              <AlertCircle className="h-5 w-5 shrink-0 text-rose-600" />
              <span>{loadError}</span>
            </div>
            <button
              type="button"
              onClick={() => void refreshFlags()}
              className="self-start rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 sm:self-auto"
            >
              Reintentar
            </button>
          </div>
        )}

        <Outlet />
      </main>

      {/* Floating toast */}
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
    </div>
  );
}
