import React, { useEffect, useState } from 'react';
import { CheckCircle2, AlertCircle, MessageCircle } from 'lucide-react';
import { PublicAthletesSection } from '../components/PublicAthletesSection';

interface RegistrationResult {
  code: string;
  fullName: string;
  modality: string;
  category: string;
  shirtSize: string;
  amount: number;
  status: string;
}

const DEADLINE = new Date('2026-12-25T23:59:59-05:00').getTime();

function useCountdown(targetTime: number) {
  const [timeLeft, setTimeLeft] = useState(() => Math.max(0, targetTime - Date.now()));

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(Math.max(0, targetTime - Date.now()));
    }, 1000);
    return () => clearInterval(timer);
  }, [targetTime]);

  const days = Math.floor(timeLeft / (1000 * 60 * 60 * 24));
  const hours = Math.floor((timeLeft / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((timeLeft / (1000 * 60)) % 60);
  const seconds = Math.floor((timeLeft / 1000) % 60);

  return { days, hours, minutes, seconds, expired: timeLeft === 0 };
}

export default function LandingPage() {
  const countdown = useCountdown(DEADLINE);

  const [fullName, setFullName] = useState('');
  const [documentId, setDocumentId] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState<'Hombres' | 'Mujeres'>('Hombres');
  const [modality, setModality] = useState<'100x100m' | '50x100m'>('100x100m');
  const [shirtSize, setShirtSize] = useState<'XS' | 'S' | 'M' | 'L' | 'XL'>('M');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<RegistrationResult | null>(null);

  const amount = modality === '100x100m' ? 15 : 10;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!acceptedTerms) {
      setError('Debes aceptar la declaración de condiciones físicas para participar.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/registrations', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: fullName.trim(),
          documentId: documentId.trim(),
          phone: phone.trim(),
          email: email.trim(),
          category,
          modality,
          shirtSize,
          acceptedTerms: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Ocurrió un error al procesar tu inscripción.');
        return;
      }

      setResult(data.registration);
    } catch {
      setError('Error de conexión con el servidor. Intenta nuevamente.');
    } finally {
      setSubmitting(false);
    }
  };

  const buildWhatsAppUrl = (reg: RegistrationResult) => {
    const text = `¡Hola! Acabo de inscribirme al *100×100 The Endurance Challenge* 🏊‍♂️🔥%0A%0A*Código:* ${reg.code}%0A*Nombre:* ${reg.fullName}%0A*Modalidad:* ${reg.modality} ($${reg.amount})%0A*Categoría:* ${reg.category}%0A*Talla Camiseta:* ${reg.shirtSize}%0A%0AQuedo atento para coordinar y aprobar mi pago.`;
    return `https://wa.me/593981662925?text=${text}`;
  };

  return (
    <div
      className="flex min-h-screen flex-col bg-[#F4F6F9] text-[#18171A]"
      style={{ fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif" }}
    >
      {/* Zero-Scroll Split Workspace with Dynamic Black & White Moving Background */}
      <main className="bg-bw-dynamic relative flex-1 overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-black/45" />
        <div className="relative mx-auto grid max-w-7xl lg:grid-cols-12">
          {/* Left Column */}
          <div className="animate-fade-up flex flex-col justify-between border-b border-white/10 p-5 sm:p-8 lg:col-span-7 lg:border-b-0 lg:border-r">
            <div>
              <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#00C2FF]">
                00 / CONVOCATORIA OFICIAL · EDICIÓN FIN DE AÑO 2026
              </span>

              <h1
                className="mt-3 text-4xl font-extrabold uppercase leading-[0.95] tracking-[-0.03em] sm:text-5xl lg:text-[3.25rem]"
                style={{ fontFamily: "'Syne', sans-serif" }}
              >
                <span className="text-white">100×100 THE </span>
                <span className="bg-gradient-to-r from-[#00C2FF] to-[#38BDF8] bg-clip-text text-transparent">
                  ENDURANCE
                </span>{' '}
                <span className="text-slate-300">CHALLENGE</span>
              </h1>

              {/* Single Editorial Photo with Interactive Hover Zoom */}
              <div className="animate-fade-up-delay-2 mt-5">
                <div className="group relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-white/60 bg-[#E5E1DD] shadow-2xl shadow-[#0066FF]/15 transition-all duration-500 hover:shadow-[#0066FF]/25">
                  <img
                    src="/images/nadadora-de-frente-modo-competencia.webp"
                    alt="100x100 The Endurance Challenge"
                    className="h-full w-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#18171A]/75 via-transparent to-transparent opacity-90" />
                  <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                    <div>
                      <span className="block font-mono text-[9px] uppercase tracking-[0.2em] text-[#00C2FF]">
                        EDICIÓN FIN DE AÑO · 25 DIC 2026
                      </span>
                      <span className="text-sm font-bold tracking-wide">
                        Piscina Olímpica · 10.000m / 5.000m
                      </span>
                    </div>
                    <span className="rounded-md bg-[#0066FF] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-white">
                      En Vivo
                    </span>
                  </div>
                </div>
              </div>

              {/* Simple, Direct Modalities + Included Benefits */}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setModality('100x100m')}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    modality === '100x100m'
                      ? 'border-[1.5px] border-[#18171A] bg-white'
                      : 'border-[#DCD6D0] bg-[#F7F5F2] hover:border-[#8C827D]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#18171A]">100 × 100 m</span>
                    <span
                      className={`text-lg font-semibold tabular-nums ${
                        modality === '100x100m' ? 'text-[#0066FF]' : 'text-[#18171A]'
                      }`}
                    >
                      $15
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6E6560]">10.000 m · Reto de Resistencia</p>
                </button>

                <button
                  type="button"
                  onClick={() => setModality('50x100m')}
                  className={`rounded-lg border p-3.5 text-left transition-colors ${
                    modality === '50x100m'
                      ? 'border-[1.5px] border-[#18171A] bg-white'
                      : 'border-[#DCD6D0] bg-[#F7F5F2] hover:border-[#8C827D]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-[#18171A]">50 × 100 m</span>
                    <span
                      className={`text-lg font-semibold tabular-nums ${
                        modality === '50x100m' ? 'text-[#0066FF]' : 'text-[#18171A]'
                      }`}
                    >
                      $10
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-[#6E6560]">5.000 m · Reto Intermedio</p>
                </button>
              </div>

              <div className="mt-3 rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-xs text-slate-200 backdrop-blur-sm">
                <strong className="font-semibold text-white">Incluye:</strong> Camiseta oficial,
                hidratación en carril, snacks energéticos, medalla finisher, trofeos por categoría y
                sorpresas.
              </div>
            </div>

            {/* Organizers WhatsApp Bar */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3.5 font-mono text-[10px] uppercase tracking-wider text-slate-300">
              <span>Categorías: Hombres &amp; Mujeres</span>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-slate-400">Organizadores:</span>
                <a
                  href="https://wa.me/593981662925"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 font-semibold text-white transition-colors hover:border-[#00C2FF] hover:bg-white/20"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#00C2FF]" strokeWidth={1.75} />
                  0981662925
                </a>
                <a
                  href="https://wa.me/593968343294"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/20 bg-white/10 px-2.5 py-1 font-semibold text-white transition-colors hover:border-[#00C2FF] hover:bg-white/20"
                >
                  <MessageCircle className="h-3.5 w-3.5 text-[#00C2FF]" strokeWidth={1.75} />
                  0968343294
                </a>
              </div>
            </div>
          </div>

          {/* Right Column: Registration Sheet */}
          <div id="inscripcion" className="p-5 sm:p-8 lg:col-span-5">
            {result ? (
              <div className="rounded-lg border border-[#DCD6D0] bg-[#F7F5F2] p-6">
                <div className="flex items-center justify-between border-b border-[#E4DFDA] pb-3">
                  <span className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#8C827D]">
                    CREDENCIAL DE ATLETA
                  </span>
                  <span className="inline-flex items-center gap-1 font-mono text-[10px] uppercase tracking-wider text-[#18171A]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#0066FF]" strokeWidth={1.75} />
                    PENDIENTE
                  </span>
                </div>

                <div className="my-5 rounded-lg border border-[#DCD6D0] bg-[#ECE9E6] p-5 text-center">
                  <span className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8C827D]">
                    Código Único
                  </span>
                  <div className="mt-1 text-3xl font-semibold tracking-wider text-[#0066FF]">
                    {result.code}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2 border-t border-[#DCD6D0] pt-3 text-left text-xs text-[#6E6560]">
                    <div>
                      <span className="block font-mono text-[9px] uppercase text-[#8C827D]">
                        Atleta
                      </span>
                      <strong className="font-semibold text-[#18171A]">{result.fullName}</strong>
                    </div>
                    <div>
                      <span className="block font-mono text-[9px] uppercase text-[#8C827D]">
                        Modalidad
                      </span>
                      <strong className="font-semibold text-[#18171A]">
                        {result.modality} (${result.amount})
                      </strong>
                    </div>
                    <div>
                      <span className="block font-mono text-[9px] uppercase text-[#8C827D]">
                        Categoría
                      </span>
                      <strong className="font-semibold text-[#18171A]">{result.category}</strong>
                    </div>
                    <div>
                      <span className="block font-mono text-[9px] uppercase text-[#8C827D]">
                        Talla
                      </span>
                      <strong className="font-semibold text-[#18171A]">{result.shirtSize}</strong>
                    </div>
                  </div>
                </div>

                <a
                  href={buildWhatsAppUrl(result)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0066FF] px-4 py-3 text-xs font-semibold uppercase tracking-[0.16em] text-white transition-colors hover:bg-[#0052CC]"
                >
                  <MessageCircle className="h-4 w-4" strokeWidth={1.75} />
                  Coordinar pago por WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setFullName('');
                    setDocumentId('');
                    setPhone('');
                    setEmail('');
                    setAcceptedTerms(false);
                  }}
                  className="mt-3 block w-full text-center text-xs text-[#6E6560] underline hover:text-[#18171A]"
                >
                  Registrar otro participante
                </button>
              </div>
            ) : (
              <div className="animate-fade-up-delay-1 rounded-2xl border border-white/80 bg-white/95 p-5 shadow-2xl shadow-slate-900/10 backdrop-blur-sm sm:p-6">
                {/* Status Badge */}
                <div className="mb-3 inline-flex items-center gap-2 rounded-lg border border-[#E4DFDA] bg-white px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.16em] text-[#6E6560]">
                  <span className="relative flex h-2 w-2">
                    <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
                  </span>
                  CUPOS ABIERTOS · CIERRE 25 DIC
                </div>

                <div className="mb-4 flex items-end justify-between border-b border-[#E4DFDA] pb-3">
                  <div>
                    <h2
                      className="text-2xl font-bold uppercase tracking-tight text-[#18171A]"
                      style={{ fontFamily: "'Syne', sans-serif" }}
                    >
                      Registro de Atleta
                    </h2>
                  </div>
                  <div className="text-right">
                    <span className="block font-mono text-[9px] uppercase tracking-[0.18em] text-[#8C827D]">
                      VALOR
                    </span>
                    <span className="text-2xl font-semibold tabular-nums text-[#0066FF]">
                      ${amount}
                    </span>
                  </div>
                </div>

                {error && (
                  <div className="mb-3 flex items-start gap-2 rounded-lg border border-[#18171A] bg-white p-2.5 text-xs text-[#18171A]">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#0066FF]" strokeWidth={1.75} />
                    <span>{error}</span>
                  </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-3.5">
                  <div>
                    <span className="mb-2 block font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8C827D]">
                      DATOS PERSONALES
                    </span>
                    <div className="space-y-3">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E6560]">
                          Nombres y Apellidos *
                        </label>
                        <input
                          type="text"
                          required
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          placeholder="Ej. Carlos Andrés Mendoza"
                          className="h-11 w-full rounded-lg border border-[#D6D0CA] bg-white px-3.5 text-sm text-[#18171A] placeholder-[#9A908C] focus:border-[#18171A] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                        />
                      </div>

                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E6560]">
                            Cédula / Documento *
                          </label>
                          <input
                            type="text"
                            required
                            value={documentId}
                            onChange={(e) => setDocumentId(e.target.value)}
                            placeholder="0912345678"
                            className="h-11 w-full rounded-lg border border-[#D6D0CA] bg-white px-3.5 text-sm text-[#18171A] placeholder-[#9A908C] focus:border-[#18171A] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                          />
                        </div>
                        <div>
                          <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E6560]">
                            Teléfono / WhatsApp *
                          </label>
                          <input
                            type="tel"
                            required
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            placeholder="0981662925"
                            className="h-11 w-full rounded-lg border border-[#D6D0CA] bg-white px-3.5 text-sm text-[#18171A] placeholder-[#9A908C] focus:border-[#18171A] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E6560]">
                          Correo Electrónico (Opcional)
                        </label>
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="correo@ejemplo.com"
                          className="h-11 w-full rounded-lg border border-[#D6D0CA] bg-white px-3.5 text-sm text-[#18171A] placeholder-[#9A908C] focus:border-[#18171A] focus:outline-none focus:ring-2 focus:ring-[#0066FF]/15"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#E4DFDA] pt-3.5">
                    <span className="mb-2 block font-mono text-[9px] font-semibold uppercase tracking-[0.18em] text-[#8C827D]">
                      CONFIGURACIÓN DE CARRERA
                    </span>

                    <div className="grid gap-3 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E6560]">
                          Modalidad *
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          <button
                            type="button"
                            onClick={() => setModality('100x100m')}
                            className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                              modality === '100x100m'
                                ? 'border-[#18171A] bg-[#18171A] text-white'
                                : 'border-[#D6D0CA] bg-white text-[#5C5450] hover:border-[#8C827D]'
                            }`}
                          >
                            100×100 ($15)
                          </button>
                          <button
                            type="button"
                            onClick={() => setModality('50x100m')}
                            className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                              modality === '50x100m'
                                ? 'border-[#18171A] bg-[#18171A] text-white'
                                : 'border-[#D6D0CA] bg-white text-[#5C5450] hover:border-[#8C827D]'
                            }`}
                          >
                            50×100 ($10)
                          </button>
                        </div>
                      </div>

                      <div>
                        <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E6560]">
                          Categoría *
                        </label>
                        <div className="grid grid-cols-2 gap-1.5">
                          {(['Hombres', 'Mujeres'] as const).map((cat) => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setCategory(cat)}
                              className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                                category === cat
                                  ? 'border-[#18171A] bg-[#18171A] text-white'
                                  : 'border-[#D6D0CA] bg-white text-[#5C5450] hover:border-[#8C827D]'
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="mt-3">
                      <label className="mb-1 block font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E6560]">
                        Talla de Camiseta *
                      </label>
                      <div className="grid grid-cols-5 gap-1.5">
                        {(['XS', 'S', 'M', 'L', 'XL'] as const).map((size) => (
                          <button
                            key={size}
                            type="button"
                            onClick={() => setShirtSize(size)}
                            className={`rounded-lg border py-2 text-xs font-semibold transition-colors ${
                              shirtSize === size
                                ? 'border-[#18171A] bg-[#18171A] text-white'
                                : 'border-[#D6D0CA] bg-white text-[#5C5450] hover:border-[#8C827D]'
                            }`}
                          >
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-[#E4DFDA] bg-white p-2.5 text-[11px] leading-snug text-[#6E6560]">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 accent-[#18171A]"
                    />
                    <span>
                      Declaro estar en condiciones físicas óptimas para realizar este reto y acepto
                      los términos del evento.
                    </span>
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-shimmer flex w-full items-center justify-center rounded-lg bg-[#0066FF] py-3.5 text-xs font-semibold uppercase tracking-[0.16em] text-white shadow-lg shadow-[#0066FF]/25 transition-all duration-300 hover:-translate-y-0.5 hover:bg-[#0052CC] disabled:opacity-50"
                  >
                    {submitting ? 'Registrando...' : 'CONFIRMAR INSCRIPCIÓN'}
                  </button>

                  <p className="text-center font-mono text-[10px] text-[#8C827D]">
                    Sin pago en línea · Coordinación directa vía WhatsApp tras el registro
                  </p>
                </form>
              </div>
            )}
          </div>
        </div>

        {/* Bottom Aesthetic Countdown Bar */}
        {!countdown.expired && (
          <div className="relative mx-auto max-w-7xl px-5 pb-6 sm:px-8">
            <div className="animate-fade-up-delay-2 flex flex-col items-center justify-between gap-4 rounded-2xl border border-white/80 bg-white/90 px-6 py-4 shadow-xl shadow-[#0066FF]/10 backdrop-blur-md sm:flex-row">
              <div>
                <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#0066FF]">
                  CUENTA REGRESIVA OFICIAL
                </span>
                <span className="text-sm font-bold text-[#18171A]">
                  Cierre de inscripciones · 25 de Diciembre 2026
                </span>
              </div>

              <div className="grid w-full grid-cols-4 gap-2.5 sm:w-auto">
                {[
                  { label: 'DÍAS', value: countdown.days, accent: false },
                  { label: 'HORAS', value: countdown.hours, accent: false },
                  { label: 'MIN', value: countdown.minutes, accent: false },
                  { label: 'SEG', value: countdown.seconds, accent: true },
                ].map((item) => (
                  <div
                    key={item.label}
                    className={`min-w-[68px] rounded-xl border px-3 py-2 text-center shadow-sm transition-all duration-300 hover:-translate-y-0.5 ${
                      item.accent
                        ? 'border-[#0066FF]/40 bg-[#0066FF]/5 shadow-[#0066FF]/15'
                        : 'border-[#E4DFDA] bg-[#F7F5F2]'
                    }`}
                  >
                    <div
                      className={`text-xl font-bold tabular-nums sm:text-2xl ${
                        item.accent ? 'text-[#0066FF]' : 'text-[#18171A]'
                      }`}
                    >
                      {String(item.value).padStart(2, '0')}
                    </div>
                    <div className="font-mono text-[9px] tracking-[0.18em] text-[#8C827D]">
                      {item.label}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        <PublicAthletesSection />
      </main>
    </div>
  );
}
