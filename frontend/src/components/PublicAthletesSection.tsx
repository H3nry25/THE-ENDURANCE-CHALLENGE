import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X, ArrowDown, Clock, Bell, CheckCircle2 } from 'lucide-react';
import { highlightText } from '../utils/highlightText';

// ============================================================================
// CONFIGURACIÓN DE TANDAS, URGENCIA Y CIERRE (editar aquí)
// ============================================================================
const CUPOS_POR_TANDA = 25;
const TANDA_ACTUAL = 1;

// Fecha opcional de apertura de la siguiente tanda (texto libre o fecha, ej: '25 de diciembre')
// Dejar en null si aún no hay fecha definida.
const FECHA_TANDA_SIGUIENTE: string | null = null;

// Fecha límite real de inscripciones (ISO 8601, ej: '2026-12-31T23:59:59-05:00')
// Dejar en null si aún no hay fecha límite definida.
const REGISTRATION_DEADLINE_ISO: string | null = null;

const URGENCY_THRESHOLDS = {
  FAST_PCT: 50, // <= 50% libres: "Se están llenando rápido"
  LOW_PCT: 20, // <= 20% libres: "Quedan pocos cupos" (ámbar)
  CRITICAL_SLOTS: 5, // <= 5 cupos libres: "¡Últimos cupos de la tanda X!" (coral + pulso)
};
// ============================================================================

interface PublicAthlete {
  nombre: string;
  categoria: 'Hombres' | 'Mujeres';
  modalidad: '100x100' | '50x100';
  esDobleReto: boolean;
  dorsal?: string | number;
  createdAt?: string;
}

type GroupKey = '100x100_Hombres' | '100x100_Mujeres' | '50x100_Hombres' | '50x100_Mujeres';
type FilterKey = 'ALL' | GroupKey;

interface PublicData {
  totalAtletas: number;
  metaInscritos: number;
  grupos: Record<GroupKey, PublicAthlete[]>;
}

interface MergedAthlete {
  nombre: string;
  groupKeys: GroupKey[];
  dorsal?: string | number;
  createdAt?: string;
}

const GROUPS: {
  key: GroupKey;
  label: string;
  shortLabel: string;
  hex: string;
  borderClass: string;
  textClass: string;
  dotClass: string;
  badgeClass: string;
  glowClass: string;
}[] = [
  {
    key: '100x100_Hombres',
    label: '100×100 Hombres',
    shortLabel: '100×100 H',
    hex: '#38BDF8',
    borderClass: 'border-[#38BDF8]/55',
    textClass: 'text-[#7DD3FC]',
    dotClass: 'bg-[#38BDF8]',
    badgeClass: 'bg-[#38BDF8]/15 text-[#7DD3FC] border-[#38BDF8]/45',
    glowClass: 'shadow-[0_0_8px_rgba(56,189,248,0.18)]',
  },
  {
    key: '100x100_Mujeres',
    label: '100×100 Mujeres',
    shortLabel: '100×100 M',
    hex: '#C084FC',
    borderClass: 'border-[#C084FC]/55',
    textClass: 'text-[#D8B4FE]',
    dotClass: 'bg-[#C084FC]',
    badgeClass: 'bg-[#C084FC]/15 text-[#D8B4FE] border-[#C084FC]/45',
    glowClass: 'shadow-[0_0_8px_rgba(192,132,252,0.18)]',
  },
  {
    key: '50x100_Hombres',
    label: '50×100 Hombres',
    shortLabel: '50×100 H',
    hex: '#4ADE80',
    borderClass: 'border-[#4ADE80]/50',
    textClass: 'text-[#86EFAC]',
    dotClass: 'bg-[#4ADE80]',
    badgeClass: 'bg-[#4ADE80]/15 text-[#86EFAC] border-[#4ADE80]/45',
    glowClass: 'shadow-[0_0_8px_rgba(74,222,128,0.16)]',
  },
  {
    key: '50x100_Mujeres',
    label: '50×100 Mujeres',
    shortLabel: '50×100 M',
    hex: '#FB923C',
    borderClass: 'border-[#FB923C]/50',
    textClass: 'text-[#FDBA74]',
    dotClass: 'bg-[#FB923C]',
    badgeClass: 'bg-[#FB923C]/15 text-[#FDBA74] border-[#FB923C]/45',
    glowClass: 'shadow-[0_0_8px_rgba(251,146,60,0.16)]',
  },
];

const GROUP_META = Object.fromEntries(GROUPS.map((g) => [g.key, g])) as Record<
  GroupKey,
  (typeof GROUPS)[number]
>;

const MOBILE_INITIAL_LIST = 12;

