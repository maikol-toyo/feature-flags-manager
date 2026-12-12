import {
  Bot,
  Moon,
  ShoppingCart,
  Sparkles,
  Sun,
  Tag,
  Zap,
} from 'lucide-react';
import type { EvaluateFlagResponse } from '../types/featureFlag';

interface DemoPreviewCardProps {
  result: EvaluateFlagResponse | null;
}

export function DemoPreviewCard({ result }: DemoPreviewCardProps) {
  const isDarkPreview =
    result !== null &&
    result.isEnabled &&
    (result.key === 'DARK_MODE' ||
      (result.key !== 'NEW_CHECKOUT_UI' &&
        result.key !== 'BETA_AI_ASSISTANT' &&
        result.key !== 'BLACK_FRIDAY_BANNER'));

  const showPromoBanner =
    result?.key === 'BLACK_FRIDAY_BANNER' && result.isEnabled;
  const showExpressCheckout =
    result?.key === 'NEW_CHECKOUT_UI' && result.isEnabled;
  const showAiAssistant =
    result?.key === 'BETA_AI_ASSISTANT' && result.isEnabled;

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">
            App de Ejemplo (Vista en Vivo)
          </h3>
          <p className="text-[11px] text-slate-500">
            Simula una app cliente reaccionando al resultado del evaluador.
          </p>
        </div>
        {result && (
          <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-medium text-slate-600">
            user: {result.userId}
          </span>
        )}
      </div>

      {/* Simulated Client Application Window */}
      <div
        className={`transition-colors duration-300 ${
          isDarkPreview ? 'bg-slate-950 text-slate-100' : 'bg-slate-50 text-slate-900'
        }`}
      >
        {/* Promo banner driven by BLACK_FRIDAY_BANNER */}
        {showPromoBanner && (
          <div className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 via-orange-500 to-rose-500 px-4 py-2 text-xs font-bold text-white">
            <Tag className="h-3.5 w-3.5" />
            BLACK FRIDAY ACTIVO — 50% OFF en toda la tienda
          </div>
        )}

        <div className="p-5">
          {/* Mock App Navbar */}
          <div
            className={`mb-4 flex items-center justify-between rounded-xl border px-3.5 py-2.5 ${
              isDarkPreview
                ? 'border-slate-800 bg-slate-900'
                : 'border-slate-200 bg-white'
            }`}
          >
            <div className="flex items-center gap-2">
              <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-indigo-600 text-xs font-bold text-white">
                S
              </div>
              <span className="text-xs font-semibold">ShopDemo App</span>
            </div>

            <div className="flex items-center gap-1.5 text-[11px]">
              {isDarkPreview ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/20 px-2 py-0.5 font-medium text-indigo-300">
                  <Moon className="h-3 w-3" /> Tema Oscuro
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 font-medium text-amber-800">
                  <Sun className="h-3 w-3" /> Tema Claro
                </span>
              )}
            </div>
          </div>

          {!result ? (
            <div className="rounded-xl border border-dashed border-slate-300 bg-white/60 p-6 text-center text-xs text-slate-500">
              Pulsa <strong>Evaluar</strong> arriba para ver cómo cambia esta aplicación cliente
              según el usuario y el feature flag seleccionado.
            </div>
          ) : (
            <div className="space-y-3">
              {/* Feature status banner */}
              <div
                className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                  isDarkPreview
                    ? 'border-slate-800 bg-slate-900/90'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <span className="font-mono font-medium">{result.key}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                    result.isEnabled
                      ? 'bg-emerald-500/15 text-emerald-500'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {result.isEnabled ? 'Feature ON' : 'Feature OFF'}
                </span>
              </div>

              {/* Express Checkout vs Classic Checkout preview */}
              {result.key === 'NEW_CHECKOUT_UI' ? (
                <div
                  className={`rounded-xl border p-4 ${
                    showExpressCheckout
                      ? 'border-indigo-300 bg-indigo-50/70'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      {showExpressCheckout ? (
                        <Zap className="h-4 w-4 text-indigo-600" />
                      ) : (
                        <ShoppingCart className="h-4 w-4 text-slate-500" />
                      )}
                      <span className="text-xs font-semibold text-slate-900">
                        {showExpressCheckout
                          ? 'Checkout Express (Nuevo Flujo 1-Click)'
                          : 'Checkout Clásico (3 pasos)'}
                      </span>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-800">$49.00</span>
                  </div>
                  <button
                    type="button"
                    className={`mt-3 w-full rounded-lg py-2 text-xs font-semibold text-white transition ${
                      showExpressCheckout
                        ? 'bg-indigo-600 hover:bg-indigo-700'
                        : 'bg-slate-700 hover:bg-slate-800'
                    }`}
                  >
                    {showExpressCheckout ? 'Pagar en 1 clic ahora' : 'Continuar al paso 1 de 3'}
                  </button>
                </div>
              ) : result.key === 'BETA_AI_ASSISTANT' ? (
                <div
                  className={`rounded-xl border p-4 ${
                    showAiAssistant
                      ? 'border-violet-300 bg-violet-50/80'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  {showAiAssistant ? (
                    <div className="flex items-start gap-3">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-600 text-white">
                        <Bot className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-semibold text-violet-950">
                          Asistente IA Beta desbloqueado
                        </p>
                        <p className="mt-0.5 text-[11px] text-violet-800">
                          Hola <strong>{result.userId}</strong>, tienes acceso anticipado por
                          whitelist. ¿En qué te ayudo hoy?
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500">
                      El asistente IA aún no está disponible para{' '}
                      <span className="font-mono font-medium text-slate-700">
                        {result.userId}
                      </span>
                      .
                    </p>
                  )}
                </div>
              ) : (
                <div
                  className={`rounded-xl border p-4 ${
                    isDarkPreview
                      ? 'border-slate-800 bg-slate-900'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Sparkles
                      className={`h-4 w-4 ${
                        isDarkPreview ? 'text-indigo-400' : 'text-indigo-600'
                      }`}
                    />
                    <p className="text-xs font-semibold">
                      {result.isEnabled
                        ? 'Experiencia actualizada activa'
                        : 'Experiencia estándar activa'}
                    </p>
                  </div>
                  <p
                    className={`mt-1 text-[11px] ${
                      isDarkPreview ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {result.isEnabled
                      ? `El cliente renderiza la nueva interfaz para "${result.userId}" porque la evaluación devolvió true.`
                      : `El cliente mantiene la versión anterior para "${result.userId}" porque la evaluación devolvió false.`}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
