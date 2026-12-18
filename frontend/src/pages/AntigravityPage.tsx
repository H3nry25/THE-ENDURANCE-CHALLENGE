import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarPlus, Check, MessageCircle, X } from 'lucide-react';

type DayKey = 'LUN' | 'MAR' | 'MIE' | 'JUE' | 'VIE' | 'SAB';
type ClassLevel = 'Iniciación' | 'Fluido' | 'Inversión';

interface StudioClass {
  id: string;
  day: DayKey;
  time: string;
  duration: string;
  title: string;
  level: ClassLevel;
  instructor: string;
  spotsTotal: number;
  spotsLeft: number;
}

interface BookingReceipt {
  code: string;
  classItem: StudioClass;
  guestName: string;
  guestWhatsapp: string;
  guestEmail: string;
}

const DAYS: { key: DayKey; label: string; date: string }[] = [
  { key: 'LUN', label: 'Lunes', date: '18' },
  { key: 'MAR', label: 'Martes', date: '19' },
  { key: 'MIE', label: 'Miércoles', date: '20' },
  { key: 'JUE', label: 'Jueves', date: '21' },
  { key: 'VIE', label: 'Viernes', date: '22' },
  { key: 'SAB', label: 'Sábado', date: '23' },
];

const LEVELS: ('Todos' | ClassLevel)[] = ['Todos', 'Iniciación', 'Fluido', 'Inversión'];

const INITIAL_CLASSES: StudioClass[] = [
  {
    id: 'c1',
    day: 'LUN',
    time: '07:30',
    duration: '60 min',
    title: 'Suspensión Basal',
    level: 'Iniciación',
    instructor: 'Valeria Ordoñez',
    spotsTotal: 10,
    spotsLeft: 4,
  },
  {
    id: 'c2',
    day: 'LUN',
    time: '18:30',
    duration: '75 min',
    title: 'Arquitectura Invertida',
    level: 'Inversión',
    instructor: 'Mateo Solís',
    spotsTotal: 10,
    spotsLeft: 2,
  },
  {
    id: 'c3',
    day: 'MAR',
    time: '08:00',
    duration: '60 min',
    title: 'Respiración en Tela',
    level: 'Fluido',
    instructor: 'Clara Benítez',
    spotsTotal: 8,
    spotsLeft: 5,
  },
  {
    id: 'c4',
    day: 'MAR',
    time: '19:00',
    duration: '75 min',
    title: 'Fuerza & Péndulo',
    level: 'Inversión',
    instructor: 'Mateo Solís',
    spotsTotal: 8,
    spotsLeft: 1,
  },
  {
    id: 'c5',
    day: 'MIE',
    time: '07:30',
    duration: '60 min',
    title: 'Suspensión Basal',
    level: 'Iniciación',
    instructor: 'Valeria Ordoñez',
    spotsTotal: 10,
    spotsLeft: 6,
  },
  {
    id: 'c6',
    day: 'MIE',
    time: '18:00',
    duration: '60 min',
    title: 'Descompresión Lumbar',
    level: 'Fluido',
    instructor: 'Clara Benítez',
    spotsTotal: 8,
    spotsLeft: 3,
  },
  {
    id: 'c7',
    day: 'JUE',
    time: '09:00',
    duration: '75 min',
    title: 'Arquitectura Invertida',
    level: 'Inversión',
    instructor: 'Mateo Solís',
    spotsTotal: 10,
    spotsLeft: 4,
  },
  {
    id: 'c8',
    day: 'JUE',
    time: '19:30',
    duration: '60 min',
    title: 'Silencio Suspendido',
    level: 'Fluido',
    instructor: 'Valeria Ordoñez',
    spotsTotal: 8,
    spotsLeft: 2,
  },
  {
    id: 'c9',
    day: 'VIE',
    time: '08:00',
    duration: '75 min',
    title: 'Fuerza & Péndulo',
    level: 'Inversión',
    instructor: 'Mateo Solís',
    spotsTotal: 8,
    spotsLeft: 3,
  },
  {
    id: 'c10',
    day: 'SAB',
    time: '10:00',
    duration: '90 min',
    title: 'Práctica Abierta de Mañana',
    level: 'Fluido',
    instructor: 'Valeria Ordoñez',
    spotsTotal: 12,
    spotsLeft: 5,
  },
];

