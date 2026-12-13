import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Bot,
  Check,
  CheckCircle2,
  CreditCard,
  Headphones,
  Keyboard,
  MapPin,
  Minus,
  Monitor,
  Moon,
  Plus,
  Send,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Sun,
  Tag,
  Truck,
  User,
  Zap,
} from 'lucide-react';
import { useFeatureFlags } from '../context/FeatureFlagsContext';
import { featureFlagApi } from '../services/featureFlagApi';

interface Product {
  id: string;
  name: string;
  category: string;
  description: string;
  price: number;
  rating: string;
  icon: typeof Headphones;
  accentLight: string;
  accentDark: string;
}

interface ChatMessage {
  id: string;
  sender: 'assistant' | 'user';
  text: string;
}

const CATALOG: Product[] = [
  {
    id: 'anc-headphones',
    name: 'Auriculares Studio ANC',
    category: 'Audio',
    description: 'Cancelación activa adaptativa, 40 h de batería y audio espacial.',
    price: 189,
    rating: '4.9',
    icon: Headphones,
    accentLight: 'from-indigo-50 to-sky-100 text-indigo-600',
    accentDark: 'from-indigo-950/80 to-slate-800 text-indigo-300',
  },
  {
    id: 'mech-keyboard',
    name: 'Teclado Mecánico Pro 75%',
    category: 'Periféricos',
    description: 'Switches táctiles silenciosos, chasis de aluminio y conexión tri-modo.',
    price: 129,
    rating: '4.8',
    icon: Keyboard,
    accentLight: 'from-violet-50 to-fuchsia-100 text-violet-600',
    accentDark: 'from-violet-950/80 to-slate-800 text-violet-300',
  },
  {
    id: 'ultrawide-monitor',
    name: 'Monitor Ultrawide 29"',
    category: 'Pantallas',
    description: 'Panel IPS 100 Hz, USB-C con carga 65 W y modo multitarea dividido.',
    price: 319,
    rating: '4.9',
    icon: Monitor,
    accentLight: 'from-emerald-50 to-teal-100 text-emerald-600',
    accentDark: 'from-emerald-950/80 to-slate-800 text-emerald-300',
  },
];

const DEMO_USERS = ['ana_dev', 'carlos_99', 'sofia_22'];

const KNOWN_STORE_FLAGS = [
  'DARK_MODE',
  'BLACK_FRIDAY_BANNER',
  'NEW_CHECKOUT_UI',
  'BETA_AI_ASSISTANT',
] as const;

const AI_QUICK_PROMPTS = [
  '¿Qué producto recomiendas para estudiar?',
  '¿Cuál tiene mejor autonomía?',
  '¿Incluyen garantía y envío rápido?',
];

function generateAssistantReply(question: string, hasPromo: boolean): string {
  const lower = question.toLowerCase();
  if (lower.includes('estudiar') || lower.includes('universidad') || lower.includes('recom')) {
    return hasPromo
      ? 'Para estudiar te recomiendo el combo Auriculares Studio ANC + Teclado Mecánico Pro 75%: además hoy tienen 30% de descuento automático en la tienda.'
      : 'Para estudiar y programar te recomiendo los Auriculares Studio ANC (aislan ruido en biblioteca) junto al Teclado Mecánico Pro 75% silencioso.';
  }
  if (lower.includes('bater') || lower.includes('autonom')) {
    return 'Los Auriculares Studio ANC ofrecen hasta 40 horas continuas con carga rápida USB-C (10 minutos dan 5 horas extra).';
  }
  if (lower.includes('garant') || lower.includes('env')) {
    return 'Todos los productos incluyen 2 años de garantía oficial y envío gratuito en 24–48 h en pedidos superiores a $99.';
  }
  if (lower.includes('descuento') || lower.includes('cupon') || lower.includes('cupón') || lower.includes('black')) {
    return hasPromo
      ? 'Puedes hacer clic en el cupón BLACK50 del banner superior para sumar un 15% adicional en tu carrito.'
      : 'Ahora mismo no hay una campaña promocional activa en tu sesión, pero el envío estándar es gratis en compras mayores a $99.';
  }
  return 'Puedo ayudarte a comparar nuestros Auriculares Studio ANC, el Teclado Mecánico Pro 75% o el Monitor Ultrawide 29". ¿Qué detalle te interesa revisar?';
}

