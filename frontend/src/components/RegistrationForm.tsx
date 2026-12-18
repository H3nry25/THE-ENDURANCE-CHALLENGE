import React, { useState } from 'react';
import { validateEcuadorianId, validateEcuadorianPhone } from '../utils/validation';

export type ModalityId = '100x100' | '50x100';
export type CategoryId = 'Hombres' | 'Mujeres';
export type ShirtSize = 'XS' | 'S' | 'M' | 'L' | 'XL';

export interface RegistrationPayload {
  fullName: string;
  cedula: string;
  phone: string;
  email: string;
  modalidades: ModalityId[];
  category: CategoryId;
  shirtSize: ShirtSize;
  totalUsd: number;
  acceptedTerms: boolean;
  serverMessage?: string;
}

const MODALITIES: Record<
  ModalityId,
  { title: string; distance: string; subtitle: string; price: number }
> = {
  '100x100': {
    title: '100×100 m',
    distance: '10.000 m',
    subtitle: 'Reto de Resistencia',
    price: 15,
  },
  '50x100': {
    title: '50×100 m',
    distance: '5.000 m',
    subtitle: 'Reto Intermedio',
    price: 10,
  },
};

const SHIRT_SIZES: ShirtSize[] = ['XS', 'S', 'M', 'L', 'XL'];

/**
 * Envía la inscripción al backend Express + PostgreSQL.
 */
async function submitRegistration(
  payload: RegistrationPayload
): Promise<{ message: string; modalidades: ModalityId[]; total: number }> {
  const res = await fetch('/api/inscripciones', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      nombres: payload.fullName,
      cedula: payload.cedula,
      telefono: payload.phone,
      correo: payload.email,
      modalidades: payload.modalidades,
      categoria: payload.category,
      talla: payload.shirtSize,
      acceptedTerms: payload.acceptedTerms,
    }),
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'No se pudo completar la inscripción. Intenta de nuevo.');
  }
  return data;
}

interface FloatingInputProps {
  id: string;
  label: string;
  value: string;
  onChange: (val: string) => void;
  onBlur?: () => void;
  error?: string;
  shake?: boolean;
  type?: string;
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number;
  required?: boolean;
  autoComplete?: string;
}

const FloatingInput: React.FC<FloatingInputProps> = ({
  id,
  label,
  value,
  onChange,
  onBlur,
  error,
  shake,
  type = 'text',
  inputMode,
  maxLength,
  required,
  autoComplete,
}) => {
  const hasValue = value.trim().length > 0;

  return (
    <div className={shake ? 'animate-shake' : ''}>
      <div className="relative group">
        <input
          id={id}
          type={type}
          inputMode={inputMode}
          maxLength={maxLength}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          required={required}
          autoComplete={autoComplete}
          placeholder=" "
          aria-invalid={Boolean(error)}
          aria-describedby={error ? `${id}-error` : undefined}
          className={`peer w-full bg-[#020617]/80 border px-4 pt-6 pb-2.5 text-base text-white outline-none transition-colors ${
            error
              ? 'border-rose-500/80 focus:border-rose-400'
              : 'border-slate-700/80 focus:border-[#00C2FF] focus:shadow-[0_0_18px_rgba(0,194,255,0.2)]'
          }`}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-4 transition-all duration-200 ${
            hasValue
              ? 'top-1.5 text-xs font-semibold text-[#00C2FF]'
              : 'top-4 text-sm text-slate-400 peer-focus:top-1.5 peer-focus:text-xs peer-focus:font-semibold peer-focus:text-[#00C2FF]'
          }`}
        >
          {label}
          {required ? ' *' : ''}
        </label>
        {/* Línea de agua que se llena bajo el input al enfocar */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute bottom-0 left-0 h-[2px] w-full origin-left scale-x-0 transition-transform duration-300 peer-focus:scale-x-100 ${
            error ? 'bg-rose-500' : 'bg-gradient-to-r from-[#0066FF] via-[#00C2FF] to-white'
          }`}
        />
      </div>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
          {error}
        </p>
      )}
    </div>
  );
};