function normalizeStr(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function formatDorsal(num: number): string {
  return `#${String(num).padStart(3, '0')}`;
}

function formatRelativeTime(iso?: string): string | null {
  if (!iso) return null;
  const diffMs = Date.now() - new Date(iso).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return null;
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return 'hace un momento';
  if (mins < 60) return `hace ${mins} min`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} d`;
}

function usePrefersReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReduced(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
  return reduced;
}

function useCountUp(target: number, duration = 500, reduced = false): number {
  const [value, setValue] = useState(target);

  useEffect(() => {
    if (reduced) {
      setValue(target);
      return;
    }

    const start = value;
    const diff = target - start;
    if (diff === 0) return;

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(start + diff * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [target, reduced]);

  return value;
}

function useDeadlineCountdown(deadlineIso: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!deadlineIso) return;
    const targetMs = new Date(deadlineIso).getTime();
    if (Number.isNaN(targetMs)) return;

    const diffMs = targetMs - Date.now();
    const isUnder48h = diffMs > 0 && diffMs < 48 * 3600 * 1000;
    const intervalMs = isUnder48h ? 1000 : 60000;

    const id = window.setInterval(() => setNow(Date.now()), intervalMs);
    return () => window.clearInterval(id);
  }, [deadlineIso, now]);

  if (!deadlineIso) return null;
  const targetMs = new Date(deadlineIso).getTime();
  if (Number.isNaN(targetMs)) return null;

  const diff = Math.max(0, targetMs - now);
  if (diff === 0) return { expired: true, isUnder48h: true, text: 'CERRADAS' };

  const totalSecs = Math.floor(diff / 1000);
  const days = Math.floor(totalSecs / 86400);
  const hours = Math.floor((totalSecs % 86400) / 3600);
  const mins = Math.floor((totalSecs % 3600) / 60);
  const secs = totalSecs % 60;
  const isUnder48h = diff < 48 * 3600 * 1000;

  const pad = (n: number) => String(n).padStart(2, '0');
  const text = isUnder48h
    ? `${days > 0 ? `${days} d ` : ''}${pad(hours)} h ${pad(mins)} m ${pad(secs)} s`
    : `${days} d ${pad(hours)} h ${pad(mins)} m`;

  return { expired: false, isUnder48h, text };
}

export const PublicAthletesSection: React.FC = () => {
  const [data, setData] = useState<PublicData>({
    totalAtletas: 0,
    metaInscritos: CUPOS_POR_TANDA,
    grupos: {
      '100x100_Hombres': [],
      '100x100_Mujeres': [],
      '50x100_Hombres': [],
      '50x100_Mujeres': [],
    },
  });
  const [activeFilter, setActiveFilter] = useState<FilterKey>('ALL');
  const [search, setSearch] = useState('');
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sseLive, setSseLive] = useState(false);
  const [newNames, setNewNames] = useState<Set<string>>(new Set());
  const [showStickyBar, setShowStickyBar] = useState(false);

  // Estado para aviso de siguiente tanda cuando la actual se agota
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [notifyName, setNotifyName] = useState('');
  const [notifyContact, setNotifyContact] = useState('');
  const [notifySent, setNotifySent] = useState(false);

  const prevNamesRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef(true);
  const headerRef = useRef<HTMLDivElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const countdown = useDeadlineCountdown(REGISTRATION_DEADLINE_ISO);

  const fetchAthletes = async () => {
    try {
      const res = await fetch('/api/publico/inscritos');
      if (!res.ok) return;
      const json: PublicData = await res.json();

      const currentNames = new Set<string>();
      const newlyAdded = new Set<string>();
      (Object.keys(json.grupos) as GroupKey[]).forEach((gKey) => {
        json.grupos[gKey].forEach((a) => {
          const k = normalizeStr(a.nombre);
          currentNames.add(k);
          if (!isFirstLoadRef.current && !prevNamesRef.current.has(k)) {
            newlyAdded.add(k);
          }
        });
      });

      prevNamesRef.current = currentNames;
      isFirstLoadRef.current = false;

      if (newlyAdded.size > 0) {
        setNewNames((prev) => new Set([...prev, ...newlyAdded]));
        window.setTimeout(() => {
          setNewNames((prev) => {
            const next = new Set(prev);
            newlyAdded.forEach((k) => next.delete(k));
            return next;
          });
        }, 4000);
      }

      setData(json);
    } catch {
      // Silencioso en polling
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAthletes();

    const sse = new EventSource('/api/publico/events');
    sse.onopen = () => setSseLive(true);
    sse.onerror = () => setSseLive(false);
    sse.addEventListener('nueva_inscripcion', () => {
      fetchAthletes();
    });

    const fallbackInterval = window.setInterval(() => {
      if (!sseLive) fetchAthletes();
    }, 15000);

    const onVisibility = () => {
      if (document.visibilityState === 'visible') fetchAthletes();
    };
    const onFocus = () => fetchAthletes();
    const onLocalNew = () => fetchAthletes();

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);
    window.addEventListener('inscripcion:nueva', onLocalNew);

    return () => {
      sse.close();
      window.clearInterval(fallbackInterval);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('inscripcion:nueva', onLocalNew);
    };
  }, []);

  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return;
    let passedHeader = false;
    let formVisible = false;

    const update = () => setShowStickyBar(passedHeader && !formVisible);

    const headerObserver = new IntersectionObserver(
      ([entry]) => {
        passedHeader = !entry.isIntersecting && entry.boundingClientRect.top < 0;
        update();
      },
      { threshold: 0 }
    );

    const formEl = document.getElementById('inscripcion');
    const formObserver = formEl
      ? new IntersectionObserver(
          ([entry]) => {
            formVisible = entry.isIntersecting;
            update();
          },
          { threshold: 0.1 }
        )
      : null;

    if (headerRef.current) headerObserver.observe(headerRef.current);
    if (formEl && formObserver) formObserver.observe(formEl);

    return () => {
      headerObserver.disconnect();
      formObserver?.disconnect();
    };
  }, []);

  useEffect(() => {
    setMobileExpanded(false);
  }, [activeFilter, search]);

  // Unificar atletas: 1 casilla/tarjeta = 1 persona
  const mergedAthletes = useMemo<MergedAthlete[]>(() => {
    const map = new Map<string, MergedAthlete>();
    GROUPS.forEach((g) => {
      const list = data.grupos[g.key] || [];
      list.forEach((a) => {
        const normKey = normalizeStr(a.nombre);
        const existing = map.get(normKey);
        if (existing) {
          if (!existing.groupKeys.includes(g.key)) {
            existing.groupKeys.push(g.key);
          }
          if (!existing.dorsal && a.dorsal !== undefined) {
            existing.dorsal = a.dorsal;
          }
          if (!existing.createdAt && a.createdAt) {
            existing.createdAt = a.createdAt;
          }
        } else {
          map.set(normKey, {
            nombre: a.nombre,
            groupKeys: [g.key],
            dorsal: a.dorsal,
            createdAt: a.createdAt,
          });
        }
      });
    });

    const result = Array.from(map.values());
    if (newNames.size > 0) {
      result.sort((a, b) => {
        const aNew = newNames.has(normalizeStr(a.nombre)) ? 1 : 0;
        const bNew = newNames.has(normalizeStr(b.nombre)) ? 1 : 0;
        return bNew - aNew;
      });
    }
    return result;
  }, [data.grupos, newNames]);

  // Cálculo por tanda
  const slotOffset = (TANDA_ACTUAL - 1) * CUPOS_POR_TANDA;
  const previousTandasAthletes = useMemo(
    () => (slotOffset > 0 ? mergedAthletes.slice(0, slotOffset) : []),
    [mergedAthletes, slotOffset]
  );
  const currentTandaAthletes = useMemo(
    () => mergedAthletes.slice(slotOffset, slotOffset + CUPOS_POR_TANDA),
    [mergedAthletes, slotOffset]
  );

  const occupiedInTanda = currentTandaAthletes.length;
  const remainingSlots = Math.max(0, CUPOS_POR_TANDA - occupiedInTanda);
  const remainingPct = (remainingSlots / CUPOS_POR_TANDA) * 100;
  const animatedRemaining = useCountUp(remainingSlots, 500, reducedMotion);
  const progressPct = Math.min(100, Math.round((occupiedInTanda / CUPOS_POR_TANDA) * 100));
  const latestAthlete = currentTandaAthletes[0] || mergedAthletes[0];
  const nextSlotNumber = slotOffset + Math.min(CUPOS_POR_TANDA, occupiedInTanda + 1);

  const recent24hCount = useMemo(() => {
    const cutoff = Date.now() - 24 * 3600 * 1000;
    return mergedAthletes.filter(
      (a) => a.createdAt && new Date(a.createdAt).getTime() >= cutoff
    ).length;
  }, [mergedAthletes]);

  const urgency = useMemo(() => {
    if (remainingSlots === 0) {
      return {
        level: 'SOLD_OUT' as const,
        statusText: `TANDA ${TANDA_ACTUAL} AGOTADA`,
        ctaText: `TANDA ${TANDA_ACTUAL} AGOTADA`,
        counterColor: 'text-[#FB7185]',
        barColor: 'bg-[#FB7185]',
        freeSlotBorder: '',
        freeDotClass: 'bg-[#0B162C] border-slate-800',
        pulseCounter: false,
      };
    }
    if (remainingSlots <= URGENCY_THRESHOLDS.CRITICAL_SLOTS) {
      return {
        level: 'CRITICAL' as const,
        statusText: `¡Últimos cupos de la tanda ${TANDA_ACTUAL}!`,
        ctaText: 'ÚLTIMOS CUPOS · INSCRÍBETE',
        counterColor: 'text-[#FB7185]',
        barColor: 'bg-[#FB7185]',
        freeSlotBorder: 'border-[#FB7185]/45',
        freeDotClass: 'bg-[#FB7185]/15 border-[#FB7185]/60',
        pulseCounter: true,
      };
    }
    if (remainingPct <= URGENCY_THRESHOLDS.LOW_PCT) {
      return {
        level: 'LOW' as const,
        statusText: 'Quedan pocos cupos',
        ctaText: 'RESERVA ANTES DE QUE SE LLENE LA TANDA',
        counterColor: 'text-amber-400',
        barColor: 'bg-amber-400',
        freeSlotBorder: 'border-amber-400/40',
        freeDotClass: 'bg-amber-400/15 border-amber-400/55',
        pulseCounter: false,
      };
    }
    if (remainingPct <= URGENCY_THRESHOLDS.FAST_PCT) {
      return {
        level: 'FAST' as const,
        statusText: 'Se están llenando rápido',
        ctaText: 'ASEGURA TU CUPO',
        counterColor: 'text-amber-300',
        barColor: 'bg-[#00C2FF]',
        freeSlotBorder: '',
        freeDotClass: 'bg-[#0B162C] border-slate-800',
        pulseCounter: false,
      };
    }
    return {
      level: 'OPEN' as const,
      statusText: 'Inscripciones abiertas',
      ctaText: 'ASEGURA TU CUPO',
      counterColor: 'text-[#00C2FF]',
      barColor: 'bg-[#00C2FF]',
      freeSlotBorder: '',
      freeDotClass: 'bg-[#0B162C] border-slate-800',
      pulseCounter: false,
    };
  }, [remainingSlots, remainingPct]);

  const isFiltering = activeFilter !== 'ALL' || search.trim() !== '';

  const matchesFilter = (athlete: MergedAthlete): boolean => {
    if (activeFilter !== 'ALL' && !athlete.groupKeys.includes(activeFilter)) {
      return false;
    }
    const tokens = normalizeStr(search).trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return true;

    const modalLabels = athlete.groupKeys
      .map((gk) => `${GROUP_META[gk].label} ${GROUP_META[gk].shortLabel}`)
      .join(' ');
    const haystack = normalizeStr(`${athlete.nombre} ${modalLabels} ${athlete.dorsal ?? ''}`);
    return tokens.every((t) => haystack.includes(t));
  };

  const filteredTandaAthletes = useMemo(
    () => currentTandaAthletes.filter(matchesFilter),
    [currentTandaAthletes, activeFilter, search]
  );

  const mobileVisibleAthletes = mobileExpanded
    ? filteredTandaAthletes
    : filteredTandaAthletes.slice(0, MOBILE_INITIAL_LIST);

  const handleToggleFilter = (key: FilterKey) => {
    if (key === 'ALL') {
      setActiveFilter('ALL');
      return;
    }
    setActiveFilter((prev) => (prev === key ? 'ALL' : key));
  };

  const handleReserveSlot = (slotNumber: number) => {
    if (remainingSlots === 0) return;
    window.dispatchEvent(new CustomEvent('cupo:seleccionado', { detail: { slotNumber } }));
    const formEl = document.getElementById('inscripcion');
    if (formEl) {
      formEl.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
    }
  };

  const handleNotifySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifyName.trim() || !notifyContact.trim()) return;
    setNotifySent(true);
  };

  const isRecent24h = (athlete: MergedAthlete): boolean => {
    if (newNames.has(normalizeStr(athlete.nombre))) return true;
    if (!athlete.createdAt) return false;
    return Date.now() - new Date(athlete.createdAt).getTime() < 24 * 3600 * 1000;
  };

  const latestRelative = formatRelativeTime(latestAthlete?.createdAt);

  return (
    <section
      id="inscritos"
      className="relative py-10 md:py-16 px-4 md:px-6 max-w-6xl mx-auto"
    >
      {/* ENCABEZADO */}
      <div
        ref={headerRef}
        className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-4 md:mb-5"
      >
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-bold uppercase tracking-[0.2em] px-2 py-0.5 border border-[#00C2FF]/45 bg-[#00C2FF]/10 text-[#00C2FF]">
              TANDA {TANDA_ACTUAL}
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2 py-0.5 border ${
                sseLive
                  ? 'border-[#00C2FF]/35 bg-[#00C2FF]/10 text-[#00C2FF]'
                  : 'border-slate-700 bg-slate-800/60 text-slate-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  sseLive ? 'bg-[#00C2FF]' : 'bg-slate-500'
                }`}
              />
              {sseLive ? 'EN VIVO' : 'Reconectando…'}
            </span>
            <span className={`text-[11px] font-bold uppercase tracking-wider ${urgency.counterColor}`}>
              · {urgency.statusText}
            </span>
          </div>

          <h2 className="font-display italic font-extrabold uppercase text-2xl sm:text-4xl text-white tracking-tight leading-none">
            Atletas Inscritos
          </h2>

          <div className="space-y-0.5">
            {recent24hCount > 0 && (
              <p className="text-xs text-slate-300">
                <strong className="text-white">{recent24hCount}</strong>{' '}
                {recent24hCount === 1 ? 'atleta se inscribió' : 'atletas se inscribieron'} en las
                últimas 24 h
              </p>
            )}
            {latestAthlete && (
              <p className="text-xs text-slate-300 truncate">
                <strong className="text-white">{latestAthlete.nombre}</strong> acaba de asegurar su
                cupo{latestRelative ? ` (${latestRelative})` : ''}
              </p>
            )}
          </div>
        </div>

        {/* Contador "QUEDAN X CUPOS de Y en la tanda Z" + Barra + Botón */}
        <div className="flex flex-col sm:flex-row md:items-end gap-4 shrink-0">
          <div className="min-w-[210px]">
            {remainingSlots === 0 ? (
              <div className="font-display italic font-extrabold text-2xl sm:text-3xl text-[#FB7185] leading-none">
                TANDA {TANDA_ACTUAL} AGOTADA
              </div>
            ) : (
              <div>
                <div className="flex items-baseline gap-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    QUEDAN
                  </span>
                  <span
                    className={`font-display italic font-extrabold text-3xl sm:text-4xl leading-none ${
                      urgency.counterColor
                    } ${urgency.pulseCounter && !reducedMotion ? 'animate-pulse' : ''}`}
                  >
                    {animatedRemaining}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    CUPOS
                  </span>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  de {CUPOS_POR_TANDA} en la tanda {TANDA_ACTUAL}
                </p>
              </div>
            )}

            <div className="flex items-center gap-2 mt-1.5">
              <div className="flex-1 h-1 bg-slate-800 overflow-hidden">
                <div
                  className={`h-full transition-all duration-300 ${urgency.barColor}`}
                  style={{ width: `${progressPct}%` }}
                />
              </div>
              <span className="text-[11px] font-bold text-slate-300 shrink-0">
                {progressPct}%
              </span>
            </div>

            {countdown && (
              <div
                className={`mt-1.5 inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider ${
                  countdown.isUnder48h ? 'text-amber-400' : 'text-slate-300'
                }`}
              >
                <Clock className="w-3 h-3 shrink-0" />
                <span>
                  {countdown.expired ? 'INSCRIPCIONES CERRADAS' : `CIERRAN EN ${countdown.text}`}
                </span>
              </div>
            )}
          </div>

          {remainingSlots > 0 && (
            <a
              href="#inscripcion"
              className="w-full md:w-auto h-12 md:h-auto inline-flex items-center justify-center gap-2 bg-[#0066FF] hover:bg-[#0077FF] border border-[#00C2FF]/45 text-white font-display italic font-extrabold uppercase text-xs sm:text-sm px-5 md:py-2.5 transition-colors duration-200"
            >
              <span>{urgency.ctaText}</span>
              <ArrowDown className="w-4 h-4 shrink-0" />
            </a>
          )}
        </div>
      </div>

      {/* FILTROS Y BÚSQUEDA */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-2.5 mb-4">
        <div className="relative flex-1 lg:max-w-xs">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar atleta o modalidad..."
            className="w-full h-11 md:h-9 bg-[#020617]/80 border border-slate-800 focus:border-[#00C2FF]/60 pl-9 pr-9 text-base md:text-xs text-white placeholder:text-slate-400 outline-none transition-colors duration-200"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
              aria-label="Limpiar búsqueda"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="relative">
          <div className="flex items-center gap-1.5 flex-nowrap overflow-x-auto scrollbar-none pr-6 md:pr-0">
            <button
              type="button"
              onClick={() => handleToggleFilter('ALL')}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 border text-[11px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                activeFilter === 'ALL'
                  ? 'bg-slate-800/60 border-slate-400 text-white'
                  : 'bg-transparent border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              <span>Todos</span>
              <span className="font-display italic font-extrabold text-xs text-slate-200">
                {occupiedInTanda}
              </span>
            </button>

            {GROUPS.map((g) => {
              const count = currentTandaAthletes.filter((a) => a.groupKeys.includes(g.key)).length;
              const isActive = activeFilter === g.key;
              return (
                <button
                  key={g.key}
                  type="button"
                  onClick={() => handleToggleFilter(g.key)}
                  className={`shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 border text-[11px] font-bold uppercase tracking-wider transition-colors duration-200 ${
                    isActive
                      ? `bg-slate-800/60 ${g.borderClass} text-white`
                      : 'bg-transparent border-slate-800 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${g.dotClass}`} />
                  <span>{g.shortLabel}</span>
                  <span className="font-display italic font-extrabold text-xs text-slate-200">
                    {count}
                  </span>
                </button>
              );
            })}

            {isFiltering && (
              <button
                type="button"
                onClick={() => {
                  setActiveFilter('ALL');
                  setSearch('');
                }}
                className="shrink-0 text-[11px] text-[#00C2FF] hover:underline px-1.5"
              >
                Limpiar
              </button>
            )}
          </div>
          <div
            aria-hidden="true"
            className="md:hidden pointer-events-none absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[#020617] to-transparent"
          />
        </div>
      </div>

      {/* =========================================================
          VISTA MÓVIL (< 768px): MAPA DE PUNTOS (5 cols) + LISTA
         ========================================================= */}
      <div className="md:hidden space-y-4">
        <div className="bg-[#040B18]/80 border border-slate-800/80 p-3">
          <div className="flex items-center justify-between text-[11px] text-slate-300 mb-2">
            <span className="font-bold uppercase tracking-wider">
              Mapa de cupos · Tanda {TANDA_ACTUAL}
            </span>
            <span>
              Quedan <strong className={urgency.counterColor}>{remainingSlots}</strong> de{' '}
              {CUPOS_POR_TANDA}
            </span>
          </div>
          <div className="grid grid-cols-5 gap-2 justify-items-center max-w-[220px] mx-auto py-1">
            {Array.from({ length: CUPOS_POR_TANDA }).map((_, idx) => {
              const athlete = currentTandaAthletes[idx];
              if (!athlete) {
                return (
                  <span
                    key={idx}
                    className={`w-3 h-3 rounded-full border ${urgency.freeDotClass} ${
                      isFiltering ? 'opacity-25' : 'opacity-100'
                    }`}
                  />
                );
              }

              const isMatch = !isFiltering || matchesFilter(athlete);
              const c1 = GROUP_META[athlete.groupKeys[0]].hex;
              const c2 = athlete.groupKeys[1] ? GROUP_META[athlete.groupKeys[1]].hex : c1;

              return (
                <span
                  key={idx}
                  style={{
                    background:
                      athlete.groupKeys.length > 1
                        ? `linear-gradient(135deg, ${c1} 50%, ${c2} 50%)`
                        : c1,
                    boxShadow: isMatch ? `0 0 6px ${c1}80` : 'none',
                  }}
                  className={`w-3 h-3 rounded-full transition-opacity duration-200 ${
                    isMatch ? 'opacity-100' : 'opacity-25'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {loading ? (
          <div className="space-y-2">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div key={idx} className="h-14 bg-slate-900/60 border border-slate-800/50" />
            ))}
          </div>
        ) : filteredTandaAthletes.length === 0 ? (
          <div className="text-center py-6 px-4 border border-slate-800/80 bg-[#040B18]/70">
            <p className="text-sm text-slate-300">
              {isFiltering
                ? 'Nadie aún en esta categoría. ¿Serás el primero?'
                : 'Sé el primero en la línea de salida.'}
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {mobileVisibleAthletes.map((athlete, idx) => {
              const dorsal = athlete.dorsal
                ? `#${athlete.dorsal}`
                : formatDorsal(slotOffset + idx + 1);
              const isNew = isRecent24h(athlete);

              return (
                <div
                  key={`${athlete.nombre}-${idx}`}
                  className="flex items-center justify-between gap-2 min-h-[54px] px-3.5 py-2.5 border border-slate-800 bg-[#071124]/85"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-display italic font-bold text-xs text-slate-400 shrink-0">
                      {dorsal}
                    </span>
                    <span className="font-semibold text-[15px] text-white truncate">
                      {highlightText(athlete.nombre, search)}
                    </span>
                  </div>

                  <div className="flex items-center gap-1 shrink-0">
                    {isNew && (
                      <span className="text-[11px] font-bold uppercase bg-[#00C2FF] text-[#020617] px-1.5 py-0.5">
                        NUEVO
                      </span>
                    )}
                    {athlete.groupKeys.map((gk) => (
                      <span
                        key={gk}
                        className={`text-[11px] font-bold uppercase px-1.5 py-0.5 border ${GROUP_META[gk].badgeClass}`}
                      >
                        {GROUP_META[gk].shortLabel}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })}

            {!mobileExpanded && filteredTandaAthletes.length > MOBILE_INITIAL_LIST && (
              <button
                type="button"
                onClick={() => setMobileExpanded(true)}
                className="w-full h-11 border border-slate-700 bg-[#040B18]/80 text-xs font-bold uppercase tracking-wider text-[#00C2FF] hover:border-[#00C2FF]/50 transition-colors"
              >
                Ver todos ({filteredTandaAthletes.length})
              </button>
            )}
          </div>
        )}

        {remainingSlots > 0 && (
          <div className="flex items-center justify-between gap-3 p-3.5 border border-dashed border-[#00C2FF]/60 bg-[#00C2FF]/5">
            <div className="min-w-0">
              <p className="font-display italic font-extrabold uppercase text-sm text-white">
                {formatDorsal(nextSlotNumber)} · TU CUPO TE ESPERA
              </p>
            </div>
            <a
              href="#inscripcion"
              className="shrink-0 inline-flex items-center justify-center h-10 px-4 bg-[#0066FF] hover:bg-[#0077FF] border border-[#00C2FF]/45 text-white font-display italic font-extrabold uppercase text-xs transition-colors"
            >
              Inscribirme
            </a>
          </div>
        )}
      </div>

      {/* =========================================================
          VISTA DESKTOP (>= 768px): PARRILLA DE TANDA (5 cols × 5 filas)
         ========================================================= */}
      <div className="hidden md:block bg-[#040B18]/90 border border-slate-800/90 p-4">
        {loading ? (
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: CUPOS_POR_TANDA }).map((_, idx) => (
              <div key={idx} className="h-12 bg-slate-900/60 border border-slate-800/50" />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-2">
            {Array.from({ length: CUPOS_POR_TANDA }).map((_, idx) => {
              const slotNumber = slotOffset + idx + 1;
              const dorsalLabel = formatDorsal(slotNumber);
              const athlete = currentTandaAthletes[idx];

              if (athlete) {
                const primaryGroup = GROUP_META[athlete.groupKeys[0]];
                const isNew = isRecent24h(athlete);
                const isMatch = !isFiltering || matchesFilter(athlete);
                const tooltip = `${athlete.nombre} · ${athlete.groupKeys
                  .map((gk) => GROUP_META[gk].label)
                  .join(' + ')}`;

                return (
                  <div
                    key={slotNumber}
                    title={tooltip}
                    className={`group relative flex items-center justify-between gap-2 h-12 px-3 border bg-[#071124]/90 transition-all duration-200 select-none ${
                      primaryGroup.borderClass
                    } ${primaryGroup.glowClass} ${
                      isMatch ? 'opacity-100 hover:bg-[#0B1933]' : 'opacity-25'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="font-display italic font-bold text-[11px] text-slate-400 shrink-0">
                        {athlete.dorsal ? `#${athlete.dorsal}` : dorsalLabel}
                      </span>
                      <span
                        className={`font-semibold text-xs truncate ${primaryGroup.textClass}`}
                      >
                        {highlightText(athlete.nombre, search)}
                      </span>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      {isNew && (
                        <span
                          title="Inscrito recientemente"
                          className="w-1.5 h-1.5 rounded-full bg-[#00C2FF]"
                        />
                      )}
                      {athlete.groupKeys.map((gk) => (
                        <span
                          key={gk}
                          className={`w-2 h-2 rounded-full ${GROUP_META[gk].dotClass}`}
                        />
                      ))}
                    </div>
                  </div>
                );
              }

              return (
                <button
                  key={slotNumber}
                  type="button"
                  onClick={() => handleReserveSlot(slotNumber)}
                  title={`${dorsalLabel} · Reservar`}
                  className={`group relative flex items-center justify-center h-12 border bg-[#060D1E]/60 text-slate-600 hover:border-[#00C2FF]/45 hover:bg-[#00C2FF]/5 hover:text-[#00C2FF]/90 transition-all duration-200 ${
                    urgency.freeSlotBorder || 'border-slate-800/60'
                  } ${isFiltering ? 'opacity-25' : 'opacity-100'}`}
                >
                  <span className="font-display italic text-xs leading-none group-hover:hidden">
                    {dorsalLabel}
                  </span>
                  <span className="hidden group-hover:block text-[11px] font-bold uppercase tracking-wider leading-none">
                    {dorsalLabel} · Reservar
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* BLOQUE DE SIGUIENTE TANDA CUANDO SE AGOTA LA ACTUAL */}
      {remainingSlots === 0 && (
        <div className="mt-4 bg-[#071124]/90 border border-[#00C2FF]/35 p-4 sm:p-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-display italic font-extrabold uppercase text-base sm:text-lg text-white">
                Se abre la tanda {TANDA_ACTUAL + 1}
              </p>
              <p className="text-xs text-slate-300 mt-0.5">
                {FECHA_TANDA_SIGUIENTE
                  ? `Apertura programada: ${FECHA_TANDA_SIGUIENTE}`
                  : 'Déjanos tus datos y te avisamos en cuanto se habiliten los nuevos cupos.'}
              </p>
            </div>

            {!notifyOpen && !notifySent && (
              <button
                type="button"
                onClick={() => setNotifyOpen(true)}
                className="shrink-0 inline-flex items-center justify-center gap-2 h-10 px-4 bg-[#0066FF] hover:bg-[#0077FF] border border-[#00C2FF]/45 text-white font-display italic font-extrabold uppercase text-xs transition-colors"
              >
                <Bell className="w-3.5 h-3.5" />
                <span>Avísame cuando abra</span>
              </button>
            )}
          </div>

          {notifyOpen && !notifySent && (
            <form
              onSubmit={handleNotifySubmit}
              className="mt-4 pt-4 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2.5"
            >
              <input
                type="text"
                required
                value={notifyName}
                onChange={(e) => setNotifyName(e.target.value)}
                placeholder="Tu nombre"
                className="h-10 bg-[#020617]/90 border border-slate-700 focus:border-[#00C2FF] px-3 text-sm text-white placeholder:text-slate-400 outline-none"
              />
              <input
                type="text"
                required
                value={notifyContact}
                onChange={(e) => setNotifyContact(e.target.value)}
                placeholder="WhatsApp o correo"
                className="h-10 bg-[#020617]/90 border border-slate-700 focus:border-[#00C2FF] px-3 text-sm text-white placeholder:text-slate-400 outline-none"
              />
              <button
                type="submit"
                className="h-10 bg-[#0066FF] hover:bg-[#0077FF] border border-[#00C2FF]/45 text-white font-display italic font-extrabold uppercase text-xs transition-colors"
              >
                Notificarme
              </button>
            </form>
          )}

          {notifySent && (
            <div className="mt-3 flex items-center gap-2 text-xs text-[#4ADE80]">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>¡Listo, {notifyName}! Te avisaremos apenas abra la tanda {TANDA_ACTUAL + 1}.</span>
            </div>
          )}
        </div>
      )}

      {/* ATLETAS DE TANDAS ANTERIORES (cuando TANDA_ACTUAL > 1) */}
      {previousTandasAthletes.length > 0 && (
        <div className="mt-6 pt-5 border-t border-slate-800/80">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-300 mb-3">
            Ya están en la línea de salida ({previousTandasAthletes.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {previousTandasAthletes.map((athlete, idx) => (
              <span
                key={`${athlete.nombre}-${idx}`}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-slate-800 bg-[#040B18]/80 text-xs text-slate-300"
              >
                <span className="font-display italic font-bold text-[11px] text-slate-400">
                  {athlete.dorsal ? `#${athlete.dorsal}` : formatDorsal(idx + 1)}
                </span>
                <span>{athlete.nombre}</span>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* BARRA FIJA INFERIOR EN MÓVIL */}
      {showStickyBar && remainingSlots > 0 && (
        <div className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-[#020617]/95 backdrop-blur-md border-t border-slate-800 px-4 py-2.5 flex items-center justify-between gap-3">
          <span className="text-xs font-bold text-white">
            Quedan <strong className={urgency.counterColor}>{remainingSlots}</strong> cupos · Tanda{' '}
            {TANDA_ACTUAL}
          </span>
          <a
            href="#inscripcion"
            className="inline-flex items-center justify-center h-10 px-4 bg-[#0066FF] hover:bg-[#0077FF] border border-[#00C2FF]/45 text-white font-display italic font-extrabold uppercase text-xs transition-colors"
          >
            Inscribirme
          </a>
        </div>
      )}
    </section>
  );
};