export function DemoAppPage() {
  const { flags } = useFeatureFlags();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialUser = searchParams.get('user')?.trim() || 'carlos_99';
  const [userInput, setUserInput] = useState(initialUser);
  const [activeUser, setActiveUser] = useState(initialUser);
  const [evaluating, setEvaluating] = useState(false);

  // Strict per-flag evaluation state: ONLY exact keys control their corresponding UI feature
  const [storeFeatures, setStoreFeatures] = useState<Record<string, boolean>>({});

  // Interactive storefront state
  const [cart, setCart] = useState<Record<string, number>>({
    'anc-headphones': 1,
  });
  const [couponApplied, setCouponApplied] = useState(false);
  const [classicStep, setClassicStep] = useState<1 | 2 | 3>(1);
  const [orderCompleted, setOrderCompleted] = useState(false);

  // Interactive AI Assistant state
  const [chatInput, setChatInput] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);

  const evaluateStoreFlags = useCallback(
    async (targetUser: string) => {
      const cleaned = targetUser.trim();
      if (!cleaned) return;

      if (flags.length === 0) {
        setStoreFeatures({});
        return;
      }

      setEvaluating(true);
      try {
        const entries = await Promise.all(
          flags.map(async (flag) => {
            try {
              const res = await featureFlagApi.evaluate(flag.key, cleaned);
              return [flag.key, res.isEnabled] as const;
            } catch {
              return [flag.key, false] as const;
            }
          }),
        );

        setStoreFeatures(Object.fromEntries(entries));
      } finally {
        setEvaluating(false);
      }
    },
    [flags],
  );

  useEffect(() => {
    void evaluateStoreFlags(activeUser);
  }, [activeUser, evaluateStoreFlags]);

  // Reset welcome message and transient order state when switching simulated user
  useEffect(() => {
    setOrderCompleted(false);
    setClassicStep(1);
    setCouponApplied(false);
    setMessages([
      {
        id: 'welcome',
        sender: 'assistant',
        text: `¡Hola ${activeUser}! Soy Nova AI. Puedo ayudarte a elegir el mejor equipo o comparar especificaciones al instante.`,
      },
    ]);
  }, [activeUser]);

  // Strict feature checks — custom unrelated flags NEVER affect dark mode or other features
  const isDarkMode = storeFeatures['DARK_MODE'] === true;
  const hasBlackFriday = storeFeatures['BLACK_FRIDAY_BANNER'] === true;
  const hasExpressCheckout = storeFeatures['NEW_CHECKOUT_UI'] === true;
  const hasAiAssistant = storeFeatures['BETA_AI_ASSISTANT'] === true;

  const knownSet = new Set<string>(KNOWN_STORE_FLAGS);
  const activeCustomFlags = flags.filter(
    (flag) => !knownSet.has(flag.key) && storeFeatures[flag.key] === true,
  );

  function handleApplyUser(e: FormEvent) {
    e.preventDefault();
    const cleaned = userInput.trim();
    if (!cleaned) return;
    setActiveUser(cleaned);
    setSearchParams({ user: cleaned });
  }

  function handleSelectQuickUser(user: string) {
    setUserInput(user);
    setActiveUser(user);
    setSearchParams({ user });
  }

  function updateQuantity(productId: string, delta: number) {
    setOrderCompleted(false);
    setCart((prev) => {
      const nextQty = (prev[productId] ?? 0) + delta;
      if (nextQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        return copy;
      }
      return { ...prev, [productId]: nextQty };
    });
  }

  function sendChatMessage(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: trimmed,
    };
    const replyMsg: ChatMessage = {
      id: `a-${Date.now() + 1}`,
      sender: 'assistant',
      text: generateAssistantReply(trimmed, hasBlackFriday),
    };
    setMessages((prev) => [...prev, userMsg, replyMsg]);
    setChatInput('');
  }

  const cartItems = CATALOG.filter((p) => (cart[p.id] ?? 0) > 0).map((p) => {
    const unitPrice = hasBlackFriday ? Math.round(p.price * 0.7) : p.price;
    const quantity = cart[p.id];
    return { product: p, unitPrice, quantity, lineTotal: unitPrice * quantity };
  });

  const totalItems = cartItems.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = cartItems.reduce((acc, item) => acc + item.lineTotal, 0);
  const couponDiscount =
    hasBlackFriday && couponApplied ? Math.round(subtotal * 0.15) : 0;
  const finalTotal = Math.max(0, subtotal - couponDiscount);

  return (
    <div className="space-y-5">
      {/* Compact Session Switcher Bar (outside the simulated storefront) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">
              Aplicación Cliente de Demostración
            </h1>
            <p className="text-xs text-slate-500">
              Cambia de usuario para observar cómo se adapta la experiencia de la tienda según las reglas activas.
            </p>
          </div>

          <form onSubmit={handleApplyUser} className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={userInput}
                onChange={(e) => setUserInput(e.target.value)}
                placeholder="ID de usuario..."
                className="w-44 rounded-xl border border-slate-300 py-2 pr-3 pl-9 font-mono text-xs text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={evaluating || !userInput.trim()}
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-50"
            >
              {evaluating ? 'Cargando...' : 'Cambiar sesión'}
            </button>
          </form>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-3">
          <span className="text-[11px] font-medium text-slate-400">Sesiones rápidas:</span>
          {DEMO_USERS.map((user) => {
            const isActive = activeUser.toLowerCase() === user.toLowerCase();
            return (
              <button
                key={user}
                type="button"
                onClick={() => handleSelectQuickUser(user)}
                className={`rounded-lg px-2.5 py-1 font-mono text-xs font-medium transition ${
                  isActive
                    ? 'bg-slate-900 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-indigo-50 hover:text-indigo-700'
                }`}
              >
                {user}
              </button>
            );
          })}
        </div>
      </div>

      {/* Simulated Client Storefront: NovaShop */}
      <div
        className={`overflow-hidden rounded-3xl border shadow-lg transition-colors duration-300 ${
          isDarkMode
            ? 'border-slate-800 bg-slate-950 text-slate-100'
            : 'border-slate-200 bg-white text-slate-900'
        }`}
      >
        {/* BLACK_FRIDAY_BANNER Feature */}
        {hasBlackFriday && (
          <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 px-5 py-3 text-white">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-black/25 px-2.5 py-0.5 text-[11px] font-bold tracking-wide uppercase">
                  <Tag className="h-3 w-3" />
                  Black Friday
                </span>
                <p className="text-xs font-semibold sm:text-sm">
                  30% de descuento directo en toda la tienda + 15% extra con cupón
                </p>
              </div>

              <button
                type="button"
                onClick={() => setCouponApplied(true)}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                  couponApplied
                    ? 'bg-emerald-950/60 text-emerald-100'
                    : 'bg-white text-rose-600 shadow-sm hover:bg-rose-50'
                }`}
              >
                {couponApplied ? (
                  <>
                    <Check className="h-3.5 w-3.5" />
                    Cupón BLACK50 aplicado (-15%)
                  </>
                ) : (
                  <>Aplicar cupón BLACK50</>
                )}
              </button>
            </div>
          </div>
        )}

        {/* Store Navbar */}
        <div
          className={`flex flex-wrap items-center justify-between gap-4 border-b px-6 py-4 ${
            isDarkMode ? 'border-slate-800 bg-slate-900/70' : 'border-slate-100 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-sm font-black text-white shadow-sm">
              N
            </div>
            <div>
              <span className="text-base font-bold tracking-tight">NovaShop</span>
              <p
                className={`text-[11px] ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Tecnología para estudio y productividad
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${
                isDarkMode
                  ? 'bg-slate-800 text-indigo-300'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {isDarkMode ? (
                <>
                  <Moon className="h-3.5 w-3.5" />
                  Modo Oscuro
                </>
              ) : (
                <>
                  <Sun className="h-3.5 w-3.5" />
                  Modo Claro
                </>
              )}
            </div>

            <div
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${
                isDarkMode
                  ? 'border-slate-700 bg-slate-900 text-slate-200'
                  : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <ShoppingBag className="h-3.5 w-3.5 text-indigo-500" />
              <span>{totalItems}</span>
            </div>

            <div
              className={`hidden items-center gap-1.5 rounded-full px-3 py-1 text-xs sm:inline-flex ${
                isDarkMode
                  ? 'bg-slate-800 text-slate-300'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              <User className="h-3.5 w-3.5" />
              <span className="font-mono">{activeUser}</span>
            </div>
          </div>
        </div>

        {/* Custom Enabled Flags Cards */}
        {activeCustomFlags.length > 0 && (
          <div
            className={`border-b px-6 py-4 ${
              isDarkMode
                ? 'border-slate-800 bg-slate-900/40'
                : 'border-slate-100 bg-indigo-50/40'
            }`}
          >
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {activeCustomFlags.map((flag) => (
                <div
                  key={flag.key}
                  className={`flex items-start gap-3 rounded-2xl border p-4 transition ${
                    isDarkMode
                      ? 'border-indigo-500/30 bg-slate-900 text-slate-100'
                      : 'border-indigo-200/80 bg-white text-slate-900 shadow-2xs'
                  }`}
                >
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600/15 text-indigo-500">
                    <Sparkles className="h-4.5 w-4.5" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm font-bold">{flag.key}</p>
                    {flag.description && (
                      <p
                        className={`mt-0.5 text-xs leading-relaxed ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        {flag.description}
                      </p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Store Body */}
        <div className="grid grid-cols-1 gap-6 p-6 lg:grid-cols-12">
          {/* Left: Product Catalog + Optional AI Assistant */}
          <div className="space-y-6 lg:col-span-7">
            <div>
              <h2 className="text-lg font-bold">Destacados de la semana</h2>
              <p
                className={`text-xs ${
                  isDarkMode ? 'text-slate-400' : 'text-slate-500'
                }`}
              >
                Selecciona artículos para probar el proceso de compra en tiempo real.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {CATALOG.map((product) => {
                const Icon = product.icon;
                const qty = cart[product.id] ?? 0;
                const salePrice = Math.round(product.price * 0.7);

                return (
                  <article
                    key={product.id}
                    className={`flex flex-col justify-between overflow-hidden rounded-2xl border transition ${
                      isDarkMode
                        ? 'border-slate-800 bg-slate-900 hover:border-slate-700'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                    }`}
                  >
                    <div>
                      <div
                        className={`relative flex h-32 items-center justify-center bg-gradient-to-br ${
                          isDarkMode ? product.accentDark : product.accentLight
                        }`}
                      >
                        <Icon className="h-12 w-12 stroke-[1.6]" />
                        {hasBlackFriday && (
                          <span className="absolute top-3 left-3 rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm">
                            -30%
                          </span>
                        )}
                        <span
                          className={`absolute top-3 right-3 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                            isDarkMode
                              ? 'bg-slate-950/70 text-amber-300'
                              : 'bg-white/90 text-slate-700'
                          }`}
                        >
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {product.rating}
                        </span>
                      </div>

                      <div className="p-4">
                        <span
                          className={`text-[11px] font-semibold tracking-wide uppercase ${
                            isDarkMode ? 'text-indigo-400' : 'text-indigo-600'
                          }`}
                        >
                          {product.category}
                        </span>
                        <h3 className="mt-0.5 text-sm font-bold">{product.name}</h3>
                        <p
                          className={`mt-1 text-xs leading-relaxed ${
                            isDarkMode ? 'text-slate-400' : 'text-slate-500'
                          }`}
                        >
                          {product.description}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`flex items-center justify-between border-t px-4 py-3 ${
                        isDarkMode ? 'border-slate-800' : 'border-slate-100'
                      }`}
                    >
                      <div className="flex items-baseline gap-2">
                        <span className="font-mono text-base font-bold">
                          ${hasBlackFriday ? salePrice : product.price}
                        </span>
                        {hasBlackFriday && (
                          <span className="font-mono text-xs text-slate-400 line-through">
                            ${product.price}
                          </span>
                        )}
                      </div>

                      {qty > 0 ? (
                        <div
                          className={`inline-flex items-center gap-1 rounded-xl border p-1 ${
                            isDarkMode
                              ? 'border-slate-700 bg-slate-950'
                              : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, -1)}
                            className="rounded-lg p-1 hover:bg-indigo-500/20"
                            aria-label="Restar unidad"
                          >
                            <Minus className="h-3.5 w-3.5" />
                          </button>
                          <span className="min-w-5 text-center font-mono text-xs font-bold">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(product.id, 1)}
                            className="rounded-lg p-1 hover:bg-indigo-500/20"
                            aria-label="Sumar unidad"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => updateQuantity(product.id, 1)}
                          className="inline-flex items-center gap-1 rounded-xl bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          Añadir
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {/* BETA_AI_ASSISTANT Feature */}
            {hasAiAssistant && (
              <div
                className={`overflow-hidden rounded-2xl border ${
                  isDarkMode
                    ? 'border-violet-500/30 bg-gradient-to-b from-violet-950/40 to-slate-900'
                    : 'border-violet-200 bg-gradient-to-b from-violet-50/70 to-white'
                }`}
              >
                <div
                  className={`flex items-center justify-between border-b px-4 py-3 ${
                    isDarkMode ? 'border-violet-500/20' : 'border-violet-100'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-600 text-white shadow-sm">
                      <Bot className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <p className="text-sm font-bold">Nova AI — Asistente de Compras</p>
                        <span className="inline-flex items-center gap-0.5 rounded-full bg-violet-600/15 px-2 py-0.5 text-[10px] font-bold text-violet-500">
                          <Sparkles className="h-2.5 w-2.5" />
                          BETA
                        </span>
                      </div>
                      <p
                        className={`text-[11px] ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        Recomendaciones personalizadas en tiempo real
                      </p>
                    </div>
                  </div>
                </div>

                {/* Chat messages */}
                <div className="max-h-52 space-y-2.5 overflow-y-auto p-4">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.sender === 'user' ? 'justify-end' : 'justify-start'
                      }`}
                    >
                      <div
                        className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed ${
                          msg.sender === 'user'
                            ? 'bg-violet-600 text-white'
                            : isDarkMode
                              ? 'bg-slate-800 text-slate-200'
                              : 'border border-violet-100 bg-white text-slate-700'
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Quick prompts & message box */}
                <div
                  className={`space-y-2.5 border-t p-3.5 ${
                    isDarkMode ? 'border-violet-500/20' : 'border-violet-100'
                  }`}
                >
                  <div className="flex flex-wrap gap-1.5">
                    {AI_QUICK_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => sendChatMessage(prompt)}
                        className={`rounded-full border px-2.5 py-1 text-[11px] font-medium transition ${
                          isDarkMode
                            ? 'border-violet-500/30 bg-slate-900 text-violet-300 hover:bg-violet-950'
                            : 'border-violet-200 bg-white text-violet-700 hover:bg-violet-50'
                        }`}
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>

                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      sendChatMessage(chatInput);
                    }}
                    className="flex gap-2"
                  >
                    <input
                      type="text"
                      value={chatInput}
                      onChange={(e) => setChatInput(e.target.value)}
                      placeholder="Pregúntale a Nova AI sobre cualquier producto..."
                      className={`w-full rounded-xl border px-3 py-2 text-xs focus:ring-2 focus:ring-violet-500/30 focus:outline-none ${
                        isDarkMode
                          ? 'border-slate-700 bg-slate-950 text-slate-100 placeholder:text-slate-500'
                          : 'border-slate-200 bg-white text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center justify-center rounded-xl bg-violet-600 px-3.5 py-2 text-white transition hover:bg-violet-700"
                      aria-label="Enviar mensaje"
                    >
                      <Send className="h-3.5 w-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            )}
          </div>

          {/* Right: Cart & Checkout (Switches cleanly between Classic 3-Step and Express 1-Click) */}
          <aside className="lg:col-span-5">
            <div
              className={`rounded-2xl border p-5 ${
                isDarkMode
                  ? 'border-slate-800 bg-slate-900'
                  : 'border-slate-200 bg-slate-50/70'
              }`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold">Tu Carrito</h2>
                {hasExpressCheckout && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-600/15 px-2.5 py-0.5 text-[11px] font-bold text-indigo-500">
                    <Zap className="h-3 w-3 fill-current" />
                    Express 1-Click
                  </span>
                )}
              </div>

              {/* Cart Items List */}
              {cartItems.length === 0 ? (
                <div
                  className={`mt-4 rounded-xl border border-dashed p-6 text-center text-xs ${
                    isDarkMode
                      ? 'border-slate-700 text-slate-400'
                      : 'border-slate-300 text-slate-500'
                  }`}
                >
                  Tu carrito está vacío. Añade algún producto del catálogo para probar el checkout.
                </div>
              ) : (
                <>
                  <div className="mt-4 space-y-2.5">
                    {cartItems.map(({ product, unitPrice, quantity, lineTotal }) => (
                      <div
                        key={product.id}
                        className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-xs ${
                          isDarkMode
                            ? 'border-slate-800 bg-slate-950/70'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold">{product.name}</p>
                          <p className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                            {quantity} × ${unitPrice}
                          </p>
                        </div>
                        <span className="font-mono font-bold">${lineTotal}</span>
                      </div>
                    ))}
                  </div>

                  {/* Totals */}
                  <div
                    className={`mt-4 space-y-1.5 border-t pt-3.5 text-xs ${
                      isDarkMode ? 'border-slate-800' : 'border-slate-200'
                    }`}
                  >
                    <div className="flex justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                        Subtotal
                      </span>
                      <span className="font-mono font-medium">${subtotal}</span>
                    </div>
                    {couponDiscount > 0 && (
                      <div className="flex justify-between text-emerald-500">
                        <span>Cupón BLACK50 (-15%)</span>
                        <span className="font-mono font-semibold">-${couponDiscount}</span>
                      </div>
                    )}
                    <div className="flex justify-between">
                      <span className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                        Envío
                      </span>
                      <span className="font-semibold text-emerald-500">Gratis</span>
                    </div>
                    <div className="flex justify-between pt-1.5 text-sm font-bold">
                      <span>Total</span>
                      <span className="font-mono">${finalTotal}</span>
                    </div>
                  </div>

                  {/* Order Confirmation State */}
                  {orderCompleted ? (
                    <div
                      className={`mt-5 rounded-2xl border p-4 text-center ${
                        isDarkMode
                          ? 'border-emerald-500/30 bg-emerald-950/40 text-emerald-200'
                          : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      }`}
                    >
                      <CheckCircle2 className="mx-auto h-8 w-8 text-emerald-500" />
                      <p className="mt-2 text-sm font-bold">¡Pedido confirmado!</p>
                      <p className="mt-1 text-xs opacity-85">
                        Enviaremos el recibo de ${finalTotal} a la cuenta{' '}
                        <span className="font-mono font-semibold">{activeUser}</span>.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setOrderCompleted(false);
                          setClassicStep(1);
                        }}
                        className="mt-3 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700"
                      >
                        Hacer otro pedido
                      </button>
                    </div>
                  ) : hasExpressCheckout ? (
                    /* NEW_CHECKOUT_UI = true: Streamlined 1-Click Express Checkout */
                    <div className="mt-5 space-y-3">
                      <div
                        className={`space-y-2.5 rounded-xl border p-3.5 text-xs ${
                          isDarkMode
                            ? 'border-indigo-500/30 bg-indigo-950/25'
                            : 'border-indigo-200 bg-indigo-50/60'
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <CreditCard className="h-4 w-4 text-indigo-500" />
                          <div>
                            <p className="font-semibold">Visa terminada en •••• 4242</p>
                            <p className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                              Método de pago predeterminado
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          <MapPin className="h-4 w-4 text-indigo-500" />
                          <div>
                            <p className="font-semibold">Campus Central, Edificio B</p>
                            <p className={isDarkMode ? 'text-slate-400' : 'text-slate-500'}>
                              Entrega prioritaria mañana antes de las 14:00
                            </p>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => setOrderCompleted(true)}
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-violet-600 px-4 py-3 text-sm font-bold text-white shadow-md transition hover:from-indigo-500 hover:to-violet-500"
                      >
                        <Zap className="h-4 w-4 fill-current" />
                        Pagar ${finalTotal} en 1 clic
                      </button>

                      <p
                        className={`flex items-center justify-center gap-1.5 text-[11px] ${
                          isDarkMode ? 'text-slate-400' : 'text-slate-500'
                        }`}
                      >
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                        Compra protegida y cancelación gratuita
                      </p>
                    </div>
                  ) : (
                    /* NEW_CHECKOUT_UI = false: Traditional 3-Step Checkout Wizard */
                    <div className="mt-5 space-y-3.5">
                      <div className="grid grid-cols-3 gap-1.5 text-center text-[11px] font-semibold">
                        {[
                          { step: 1 as const, label: '1. Datos' },
                          { step: 2 as const, label: '2. Envío' },
                          { step: 3 as const, label: '3. Pago' },
                        ].map((item) => (
                          <div
                            key={item.step}
                            className={`rounded-lg py-1.5 ${
                              classicStep === item.step
                                ? 'bg-indigo-600 text-white'
                                : classicStep > item.step
                                  ? 'bg-emerald-500/15 text-emerald-600'
                                  : isDarkMode
                                    ? 'bg-slate-800 text-slate-400'
                                    : 'bg-slate-200/70 text-slate-500'
                            }`}
                          >
                            {item.label}
                          </div>
                        ))}
                      </div>

                      <div
                        className={`space-y-2.5 rounded-xl border p-3.5 text-xs ${
                          isDarkMode
                            ? 'border-slate-800 bg-slate-950/60'
                            : 'border-slate-200 bg-white'
                        }`}
                      >
                        {classicStep === 1 && (
                          <>
                            <p className="font-semibold">Datos de entrega</p>
                            <input
                              type="text"
                              defaultValue={activeUser}
                              placeholder="Nombre completo"
                              className={`w-full rounded-lg border px-3 py-2 text-xs ${
                                isDarkMode
                                  ? 'border-slate-700 bg-slate-900 text-slate-100'
                                  : 'border-slate-200 bg-slate-50 text-slate-800'
                              }`}
                            />
                            <input
                              type="text"
                              defaultValue="Av. Universitaria 120"
                              placeholder="Dirección"
                              className={`w-full rounded-lg border px-3 py-2 text-xs ${
                                isDarkMode
                                  ? 'border-slate-700 bg-slate-900 text-slate-100'
                                  : 'border-slate-200 bg-slate-50 text-slate-800'
                              }`}
                            />
                          </>
                        )}

                        {classicStep === 2 && (
                          <div className="space-y-2">
                            <p className="font-semibold">Selecciona el envío</p>
                            <label
                              className={`flex items-center justify-between rounded-lg border p-2.5 ${
                                isDarkMode ? 'border-indigo-500/40' : 'border-indigo-200 bg-indigo-50/40'
                              }`}
                            >
                              <span className="flex items-center gap-2 font-medium">
                                <Truck className="h-4 w-4 text-indigo-500" />
                                Envío estándar (3–5 días)
                              </span>
                              <span className="font-semibold text-emerald-500">Gratis</span>
                            </label>
                          </div>
                        )}

                        {classicStep === 3 && (
                          <div className="space-y-2">
                            <p className="font-semibold">Detalles de tarjeta</p>
                            <input
                              type="text"
                              defaultValue="4532 •••• •••• 1094"
                              className={`w-full rounded-lg border px-3 py-2 font-mono text-xs ${
                                isDarkMode
                                  ? 'border-slate-700 bg-slate-900 text-slate-100'
                                  : 'border-slate-200 bg-slate-50 text-slate-800'
                              }`}
                            />
                          </div>
                        )}
                      </div>

                      <div className="flex gap-2">
                        {classicStep > 1 && (
                          <button
                            type="button"
                            onClick={() =>
                              setClassicStep((prev) => (prev === 3 ? 2 : 1))
                            }
                            className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
                              isDarkMode
                                ? 'border-slate-700 text-slate-300 hover:bg-slate-800'
                                : 'border-slate-300 text-slate-700 hover:bg-slate-100'
                            }`}
                          >
                            Atrás
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            if (classicStep < 3) {
                              setClassicStep((prev) => (prev === 1 ? 2 : 3));
                            } else {
                              setOrderCompleted(true);
                            }
                          }}
                          className="w-full rounded-xl bg-slate-800 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-slate-700"
                        >
                          {classicStep < 3
                            ? `Continuar al paso ${classicStep + 1} de 3`
                            : `Confirmar y pagar $${finalTotal}`}
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