function generatePassCode(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `AG-2026-${num}`;
}

export default function AntigravityPage() {
  const [classes, setClasses] = useState<StudioClass[]>(INITIAL_CLASSES);
  const [selectedDay, setSelectedDay] = useState<DayKey>('LUN');
  const [selectedLevel, setSelectedLevel] = useState<'Todos' | ClassLevel>('Todos');

  const [bookingClass, setBookingClass] = useState<StudioClass | null>(null);
  const [guestName, setGuestName] = useState('');
  const [guestWhatsapp, setGuestWhatsapp] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [touched, setTouched] = useState({ name: false, whatsapp: false, email: false });

  const [bookedIds, setBookedIds] = useState<string[]>([]);
  const [receipt, setReceipt] = useState<BookingReceipt | null>(null);

  const filteredClasses = useMemo(() => {
    return classes.filter((c) => {
      const matchDay = c.day === selectedDay;
      const matchLevel = selectedLevel === 'Todos' || c.level === selectedLevel;
      return matchDay && matchLevel;
    });
  }, [classes, selectedDay, selectedLevel]);

  const nameValid = guestName.trim().length >= 3;
  const whatsappValid = /^[0-9+\s()-]{7,20}$/.test(guestWhatsapp.trim());
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(guestEmail.trim());
  const formValid = nameValid && whatsappValid && emailValid;

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    setTouched({ name: true, whatsapp: true, email: true });
    if (!bookingClass || !formValid) return;

    setClasses((prev) =>
      prev.map((c) =>
        c.id === bookingClass.id && c.spotsLeft > 0 ? { ...c, spotsLeft: c.spotsLeft - 1 } : c
      )
    );
    setBookedIds((prev) => [...prev, bookingClass.id]);
    setReceipt({
      code: generatePassCode(),
      classItem: bookingClass,
      guestName: guestName.trim(),
      guestWhatsapp: guestWhatsapp.trim(),
      guestEmail: guestEmail.trim(),
    });
  };

  const closeDrawer = () => {
    setBookingClass(null);
    setGuestName('');
    setGuestWhatsapp('');
    setGuestEmail('');
    setTouched({ name: false, whatsapp: false, email: false });
    setReceipt(null);
  };

  const handleDownloadIcs = (rec: BookingReceipt) => {
    const dayObj = DAYS.find((d) => d.key === rec.classItem.day);
    const [hh, mm] = rec.classItem.time.split(':');
    const dateStr = `202612${dayObj?.date || '18'}`;
    const start = `${dateStr}T${hh}${mm}00`;
    const endHour = String(Number(hh) + 1).padStart(2, '0');
    const end = `${dateStr}T${endHour}${mm}00`;

    const ics = [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ANTIGRAVITY Studio//ES',
      'BEGIN:VEVENT',
      `UID:${rec.code}@antigravity.studio`,
      `DTSTAMP:${start}Z`,
      `DTSTART:${start}`,
      `DTEND:${end}`,
      `SUMMARY:ANTIGRAVITY — ${rec.classItem.title}`,
      `DESCRIPTION:Pase ${rec.code} | Instructor: ${rec.classItem.instructor}`,
      'LOCATION:Calle de la República 412, Planta Baja',
      'END:VEVENT',
      'END:VCALENDAR',
    ].join('\r\n');

    const blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${rec.code}.ics`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const buildWhatsappConfirmUrl = (rec: BookingReceipt) => {
    const dayLabel = DAYS.find((d) => d.key === rec.classItem.day)?.label || rec.classItem.day;
    const text = `Hola ANTIGRAVITY Studio, confirmo mi reserva:%0A%0A*Pase:* ${rec.code}%0A*Clase:* ${rec.classItem.title}%0A*Día:* ${dayLabel} ${rec.classItem.time}%0A*Nombre:* ${rec.guestName}`;
    return `https://wa.me/593981662925?text=${text}`;
  };

  return (
    <div
      className="min-h-screen"
      style={
        {
          '--ag-bg-porcelain': '#EBE8F0',
          '--ag-bg-porcelain-deep': '#D6D1DF',
          '--ag-taupe': '#9A908C',
          '--ag-violet': '#0066FF',
          '--ag-charcoal': '#1A191C',
          '--ag-bone': '#F7F6F9',
          '--ag-ease': 'cubic-bezier(0.16, 1, 0.3, 1)',
          backgroundColor: 'var(--ag-bg-porcelain)',
          color: 'var(--ag-charcoal)',
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, sans-serif",
        } as React.CSSProperties
      }
    >
      {/* Minimalist Editorial Header */}
      <header
        className="sticky top-0 z-30 border-b"
        style={{
          backgroundColor: 'var(--ag-bg-porcelain)',
          borderColor: 'rgba(26, 25, 28, 0.14)',
        }}
      >
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-6">
          <a
            href="#top"
            className="text-base font-semibold tracking-[0.22em] sm:text-lg"
            style={{ color: 'var(--ag-charcoal)' }}
          >
            ANTIGRAVITY
          </a>

          <nav className="hidden items-center gap-10 text-xs font-medium uppercase tracking-[0.14em] md:flex">
            <a href="#horarios" className="transition-opacity hover:opacity-60">
              Horarios
            </a>
            <a href="#filosofia" className="transition-opacity hover:opacity-60">
              Estudio
            </a>
            <a href="#contacto" className="transition-opacity hover:opacity-60">
              Ubicación
            </a>
          </nav>

          <a
            href="#horarios"
            className="inline-flex items-center gap-2 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.12em] transition-transform duration-300 hover:-translate-y-0.5 sm:px-5 sm:py-2.5 sm:text-xs"
            style={{
              backgroundColor: 'var(--ag-violet)',
              color: 'var(--ag-bone)',
              transitionTimingFunction: 'var(--ag-ease)',
            }}
          >
            Reservar clase
            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.5} />
          </a>
        </div>
      </header>

      {/* Asymmetric Editorial Hero */}
      <section id="top" className="border-b" style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}>
        <div className="mx-auto grid max-w-7xl lg:grid-cols-12">
          {/* Left Editorial Column */}
          <div
            className="flex flex-col justify-between border-b p-6 sm:p-10 lg:col-span-7 lg:border-b-0 lg:border-r lg:p-14"
            style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
          >
            <div>
              <span
                className="inline-block border px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] sm:text-[11px]"
                style={{
                  borderColor: 'var(--ag-charcoal)',
                  color: 'var(--ag-charcoal)',
                }}
              >
                Aerial Yoga &amp; Movimiento
              </span>

              <h1
                className="mt-7 text-5xl font-normal leading-[0.95] sm:mt-8 sm:text-6xl lg:text-[4.5rem]"
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  letterSpacing: '-0.03em',
                }}
              >
                El cuerpo aprende a <em className="italic">soltar</em> cuando deja de{' '}
                <em className="italic">sostenerse</em>.
              </h1>

              <p className="mt-7 max-w-lg text-sm leading-relaxed opacity-80 sm:mt-8 sm:text-base">
                Práctica en hamacas de seda suspendidas bajo luz natural. Trabajamos la
                descompresión vertebral, la fuerza silenciosa y la atención plena en grupos
                reducidos de máximo diez personas.
              </p>
            </div>

            <div
              className="mt-10 grid grid-cols-3 gap-4 border-t pt-6 text-xs sm:mt-12 sm:gap-6"
              style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
            >
              <div>
                <span className="block text-[10px] uppercase tracking-[0.16em] opacity-60">
                  Capacidad
                </span>
                <span className="mt-1 block text-sm font-semibold sm:text-base">10 hamacas</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.16em] opacity-60">
                  Altura de sala
                </span>
                <span className="mt-1 block text-sm font-semibold sm:text-base">4.8 metros</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-[0.16em] opacity-60">
                  Luz
                </span>
                <span className="mt-1 block text-sm font-semibold sm:text-base">
                  Natural cenital
                </span>
              </div>
            </div>
          </div>

          {/* Right Architectural Photography Frame */}
          <div className="flex flex-col justify-between p-6 sm:p-10 lg:col-span-5 lg:p-12">
            <figure>
              <div
                className="relative flex aspect-[4/5] w-full flex-col justify-between border p-6"
                style={{
                  backgroundColor: 'var(--ag-bg-porcelain-deep)',
                  borderColor: 'rgba(26, 25, 28, 0.18)',
                }}
              >
                <div className="flex items-center justify-between text-[10px] uppercase tracking-[0.18em] opacity-70">
                  <span>Sala 01 — Norte</span>
                  <span>Telas en Ultra Violeta</span>
                </div>

                {/* Minimalist architectural silk lines */}
                <div className="my-auto flex items-center justify-center gap-10 py-8">
                  <div
                    className="h-52 w-px sm:h-56"
                    style={{ backgroundColor: 'var(--ag-violet)', opacity: 0.85 }}
                  />
                  <div
                    className="h-60 w-6 border-x sm:h-64"
                    style={{
                      borderColor: 'var(--ag-violet)',
                      backgroundColor: 'rgba(107, 43, 255, 0.07)',
                    }}
                  />
                  <div
                    className="h-52 w-px sm:h-56"
                    style={{ backgroundColor: 'var(--ag-violet)', opacity: 0.85 }}
                  />
                </div>

                <div
                  className="flex items-end justify-between border-t pt-4 text-xs"
                  style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
                >
                  <span className="max-w-[210px] leading-snug opacity-75">
                    Cemento pulido, lino crudo y suspensión vertical.
                  </span>
                  <span className="font-mono text-[11px]">37°C / 45%</span>
                </div>
              </div>
              <figcaption className="mt-2.5 flex items-center justify-between font-mono text-[10px] uppercase tracking-[0.12em] opacity-60">
                <span>0°10&apos;50&quot;S 78°28&apos;04&quot;W</span>
                <span>Anclaje 4.80m · Seda 400kg</span>
              </figcaption>
            </figure>
          </div>
        </div>
      </section>

      {/* Interactive Schedule Module */}
      <section
        id="horarios"
        className="border-b px-5 py-14 sm:px-6 sm:py-20"
        style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
      >
        <div className="mx-auto max-w-7xl">
          <div
            className="flex flex-col justify-between gap-6 border-b pb-8 md:flex-row md:items-end"
            style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
          >
            <div>
              <span className="text-[11px] font-medium uppercase tracking-[0.18em] opacity-60">
                Agenda semanal
              </span>
              <h2
                className="mt-2 text-4xl font-normal sm:text-5xl"
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  letterSpacing: '-0.03em',
                }}
              >
                Horarios &amp; Reservas
              </h2>
            </div>

            {/* Level Filter */}
            <div className="flex flex-wrap gap-2">
              {LEVELS.map((lvl) => {
                const active = selectedLevel === lvl;
                return (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setSelectedLevel(lvl)}
                    className="border px-3.5 py-1.5 text-xs font-medium transition-all duration-300"
                    style={{
                      transitionTimingFunction: 'var(--ag-ease)',
                      borderColor: active ? 'var(--ag-violet)' : 'rgba(26, 25, 28, 0.2)',
                      backgroundColor: active ? 'var(--ag-violet)' : 'transparent',
                      color: active ? 'var(--ag-bone)' : 'var(--ag-charcoal)',
                    }}
                  >
                    {lvl}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Weekday Selector (Horizontal scroll on mobile without visible scrollbar) */}
          <div
            className="flex overflow-x-auto border-b sm:grid sm:grid-cols-6 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]"
            style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
          >
            {DAYS.map((d) => {
              const active = selectedDay === d.key;
              return (
                <button
                  key={d.key}
                  type="button"
                  onClick={() => setSelectedDay(d.key)}
                  className="flex min-w-[110px] shrink-0 flex-col items-start border-r px-4 py-4 text-left transition-colors duration-300 last:border-r-0 sm:min-w-0"
                  style={{
                    transitionTimingFunction: 'var(--ag-ease)',
                    borderColor: 'rgba(26, 25, 28, 0.14)',
                    backgroundColor: active ? 'var(--ag-bg-porcelain-deep)' : 'transparent',
                  }}
                >
                  <span className="text-[10px] uppercase tracking-[0.16em] opacity-60">
                    {d.label}
                  </span>
                  <div className="mt-1 flex w-full items-baseline justify-between">
                    <span className="text-xl font-semibold">{d.date}</span>
                    {active && (
                      <span
                        className="h-2 w-2 transition-transform duration-300"
                        style={{
                          backgroundColor: 'var(--ag-violet)',
                          transitionTimingFunction: 'var(--ag-ease)',
                        }}
                      />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Class List */}
          <div className="divide-y" style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}>
            {filteredClasses.length === 0 ? (
              <div className="py-12 text-center text-sm opacity-65">
                No hay sesiones para este filtro en el día seleccionado.
              </div>
            ) : (
              filteredClasses.map((item) => {
                const isBooked = bookedIds.includes(item.id);
                const occupied = item.spotsTotal - item.spotsLeft;
                return (
                  <div
                    key={item.id}
                    className="grid items-center gap-4 py-5 transition-all duration-300 sm:grid-cols-12"
                    style={{ transitionTimingFunction: 'var(--ag-ease)' }}
                  >
                    <div className="sm:col-span-2">
                      <span className="text-lg font-semibold tabular-nums">{item.time}</span>
                      <span className="ml-2 text-xs opacity-60">{item.duration}</span>
                    </div>

                    <div className="sm:col-span-4">
                      <h3 className="text-base font-semibold">{item.title}</h3>
                      <span className="text-xs opacity-65">{item.instructor}</span>
                    </div>

                    <div className="sm:col-span-2">
                      <span
                        className="inline-block border px-2.5 py-0.5 text-[11px] uppercase tracking-wider"
                        style={{ borderColor: 'rgba(26, 25, 28, 0.25)' }}
                      >
                        {item.level}
                      </span>
                    </div>

                    {/* Tactile Occupancy Dots in Taupe Seta */}
                    <div className="sm:col-span-2">
                      <div className="flex items-center gap-1">
                        {Array.from({ length: item.spotsTotal }).map((_, idx) => {
                          const isOccupied = idx < occupied;
                          return (
                            <span
                              key={idx}
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                backgroundColor: isOccupied
                                  ? 'var(--ag-taupe)'
                                  : 'rgba(26, 25, 28, 0.16)',
                              }}
                            />
                          );
                        })}
                      </div>
                      <span className="mt-1 block text-[11px] font-medium tabular-nums opacity-75">
                        {item.spotsLeft} {item.spotsLeft === 1 ? 'cupo libre' : 'cupos libres'}
                      </span>
                    </div>

                    <div className="flex justify-end sm:col-span-2">
                      {isBooked ? (
                        <span
                          className="inline-flex items-center gap-1.5 border px-4 py-2 text-xs font-semibold uppercase tracking-wider"
                          style={{
                            borderColor: 'var(--ag-violet)',
                            color: 'var(--ag-violet)',
                          }}
                        >
                          <Check className="h-3.5 w-3.5" strokeWidth={1.5} />
                          Reservada
                        </span>
                      ) : (
                        <button
                          type="button"
                          disabled={item.spotsLeft === 0}
                          onClick={() => setBookingClass(item)}
                          className="border border-[#1A191C]/30 bg-transparent px-4 py-2 text-xs font-semibold uppercase tracking-wider text-[#1A191C] transition-all duration-300 hover:-translate-y-0.5 hover:border-[#0066FF] hover:bg-[#0066FF] hover:text-[#F7F6F9] disabled:opacity-40"
                          style={{ transitionTimingFunction: 'var(--ag-ease)' }}
                        >
                          {item.spotsLeft === 0 ? 'Completo' : 'Reservar'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </section>

      {/* Experience & Philosophy (Bento / Editorial Contrast) */}
      <section
        id="filosofia"
        className="border-b px-5 py-14 sm:px-6 sm:py-20"
        style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
      >
        <div className="mx-auto grid max-w-7xl gap-4 sm:gap-6 lg:grid-cols-12">
          {/* Taupe Seta Block */}
          <div
            className="flex flex-col justify-between border p-6 sm:p-10 lg:col-span-7"
            style={{
              backgroundColor: 'var(--ag-taupe)',
              color: 'var(--ag-bone)',
              borderColor: 'rgba(26, 25, 28, 0.18)',
            }}
          >
            <span className="text-[11px] uppercase tracking-[0.18em] opacity-85">
              01 / La materia
            </span>
            <h2
              className="mt-6 text-3xl font-normal leading-tight sm:mt-8 sm:text-4xl"
              style={{
                fontFamily: "'Cormorant Garamond', Georgia, serif",
                letterSpacing: '-0.02em',
              }}
            >
              Seda técnica de baja elasticidad, anclada a vigas vistas de acero.
            </h2>
            <p className="mt-4 max-w-xl text-sm leading-relaxed opacity-90 sm:mt-6">
              Cada hamaca soporta hasta 400 kg y se ajusta al milímetro según tu estatura. Sin
              espejos en la sala: la referencia es interna, guiada por la respiración y el peso real
              de tu cuerpo.
            </p>
          </div>

          {/* Gris Porcelana Deep Block */}
          <div
            className="flex flex-col justify-between border p-6 sm:p-10 lg:col-span-5"
            style={{
              backgroundColor: 'var(--ag-bg-porcelain-deep)',
              borderColor: 'rgba(26, 25, 28, 0.18)',
            }}
          >
            <span className="text-[11px] uppercase tracking-[0.18em] opacity-65">
              02 / El ritmo
            </span>
            <div>
              <h3
                className="mt-6 text-2xl font-normal sm:mt-8 sm:text-3xl"
                style={{
                  fontFamily: "'Cormorant Garamond', Georgia, serif",
                  letterSpacing: '-0.02em',
                }}
              >
                Sesiones de 60 y 75 minutos sin prisa.
              </h3>
              <p className="mt-3 text-sm leading-relaxed opacity-80 sm:mt-4">
                Llegar diez minutos antes permite ajustar tu tela y habitar el silencio previo a la
                práctica.
              </p>
            </div>
            <div
              className="mt-6 border-t pt-4 text-[11px] font-medium uppercase tracking-[0.14em] sm:mt-8 sm:text-xs"
              style={{ borderColor: 'rgba(26, 25, 28, 0.16)' }}
            >
              Vestidores privados · Té de hierbas · Toallas de lino
            </div>
          </div>
        </div>
      </section>

      {/* Architectural Footer */}
      <footer
        id="contacto"
        style={{
          backgroundColor: 'var(--ag-taupe)',
          color: 'var(--ag-bone)',
        }}
      >
        <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 sm:grid-cols-3 sm:px-6">
          <div>
            <span className="text-sm font-semibold tracking-[0.22em]">ANTIGRAVITY</span>
            <p className="mt-3 text-xs leading-relaxed opacity-85">
              Estudio de Aerial Yoga &amp; Movimiento Suspendido.
            </p>
          </div>
          <div className="text-xs leading-relaxed">
            <span className="block text-[10px] uppercase tracking-[0.16em] opacity-75">
              Dirección
            </span>
            <p className="mt-2">
              Calle de la República 412, Planta Baja
              <br />
              Lunes a Sábado — 07:00 a 21:00
            </p>
          </div>
          <div className="text-xs leading-relaxed sm:text-right">
            <span className="block text-[10px] uppercase tracking-[0.16em] opacity-75">
              Contacto
            </span>
            <p className="mt-2">hola@antigravity.studio</p>
            <p className="mt-1 opacity-75">© 2026 ANTIGRAVITY Studio</p>
          </div>
        </div>
      </footer>

      {/* Quick Booking Drawer (Bottom-sheet on mobile, Side drawer on md+) */}
      {bookingClass && (
        <div className="fixed inset-0 z-50 flex items-end justify-end bg-black/35 md:items-stretch">
          <div
            className="flex max-h-[90vh] w-full flex-col justify-between overflow-y-auto border-t p-6 md:h-full md:max-h-none md:max-w-md md:border-l md:border-t-0 md:p-8"
            style={{
              backgroundColor: 'var(--ag-bg-porcelain)',
              borderColor: 'rgba(26, 25, 28, 0.2)',
              color: 'var(--ag-charcoal)',
            }}
          >
            <div>
              <div
                className="flex items-center justify-between border-b pb-4"
                style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
              >
                <span className="text-[11px] font-semibold uppercase tracking-[0.16em]">
                  {receipt ? 'Pase de estudio' : 'Reserva rápida'}
                </span>
                <button
                  type="button"
                  onClick={closeDrawer}
                  className="p-1 opacity-70 hover:opacity-100"
                >
                  <X className="h-5 w-5" strokeWidth={1.5} />
                </button>
              </div>

              {receipt ? (
                <div className="mt-6">
                  <div
                    className="border p-5"
                    style={{
                      backgroundColor: 'var(--ag-bg-porcelain-deep)',
                      borderColor: 'rgba(26, 25, 28, 0.2)',
                    }}
                  >
                    <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}>
                      <span className="text-[10px] font-semibold uppercase tracking-[0.18em]">
                        ANTIGRAVITY PASS
                      </span>
                      <span
                        className="font-mono text-xs font-semibold"
                        style={{ color: 'var(--ag-violet)' }}
                      >
                        {receipt.code}
                      </span>
                    </div>

                    <h3
                      className="mt-4 text-3xl font-normal"
                      style={{ fontFamily: "'Cormorant Garamond', Georgia, serif" }}
                    >
                      {receipt.classItem.title}
                    </h3>
                    <p className="mt-1 text-xs opacity-75">
                      {DAYS.find((d) => d.key === receipt.classItem.day)?.label} ·{' '}
                      {receipt.classItem.time} ({receipt.classItem.duration})
                    </p>

                    <div
                      className="mt-5 grid grid-cols-2 gap-3 border-t pt-4 text-xs"
                      style={{ borderColor: 'rgba(26, 25, 28, 0.14)' }}
                    >
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider opacity-60">
                          Practicante
                        </span>
                        <span className="font-medium">{receipt.guestName}</span>
                      </div>
                      <div>
                        <span className="block text-[10px] uppercase tracking-wider opacity-60">
                          Instructor
                        </span>
                        <span className="font-medium">{receipt.classItem.instructor}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-5 space-y-2.5">
                    <button
                      type="button"
                      onClick={() => handleDownloadIcs(receipt)}
                      className="flex w-full items-center justify-center gap-2 border py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-colors hover:bg-[#D6D1DF]"
                      style={{ borderColor: 'var(--ag-charcoal)' }}
                    >
                      <CalendarPlus className="h-4 w-4" strokeWidth={1.5} />
                      Agregar al calendario
                    </button>

                    <a
                      href={buildWhatsappConfirmUrl(receipt)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex w-full items-center justify-center gap-2 py-3 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                      style={{
                        backgroundColor: 'var(--ag-violet)',
                        color: 'var(--ag-bone)',
                      }}
                    >
                      <MessageCircle className="h-4 w-4" strokeWidth={1.5} />
                      Confirmar por WhatsApp
                    </a>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleConfirmBooking} className="mt-5 space-y-4">
                  <div
                    className="border p-4"
                    style={{
                      backgroundColor: 'var(--ag-bg-porcelain-deep)',
                      borderColor: 'rgba(26, 25, 28, 0.14)',
                    }}
                  >
                    <span className="text-[10px] uppercase tracking-[0.16em] opacity-65">
                      {DAYS.find((d) => d.key === bookingClass.day)?.label} · {bookingClass.time}
                    </span>
                    <h4 className="mt-1 text-lg font-semibold">{bookingClass.title}</h4>
                    <span className="text-xs opacity-75">
                      {bookingClass.instructor} · {bookingClass.level}
                    </span>
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em]">
                      Nombre completo *
                    </label>
                    <input
                      type="text"
                      value={guestName}
                      onBlur={() => setTouched((t) => ({ ...t, name: true }))}
                      onChange={(e) => setGuestName(e.target.value)}
                      placeholder="Tu nombre"
                      className="w-full border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                      style={{
                        borderColor:
                          touched.name && !nameValid
                            ? '#9A908C'
                            : 'rgba(26, 25, 28, 0.25)',
                      }}
                    />
                    {touched.name && !nameValid && (
                      <span className="mt-1 block text-[11px] opacity-70">
                        Ingresa al menos 3 caracteres.
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em]">
                      WhatsApp *
                    </label>
                    <input
                      type="tel"
                      value={guestWhatsapp}
                      onBlur={() => setTouched((t) => ({ ...t, whatsapp: true }))}
                      onChange={(e) => setGuestWhatsapp(e.target.value)}
                      placeholder="0981662925"
                      className="w-full border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                      style={{
                        borderColor:
                          touched.whatsapp && !whatsappValid
                            ? '#9A908C'
                            : 'rgba(26, 25, 28, 0.25)',
                      }}
                    />
                    {touched.whatsapp && !whatsappValid && (
                      <span className="mt-1 block text-[11px] opacity-70">
                        Ingresa un número de WhatsApp válido.
                      </span>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-[11px] font-semibold uppercase tracking-[0.14em]">
                      Correo electrónico *
                    </label>
                    <input
                      type="email"
                      value={guestEmail}
                      onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                      onChange={(e) => setGuestEmail(e.target.value)}
                      placeholder="tu@correo.com"
                      className="w-full border bg-transparent px-3.5 py-2.5 text-sm focus:outline-none"
                      style={{
                        borderColor:
                          touched.email && !emailValid
                            ? '#9A908C'
                            : 'rgba(26, 25, 28, 0.25)',
                      }}
                    />
                    {touched.email && !emailValid && (
                      <span className="mt-1 block text-[11px] opacity-70">
                        Ingresa un correo válido.
                      </span>
                    )}
                  </div>

                  <button
                    type="submit"
                    className="w-full py-3.5 text-xs font-semibold uppercase tracking-[0.14em] transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: 'var(--ag-violet)',
                      color: 'var(--ag-bone)',
                    }}
                  >
                    Confirmar lugar
                  </button>
                </form>
              )}
            </div>

            <p className="mt-6 text-[11px] opacity-60">
              Cancelación gratuita hasta 6 horas antes del inicio de la sesión.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
