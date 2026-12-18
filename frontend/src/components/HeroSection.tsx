import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

interface TimeLeft {
  days: string;
  hours: string;
  minutes: string;
  seconds: string;
  expired: boolean;
}

// Fecha límite: 25 de diciembre de 2026, 23:59:59 hora de Ecuador (UTC-5)
const DEADLINE_MS = new Date('2026-12-25T23:59:59-05:00').getTime();

function getTimeLeft(): TimeLeft {
  const diff = DEADLINE_MS - Date.now();
  if (diff <= 0) {
    return { days: '00', hours: '00', minutes: '00', seconds: '00', expired: true };
  }
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return {
    days: String(days).padStart(2, '0'),
    hours: String(hours).padStart(2, '0'),
    minutes: String(minutes).padStart(2, '0'),
    seconds: String(seconds).padStart(2, '0'),
    expired: false,
  };
}

const FlipUnit: React.FC<{ value: string; label: string; isSeconds?: boolean }> = ({
  value,
  label,
  isSeconds = false,
}) => (
  <div className="flex flex-col items-center">
    <div
      className={`relative bg-[#071333]/90 border px-2.5 py-1.5 sm:px-3.5 sm:py-2 min-w-[52px] sm:min-w-[60px] text-center shadow-[0_0_18px_rgba(0,194,255,0.22)] ${
        isSeconds ? 'border-[#00C2FF]/70' : 'border-[#00C2FF]/35'
      }`}
    >
      <span
        key={value}
        className="animate-flip-digit block font-display italic font-extrabold text-[1.65rem] sm:text-3xl leading-none text-white tracking-tight drop-shadow-[0_1px_6px_rgba(0,194,255,0.45)]"
      >
        {value}
      </span>
      <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-[#00C2FF]/25" />
    </div>
    <span className="mt-1 text-[11px] sm:text-xs font-bold uppercase tracking-wider text-white">
      {label}
    </span>
  </div>
);

export const HeroSection: React.FC = () => {
  const heroRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const waterLayerRef = useRef<HTMLDivElement>(null);
  const swimmerLayerRef = useRef<HTMLDivElement>(null);
  const splashLayerRef = useRef<HTMLDivElement>(null);
  const chromeRef = useRef<HTMLDivElement>(null);
  const brushPathRef = useRef<SVGPathElement>(null);
  const bottomZoneRef = useRef<HTMLDivElement>(null);

  const [timeLeft, setTimeLeft] = useState<TimeLeft>(() => getTimeLeft());

  // Live countdown
  useEffect(() => {
    const timer = window.setInterval(() => {
      setTimeLeft(getTimeLeft());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Animated water caustics & rising bubbles on Canvas (60fps, respects reduced motion)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationId = 0;
    let width = 0;
    let height = 0;

    interface Bubble {
      x: number;
      y: number;
      r: number;
      speed: number;
      drift: number;
      alpha: number;
    }

    const bubbles: Bubble[] = [];
    const BUBBLE_COUNT = window.innerWidth < 640 ? 14 : 34;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < BUBBLE_COUNT; i++) {
      bubbles.push({
        x: Math.random() * (width || 400),
        y: Math.random() * (height || 800),
        r: 1.2 + Math.random() * 3.6,
        speed: 0.45 + Math.random() * 1.15,
        drift: (Math.random() - 0.5) * 0.4,
        alpha: 0.15 + Math.random() * 0.45,
      });
    }

    let t = 0;
    const drawFrame = () => {
      t += 0.014;
      ctx.clearRect(0, 0, width, height);

      // Deep ocean gradient base
      const grad = ctx.createLinearGradient(0, 0, 0, height);
      grad.addColorStop(0, '#020617');
      grad.addColorStop(0.5, '#07153d');
      grad.addColorStop(1, '#020617');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Dynamic water caustic waves
      for (let w = 0; w < 3; w++) {
        ctx.beginPath();
        const baseY = height * (0.32 + w * 0.2);
        ctx.moveTo(0, baseY);
        for (let x = 0; x <= width; x += 24) {
          const y =
            baseY +
            Math.sin(x * 0.008 + t * (1 + w * 0.25) + w * 2) * (18 + w * 8) +
            Math.cos(x * 0.015 - t * 0.8) * 10;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(width, height);
        ctx.lineTo(0, height);
        ctx.closePath();
        ctx.fillStyle =
          w === 0
            ? 'rgba(0, 102, 255, 0.09)'
            : w === 1
              ? 'rgba(0, 194, 255, 0.07)'
              : 'rgba(0, 102, 255, 0.05)';
        ctx.fill();
      }

      // Rising bubbles
      for (const b of bubbles) {
        if (!prefersReduced) {
          b.y -= b.speed;
          b.x += b.drift + Math.sin(t * 2 + b.y * 0.02) * 0.25;
          if (b.y < -10) {
            b.y = height + 10;
            b.x = Math.random() * width;
          }
        }
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(0, 194, 255, ${b.alpha})`;
        ctx.fill();
      }

      if (!prefersReduced) {
        animationId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) window.cancelAnimationFrame(animationId);
    };
  }, []);

  // GSAP entrance + multi-layer parallax
  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline();

      // 1. Chrome 100x100 zoom entrance
      if (chromeRef.current) {
        tl.fromTo(
          chromeRef.current,
          { scale: 0.86, opacity: 0, y: 18 },
          { scale: 1, opacity: 1, y: 0, duration: 0.7, ease: 'power3.out' },
          0
        );
      }

      // 2. SVG brush stroke paint-on animation
      if (brushPathRef.current) {
        const length = brushPathRef.current.getTotalLength();
        gsap.set(brushPathRef.current, {
          strokeDasharray: length,
          strokeDashoffset: length,
        });
        tl.to(
          brushPathRef.current,
          {
            strokeDashoffset: 0,
            duration: 0.7,
            ease: 'power2.out',
          },
          0.2
        );
      }

      // 3. Swimmer emerges from below
      if (swimmerLayerRef.current) {
        tl.fromTo(
          swimmerLayerRef.current,
          { y: 40, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.8, ease: 'power2.out' },
          0.4
        );
      }

      // 4. Countdown & CTA fade up
      if (bottomZoneRef.current) {
        tl.fromTo(
          bottomZoneRef.current,
          { y: 20, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6, ease: 'power2.out' },
          0.8
        );
      }

      // Multi-layer scroll parallax (GPU transform only)
      if (heroRef.current) {
        if (waterLayerRef.current) {
          gsap.to(waterLayerRef.current, {
            yPercent: 10,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }
        if (swimmerLayerRef.current) {
          gsap.to(swimmerLayerRef.current, {
            yPercent: 22,
            scale: 1.05,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }
        if (splashLayerRef.current) {
          gsap.to(splashLayerRef.current, {
            yPercent: 36,
            ease: 'none',
            scrollTrigger: {
              trigger: heroRef.current,
              start: 'top top',
              end: 'bottom top',
              scrub: true,
            },
          });
        }
      }
    }, heroRef);

    return () => ctx.revert();
  }, []);

  const scrollToForm = () => {
    const el = document.getElementById('registro');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section
      ref={heroRef}
      className="relative min-h-[100svh] w-full overflow-hidden flex flex-col justify-between px-4 pt-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:px-8 sm:pt-8 sm:pb-10 lg:px-14"
    >
      {/* CAPA 1 (Fondo): Canvas de agua animada */}
      <div ref={waterLayerRef} className="pointer-events-none absolute inset-0 z-0">
        <canvas ref={canvasRef} className="h-full w-full block" aria-hidden="true" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_72%_38%,rgba(0,102,255,0.28),transparent_55%)]" />
      </div>

      {/* CAPA 2 (Medio): Nadador emergiendo con parallax, sin bordes duros, solapando 100x100 */}
      <div
        ref={swimmerLayerRef}
        className="pointer-events-none absolute inset-x-0 bottom-14 sm:bottom-0 z-20 flex items-end justify-center sm:justify-end overflow-hidden"
        aria-hidden="true"
      >
        <img
          src="/images/nadadora-de-frente-modo-competencia.webp"
          alt=""
          className="h-[64svh] sm:h-[78dvh] lg:h-[88dvh] w-full sm:w-auto object-cover object-top opacity-90 mix-blend-lighten select-none"
          style={{
            maskImage:
              'radial-gradient(ellipse 80% 78% at 50% 52%, black 25%, transparent 88%)',
            WebkitMaskImage:
              'radial-gradient(ellipse 80% 78% at 50% 52%, black 25%, transparent 88%)',
          }}
        />
        {/* Degradado oscuro inferior para legibilidad de contador y CTA */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#020617] via-[#020617]/80 to-transparent" />
        {/* Línea de agua animada cubriendo el torso */}
        <svg
          className="absolute inset-x-0 bottom-16 sm:bottom-12 w-[120%] -left-[10%] h-14 text-[#00C2FF]/45 animate-pulse"
          viewBox="0 0 1200 60"
          preserveAspectRatio="none"
        >
          <path
            d="M0 30 Q 150 5 300 30 T 600 30 T 900 30 T 1200 30 L 1200 60 L 0 60 Z"
            fill="url(#waterWaveGrad)"
          />
          <defs>
            <linearGradient id="waterWaveGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00C2FF" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* CAPA 3 (Frente): Salpicaduras SVG y burbujas delante del nadador */}
      <div
        ref={splashLayerRef}
        className="pointer-events-none absolute inset-0 z-20 overflow-hidden"
        aria-hidden="true"
      >
        <svg
          className="absolute right-0 bottom-20 w-64 sm:w-96 text-[#00C2FF]/35"
          viewBox="0 0 300 220"
          fill="none"
        >
          <path
            d="M40 190 C70 140, 110 120, 160 135 C195 145, 230 110, 275 60"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
          />
          <circle cx="95" cy="110" r="4" fill="#00C2FF" fillOpacity="0.7" />
          <circle cx="185" cy="85" r="6" fill="#00C2FF" fillOpacity="0.55" />
          <circle cx="245" cy="120" r="3" fill="#FFFFFF" fillOpacity="0.8" />
          <circle cx="140" cy="165" r="5" fill="#0066FF" fillOpacity="0.7" />
        </svg>
        <svg
          className="absolute left-0 bottom-28 w-44 sm:w-72 text-[#00C2FF]/25"
          viewBox="0 0 200 140"
          fill="none"
        >
          <circle cx="30" cy="90" r="3.5" fill="#00C2FF" fillOpacity="0.6" />
          <circle cx="65" cy="55" r="5" fill="#FFFFFF" fillOpacity="0.5" />
          <circle cx="110" cy="105" r="4" fill="#00C2FF" fillOpacity="0.45" />
        </svg>
      </div>

      {/* Top Bar asimétrica: Edición + Fecha límite */}
      <header className="relative z-30 flex items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 border-l-4 border-[#00C2FF] pl-3">
          <span className="font-display italic font-extrabold uppercase tracking-wide text-sm sm:text-base text-white">
            Edición Fin de Año 2026
          </span>
          <span className="text-xs sm:text-sm text-[#00C2FF] font-semibold">• Ecuador</span>
        </div>
        <a
          href="#registro"
          className="hidden sm:inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-200 hover:text-[#00C2FF] transition-colors"
        >
          Cierre: 25 de diciembre
        </a>
      </header>

      {/* Bloque Principal Asimétrico: 100×100 Cromo (z-10) + Trazo SVG inclinado */}
      <div className="relative z-10 mt-1 mb-auto sm:my-auto py-1 sm:py-6 flex flex-col items-start text-left">
        <div ref={chromeRef} className="-mx-2 sm:-ml-4 lg:-ml-8 select-none w-[104%] bg-transparent shadow-none">
          <div className="chrome-shine-wrapper bg-transparent shadow-none">
            <h1 className="chrome-100x100 font-chrome uppercase leading-[0.80] tracking-tight text-[clamp(5.2rem,26vw,13rem)] bg-transparent shadow-none">
              100×100
            </h1>
            <div className="chrome-shine-bar" aria-hidden="true" />
            <div className="chrome-shine-bar-periodic" aria-hidden="true" />
          </div>
        </div>

        {/* Subtítulo sobre trazo de pintura azul inclinado (SVG) */}
        <div className="relative mt-1.5 sm:mt-3 inline-block max-w-full -rotate-2 origin-left">
          <svg
            className="absolute -inset-x-3 -inset-y-1.5 w-[calc(100%+24px)] h-[calc(100%+12px)] -z-10 overflow-visible"
            viewBox="0 0 420 56"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            <path
              ref={brushPathRef}
              d="M6 34 C45 18, 120 26, 200 22 C285 18, 355 24, 412 19"
              stroke="#0066FF"
              strokeWidth="44"
              strokeLinecap="round"
              fill="none"
              opacity="0.92"
            />
          </svg>
          <p className="font-display italic font-extrabold uppercase text-xl sm:text-3xl lg:text-4xl tracking-wide text-white px-2 py-0.5 drop-shadow-[0_2px_6px_rgba(2,6,23,0.85)]">
            THE ENDURANCE CHALLENGE
          </p>
        </div>

        <p className="mt-2.5 sm:mt-4 max-w-md text-sm sm:text-base text-slate-100 font-medium leading-snug drop-shadow-[0_2px_8px_rgba(2,6,23,0.95)]">
          <strong className="text-white">10.000 m</strong> o <strong className="text-white">5.000 m</strong>. Tú contra el cronómetro.
        </p>
      </div>

      {/* Zona inferior: Panel glass de cuenta regresiva + CTA flotante */}
      <div
        ref={bottomZoneRef}
        className="relative z-30 flex flex-col sm:flex-row items-stretch sm:items-end justify-between gap-3 pt-2"
      >
        <div className="bg-[#020617]/75 backdrop-blur-md border border-[#00C2FF]/35 px-3.5 py-2.5 sm:px-4 sm:py-3 shadow-[0_8px_32px_rgba(2,6,23,0.75)] flex flex-col items-center sm:items-start">
          <p className="text-[11px] sm:text-xs font-bold uppercase tracking-wider text-slate-200 mb-1.5">
            Cierre de inscripciones (25 dic)
          </p>
          <div className="flex items-center justify-center sm:justify-start gap-2 sm:gap-2.5" aria-label="Cuenta regresiva">
            <FlipUnit value={timeLeft.days} label="Días" />
            <span className="font-display font-bold text-xl text-[#00C2FF] -mt-4">:</span>
            <FlipUnit value={timeLeft.hours} label="Horas" />
            <span className="font-display font-bold text-xl text-[#00C2FF] -mt-4">:</span>
            <FlipUnit value={timeLeft.minutes} label="Min" />
            <span className="font-display font-bold text-xl text-[#00C2FF] -mt-4">:</span>
            <FlipUnit value={timeLeft.seconds} label="Seg" isSeconds />
          </div>
        </div>

        {/* Botón CTA con borde luminoso y efecto de ola al hover */}
        <button
          type="button"
          onClick={scrollToForm}
          className="group relative overflow-hidden w-full sm:w-auto min-h-[48px] bg-[#0066FF] hover:bg-[#0052cc] border border-[#00C2FF]/70 text-white font-display italic font-extrabold uppercase text-xl sm:text-2xl tracking-wide px-7 py-3 sm:px-9 sm:py-4 shadow-[0_0_24px_rgba(0,194,255,0.45)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00C2FF] focus-visible:ring-offset-2 focus-visible:ring-offset-[#020617] transition-transform active:scale-[0.98]"
        >
          <span
            className="pointer-events-none absolute inset-0 translate-y-full group-hover:translate-y-0 bg-gradient-to-t from-[#00C2FF] to-[#0066FF] transition-transform duration-300 ease-out"
            aria-hidden="true"
          />
          <span className="relative z-10 flex items-center justify-center gap-2">
            INSCRÍBETE AHORA
            <svg
              className="w-5 h-5 transition-transform duration-300 group-hover:translate-y-0.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
            >
              <path d="M12 5v14M5 12l7 7 7-7" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        </button>
      </div>
    </section>
  );
};