export const RegistrationForm: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [cedula, setCedula] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [modalidades, setModalidades] = useState<ModalityId[]>(['100x100']);
  const [category, setCategory] = useState<CategoryId>('Hombres');
  const [shirtSize, setShirtSize] = useState<ShirtSize>('M');
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [errors, setErrors] = useState<Record<string, string>>({});
  const [shakeFields, setShakeFields] = useState<Record<string, boolean>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedData, setSubmittedData] = useState<RegistrationPayload | null>(null);

  const totalUsd = modalidades.reduce((sum, id) => sum + MODALITIES[id].price, 0);
  const isDoubleChallenge = modalidades.length === 2;

  const toggleModality = (id: ModalityId) => {
    setModalidades((prev) => {
      if (prev.includes(id)) {
        if (prev.length === 1) return prev; // Al menos una seleccionada
        return prev.filter((m) => m !== id);
      }
      return [...prev, id];
    });
  };

  const triggerShake = (field: string) => {
    setShakeFields((prev) => ({ ...prev, [field]: true }));
    window.setTimeout(() => {
      setShakeFields((prev) => ({ ...prev, [field]: false }));
    }, 400);
  };

  const handleCedulaChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
    setCedula(digitsOnly);
    if (digitsOnly.length === 10) {
      const res = validateEcuadorianId(digitsOnly);
      setErrors((prev) => ({ ...prev, cedula: res.valid ? '' : res.message || '' }));
      if (!res.valid) triggerShake('cedula');
    } else if (errors.cedula) {
      setErrors((prev) => ({ ...prev, cedula: '' }));
    }
  };

  const handlePhoneChange = (val: string) => {
    const digitsOnly = val.replace(/\D/g, '').slice(0, 10);
    setPhone(digitsOnly);
    if (digitsOnly.length === 10) {
      const res = validateEcuadorianPhone(digitsOnly);
      setErrors((prev) => ({ ...prev, phone: res.valid ? '' : res.message || '' }));
      if (!res.valid) triggerShake('phone');
    } else if (errors.phone) {
      setErrors((prev) => ({ ...prev, phone: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (fullName.trim().length < 3) {
      newErrors.fullName = 'Ingresa tus nombres y apellidos completos.';
      triggerShake('fullName');
    }

    const cedulaCheck = validateEcuadorianId(cedula);
    if (!cedulaCheck.valid) {
      newErrors.cedula = cedulaCheck.message || 'Cédula inválida.';
      triggerShake('cedula');
    }

    const phoneCheck = validateEcuadorianPhone(phone);
    if (!phoneCheck.valid) {
      newErrors.phone = phoneCheck.message || 'Teléfono inválido.';
      triggerShake('phone');
    }

    if (!acceptedTerms) {
      newErrors.terms = 'Debes aceptar la declaración de condiciones físicas y términos.';
      triggerShake('terms');
    }

    setErrors(newErrors);
    if (Object.keys(newErrors).length > 0) return;

    const payload: RegistrationPayload = {
      fullName: fullName.trim(),
      cedula: cedula.trim(),
      phone: phone.trim(),
      email: email.trim(),
      modalidades,
      category,
      shirtSize,
      totalUsd,
      acceptedTerms,
    };

    setIsSubmitting(true);
    setErrors((prev) => ({ ...prev, submit: '' }));
    try {
      const result = await submitRegistration(payload);
      setSubmittedData({
        ...payload,
        modalidades: result.modalidades || payload.modalidades,
        totalUsd: result.total ?? payload.totalUsd,
        serverMessage: result.message,
      });
      window.dispatchEvent(new CustomEvent('inscripcion:nueva'));
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Error al enviar la inscripción.';
      setErrors((prev) => ({ ...prev, submit: message }));
      triggerShake('submit');
    } finally {
      setIsSubmitting(false);
    }
  };

  const buildWhatsAppUrl = (data: RegistrationPayload) => {
    const modsText = data.modalidades
      .map((m) => `${MODALITIES[m].title} (${MODALITIES[m].distance})`)
      .join(' + ');
    const lines = [
      'Hola! Quiero confirmar mi inscripción al *100×100 THE ENDURANCE CHALLENGE* (Fin de Año 2026):',
      '',
      `• *Atleta:* ${data.fullName}`,
      `• *Cédula:* ${data.cedula}`,
      `• *WhatsApp:* ${data.phone}`,
      data.email ? `• *Correo:* ${data.email}` : null,
      `• *Modalidad(es):* ${modsText}`,
      `• *Categoría:* ${data.category}`,
      `• *Talla de camiseta:* ${data.shirtSize}`,
      `• *Total a coordinar:* $${data.totalUsd} USD`,
    ]
      .filter(Boolean)
      .join('\n');

    return `https://wa.me/593981662925?text=${encodeURIComponent(lines)}`;
  };

  return (
    <section
      id="registro"
      className="relative py-14 sm:py-20 px-4 sm:px-8 lg:px-14 bg-[#020617] overflow-hidden"
    >
      {/* Resplandor de fondo */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[540px] h-[320px] bg-[#0066FF]/20 blur-[110px]"
      />

      <div className="relative z-10 mx-auto max-w-3xl">
        <div className="mb-8">
          <p className="font-display italic font-bold uppercase tracking-wider text-[#00C2FF] text-sm sm:text-base">
            Cupos limitados • Hasta el 25 de diciembre
          </p>
          <h2 className="font-display italic font-extrabold uppercase text-4xl sm:text-5xl text-white leading-none mt-1">
            Asegura tu carril
          </h2>
        </div>

        {/* Panel oscuro con borde cian luminoso (sin tarjeta blanca) */}
        <div className="relative bg-[#050e2b]/90 backdrop-blur-md border border-[#00C2FF]/45 p-5 sm:p-8 shadow-[0_0_45px_rgba(0,102,255,0.22)]">
          {submittedData ? (
            <div className="py-6 text-center space-y-6">
              <div className="mx-auto w-16 h-16 flex items-center justify-center bg-[#0066FF]/25 border border-[#00C2FF] text-[#00C2FF]">
                <svg className="w-9 h-9" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </div>

              <div>
                <h3 className="font-display italic font-extrabold uppercase text-3xl sm:text-4xl text-white">
                  {submittedData.serverMessage || '¡Preinscripción lista!'}
                </h3>
                <p className="mt-2 text-slate-300 text-sm sm:text-base max-w-md mx-auto">
                  No hay pago en línea. Envía tu resumen por WhatsApp para coordinar tu cupo y entrega de kit.
                </p>
              </div>

              <div className="text-left bg-[#020617]/80 border border-slate-700/80 p-4 sm:p-5 space-y-1.5 text-sm">
                <p><span className="text-slate-400">Atleta:</span> <strong className="text-white">{submittedData.fullName}</strong></p>
                <p><span className="text-slate-400">Cédula:</span> <strong className="text-white">{submittedData.cedula}</strong></p>
                <p>
                  <span className="text-slate-400">Modalidad(es):</span>{' '}
                  <strong className="text-[#00C2FF]">
                    {submittedData.modalidades
                      .map((m) => `${MODALITIES[m].title} (${MODALITIES[m].distance})`)
                      .join(' + ')}
                  </strong>
                </p>
                <p><span className="text-slate-400">Categoría / Talla:</span> <strong className="text-white">{submittedData.category} • Talla {submittedData.shirtSize}</strong></p>
                <p><span className="text-slate-400">Total:</span> <strong className="text-white">${submittedData.totalUsd} USD</strong></p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <a
                  href={buildWhatsAppUrl(submittedData)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 bg-[#0066FF] hover:bg-[#0052cc] text-white font-display italic font-extrabold uppercase text-xl px-8 py-4 shadow-[0_0_25px_rgba(0,102,255,0.5)] transition-colors"
                >
                  Enviar por WhatsApp
                </a>
                <button
                  type="button"
                  onClick={() => setSubmittedData(null)}
                  className="px-6 py-4 border border-slate-600 text-slate-300 hover:text-white hover:border-slate-400 text-sm font-semibold uppercase tracking-wider transition-colors"
                >
                  Registrar otro atleta
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              {/* Selector visual grande de Modalidad (selección múltiple) */}
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="block text-xs font-bold uppercase tracking-wider text-[#00C2FF]">
                    Elige una o las dos modalidades *
                  </span>
                  {isDoubleChallenge && (
                    <span className="text-xs font-bold uppercase tracking-wider bg-[#00C2FF]/15 text-[#00C2FF] border border-[#00C2FF]/40 px-2.5 py-0.5">
                      Doble reto: 10.000 m + 5.000 m
                    </span>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(Object.keys(MODALITIES) as ModalityId[]).map((id) => {
                    const item = MODALITIES[id];
                    const selected = modalidades.includes(id);
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => toggleModality(id)}
                        aria-pressed={selected}
                        className={`text-left p-4 sm:p-5 border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2FF] ${
                          selected
                            ? 'bg-[#0066FF]/25 border-[#00C2FF] shadow-[0_0_24px_rgba(0,194,255,0.28)]'
                            : 'bg-[#020617]/70 border-slate-700/80 hover:border-slate-500'
                        }`}
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="font-display italic font-extrabold text-2xl sm:text-3xl text-white">
                            {item.title}
                          </span>
                          <span className="font-display italic font-extrabold text-2xl sm:text-3xl text-[#00C2FF]">
                            ${item.price}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-200 mt-0.5">
                          {item.distance} — {item.subtitle}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Datos personales */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <FloatingInput
                    id="fullName"
                    label="Nombres y apellidos"
                    value={fullName}
                    onChange={(v) => {
                      setFullName(v);
                      if (errors.fullName) setErrors((p) => ({ ...p, fullName: '' }));
                    }}
                    error={errors.fullName}
                    shake={shakeFields.fullName}
                    required
                    autoComplete="name"
                  />
                </div>

                <FloatingInput
                  id="cedula"
                  label="Cédula (10 dígitos)"
                  value={cedula}
                  onChange={handleCedulaChange}
                  onBlur={() => {
                    if (cedula.length > 0) {
                      const res = validateEcuadorianId(cedula);
                      setErrors((p) => ({ ...p, cedula: res.valid ? '' : res.message || '' }));
                    }
                  }}
                  error={errors.cedula}
                  shake={shakeFields.cedula}
                  inputMode="numeric"
                  maxLength={10}
                  required
                />

                <FloatingInput
                  id="phone"
                  label="Teléfono / WhatsApp (09XXXXXXXX)"
                  value={phone}
                  onChange={handlePhoneChange}
                  onBlur={() => {
                    if (phone.length > 0) {
                      const res = validateEcuadorianPhone(phone);
                      setErrors((p) => ({ ...p, phone: res.valid ? '' : res.message || '' }));
                    }
                  }}
                  error={errors.phone}
                  shake={shakeFields.phone}
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  required
                  autoComplete="tel"
                />

                <div className="sm:col-span-2">
                  <FloatingInput
                    id="email"
                    label="Correo electrónico (opcional)"
                    value={email}
                    onChange={setEmail}
                    type="email"
                    autoComplete="email"
                  />
                </div>
              </div>

              {/* Categoría y Talla */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Categoría *
                  </span>
                  <div className="grid grid-cols-2 gap-2.5">
                    {(['Hombres', 'Mujeres'] as CategoryId[]).map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setCategory(cat)}
                        aria-pressed={category === cat}
                        className={`py-3 font-display italic font-bold uppercase text-lg border transition-colors ${
                          category === cat
                            ? 'bg-[#0066FF]/30 border-[#00C2FF] text-white'
                            : 'bg-[#020617]/70 border-slate-700/80 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-300 mb-2">
                    Talla de camiseta *
                  </span>
                  <div className="grid grid-cols-5 gap-1.5">
                    {SHIRT_SIZES.map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setShirtSize(size)}
                        aria-pressed={shirtSize === size}
                        className={`py-3 font-display font-bold text-base border transition-colors ${
                          shirtSize === size
                            ? 'bg-[#0066FF]/30 border-[#00C2FF] text-white'
                            : 'bg-[#020617]/70 border-slate-700/80 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Checkbox términos */}
              <div className={shakeFields.terms ? 'animate-shake' : ''}>
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={acceptedTerms}
                    onChange={(e) => {
                      setAcceptedTerms(e.target.checked);
                      if (errors.terms) setErrors((p) => ({ ...p, terms: '' }));
                    }}
                    className="mt-1 h-4 w-4 accent-[#00C2FF] bg-[#020617] border-slate-600"
                  />
                  <span className="text-xs sm:text-sm text-slate-300 leading-snug">
                    Declaro estar en condiciones físicas aptas para nadar esta distancia de resistencia y acepto los términos del evento.
                  </span>
                </label>
                {errors.terms && (
                  <p role="alert" className="mt-1.5 text-xs font-medium text-rose-400">
                    {errors.terms}
                  </p>
                )}
              </div>

              {/* Error general del servidor */}
              {errors.submit && (
                <div
                  role="alert"
                  className={`border border-rose-500/70 bg-rose-950/50 px-4 py-3 text-sm font-medium text-rose-200 ${
                    shakeFields.submit ? 'animate-shake' : ''
                  }`}
                >
                  {errors.submit}
                </div>
              )}

              {/* Total animado + Botón Submit */}
              <div className="pt-2 border-t border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <span className="block text-xs font-bold uppercase tracking-wider text-slate-400">
                    Total a coordinar por WhatsApp
                  </span>
                  <span
                    key={totalUsd}
                    className="animate-flip-digit inline-block font-display italic font-extrabold text-3xl sm:text-4xl text-[#00C2FF]"
                  >
                    ${totalUsd} USD
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="relative overflow-hidden w-full sm:w-auto bg-[#0066FF] hover:bg-[#0052cc] disabled:opacity-70 text-white font-display italic font-extrabold uppercase text-xl px-8 py-4 shadow-[0_0_25px_rgba(0,102,255,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2FF] transition-transform active:scale-[0.98]"
                >
                  {isSubmitting ? (
                    <span className="flex items-center justify-center gap-2">
                      <span className="h-4 w-4 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                      PROCESANDO...
                    </span>
                  ) : (
                    'CONFIRMAR INSCRIPCIÓN'
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </section>
  );
};
