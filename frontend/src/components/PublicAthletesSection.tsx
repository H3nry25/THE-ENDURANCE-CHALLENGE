import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search, Users, Award, X } from 'lucide-react';
import { highlightText } from '../utils/highlightText';

interface PublicAthlete {
  nombre: string;
  categoria: 'Hombres' | 'Mujeres';
  modalidad: '100x100' | '50x100';
  esDobleReto: boolean;
}

type GroupKey = '100x100_Hombres' | '100x100_Mujeres' | '50x100_Hombres' | '50x100_Mujeres';

interface PublicData {
  totalAtletas: number;
  metaInscritos: number;
  grupos: Record<GroupKey, PublicAthlete[]>;
}

const GROUPS: { key: GroupKey; label: string; shortLabel: string }[] = [
  { key: '100x100_Hombres', label: '100×100 Hombres', shortLabel: '100×100 H' },
  { key: '100x100_Mujeres', label: '100×100 Mujeres', shortLabel: '100×100 M' },
  { key: '50x100_Hombres', label: '50×100 Hombres', shortLabel: '50×100 H' },
  { key: '50x100_Mujeres', label: '50×100 Mujeres', shortLabel: '50×100 M' },
];

function normalizeStr(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function useCountUp(target: number, duration = 600): number {
  const [value, setValue] = useState(target);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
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
  }, [target]);

  return value;
}

export const PublicAthletesSection: React.FC = () => {
  const [data, setData] = useState<PublicData>({
    totalAtletas: 0,
    metaInscritos: 100,
    grupos: {
      '100x100_Hombres': [],
      '100x100_Mujeres': [],
      '50x100_Hombres': [],
      '50x100_Mujeres': [],
    },
  });
  const [activeTab, setActiveTab] = useState<GroupKey>('100x100_Hombres');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [sseLive, setSseLive] = useState(false);
  const [newKeys, setNewKeys] = useState<Set<string>>(new Set());
  const prevKeysRef = useRef<Set<string>>(new Set());
  const isFirstLoadRef = useRef(true);

  const fetchAthletes = async () => {
    try {
      const res = await fetch('/api/publico/inscritos');
      if (!res.ok) return;
      const json: PublicData = await res.json();

      const currentKeys = new Set<string>();
      const newlyAdded = new Set<string>();
      (Object.keys(json.grupos) as GroupKey[]).forEach((gKey) => {
        json.grupos[gKey].forEach((a) => {
          const k = `${gKey}:${a.nombre}`;
          currentKeys.add(k);
          if (!isFirstLoadRef.current && !prevKeysRef.current.has(k)) {
            newlyAdded.add(k);
          }
        });
      });

      prevKeysRef.current = currentKeys;
      isFirstLoadRef.current = false;

      if (newlyAdded.size > 0) {
        setNewKeys((prev) => new Set([...prev, ...newlyAdded]));
        window.setTimeout(() => {
          setNewKeys((prev) => {
            const next = new Set(prev);
            newlyAdded.forEach((k) => next.delete(k));
            return next;
          });
        }, 5000);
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

  const animatedTotal = useCountUp(data.totalAtletas);
  const currentGroupList = data.grupos[activeTab] || [];

  const filteredList = useMemo(() => {
    const tokens = normalizeStr(search).trim().split(/\s+/).filter(Boolean);
    if (tokens.length === 0) return currentGroupList;
    return currentGroupList.filter((a) => {
      const haystack = normalizeStr(
        `${a.nombre} ${a.categoria} ${a.modalidad} ${a.esDobleReto ? 'doble reto' : ''}`
      );
      return tokens.every((t) => haystack.includes(t));
    });
  }, [currentGroupList, search]);

  const progressPct = Math.min(
    100,
    Math.round((data.totalAtletas / Math.max(1, data.metaInscritos)) * 100)
  );

  return (
    <section
      id="inscritos"
      className="relative py-16 sm:py-24 px-4 sm:px-6 max-w-6xl mx-auto"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-6">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <span className="inline-block text-xs font-bold uppercase tracking-[0.22em] text-[#00C2FF]">
              Parrilla de Salida
            </span>
            <span
              className={`inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 border ${
                sseLive
                  ? 'border-[#00C2FF]/40 bg-[#00C2FF]/10 text-[#00C2FF]'
                  : 'border-slate-700 bg-slate-800/70 text-slate-400'
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  sseLive ? 'bg-[#00C2FF] animate-pulse' : 'bg-slate-500'
                }`}
              />
              {sseLive ? 'EN VIVO' : 'Reconectando…'}
            </span>
          </div>
          <h2 className="font-display italic font-extrabold uppercase text-3xl sm:text-5xl text-white tracking-tight">
            Atletas Inscritos
          </h2>
        </div>

        <div className="flex items-center gap-4 bg-[#071124]/90 border border-[#00C2FF]/40 px-5 py-3 shadow-[0_0_24px_rgba(0,194,255,0.12)] min-w-[220px]">
          <Users className="w-6 h-6 text-[#00C2FF] shrink-0" />
          <div className="flex-1">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Meta {data.metaInscritos}
              </span>
              <span className="font-display italic font-extrabold text-3xl text-white leading-none">
                {animatedTotal}
              </span>
            </div>
            <div className="w-full h-1.5 bg-slate-800 mt-2 overflow-hidden">
              <div
                className="h-full bg-gradient-to-r from-[#0066FF] to-[#00C2FF] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Buscador en vivo (solo datos públicos) */}
      <div className="relative mb-6">
        <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Busca tu nombre o modalidad (ej. Carlos 100x100)..."
          className="w-full bg-[#020617]/90 border border-slate-700/80 focus:border-[#00C2FF] pl-11 pr-20 py-3 text-sm sm:text-base text-white placeholder:text-slate-500 outline-none transition-colors"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
            aria-label="Limpiar búsqueda"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Pestañas deslizables en móvil */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 scrollbar-none">
        {GROUPS.map((g) => {
          const count = data.grupos[g.key]?.length || 0;
          const isActive = activeTab === g.key;
          return (
            <button
              key={g.key}
              type="button"
              onClick={() => setActiveTab(g.key)}
              className={`shrink-0 px-4 py-2.5 border text-left transition-all ${
                isActive
                  ? 'bg-[#0066FF]/25 border-[#00C2FF] text-white shadow-[0_0_18px_rgba(0,194,255,0.22)]'
                  : 'bg-[#071124]/70 border-slate-700/80 text-slate-300 hover:border-slate-500'
              }`}
            >
              <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider">
                <span className="sm:hidden">{g.shortLabel}</span>
                <span className="hidden sm:inline">{g.label}</span>
              </span>
              <span className="font-display italic font-extrabold text-lg text-[#00C2FF]">
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Parrilla de salida */}
      <div className="bg-[#071124]/85 border border-[#00C2FF]/30 p-4 sm:p-6 min-h-[220px] shadow-[0_0_30px_rgba(0,194,255,0.08)]">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-4">
          <span>
            Mostrando <strong className="text-white">{filteredList.length}</strong> de{' '}
            <strong className="text-white">{currentGroupList.length}</strong> en este grupo
          </span>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div
                key={idx}
                className="h-14 bg-slate-800/50 border border-slate-700/40 animate-pulse"
              />
            ))}
          </div>
        ) : filteredList.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 px-4">
            <Award className="w-10 h-10 text-[#00C2FF]/60 mb-3" />
            <p className="font-display italic font-bold uppercase text-xl text-white">
              {search.trim()
                ? 'No se encontraron atletas con ese filtro'
                : 'Sé el primero en la línea de salida'}
            </p>
            <p className="text-sm text-slate-400 mt-1">
              {search.trim()
                ? 'Prueba con otro nombre o revisa otra categoría.'
                : 'Completa el formulario de abajo para asegurar tu lugar.'}
            </p>
          </div>
        ) : (
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 max-h-[420px] overflow-y-auto pr-1">
            {filteredList.map((athlete, idx) => {
              const key = `${activeTab}:${athlete.nombre}`;
              const isNew = newKeys.has(key);
              const isMen = athlete.categoria === 'Hombres';
              return (
                <li
                  key={`${key}-${idx}`}
                  className={`flex items-center justify-between gap-3 bg-[#020617]/85 border px-3.5 py-3 transition-all duration-300 ${
                    isNew
                      ? 'border-[#00C2FF] shadow-[0_0_20px_rgba(0,194,255,0.35)] animate-pulse'
                      : 'border-slate-700/70 hover:border-[#00C2FF]/60 hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-display italic font-extrabold text-sm ${
                        isMen
                          ? 'bg-[#0066FF]/30 text-[#60A5FA] border border-[#0066FF]/60'
                          : 'bg-[#00C2FF]/20 text-[#00C2FF] border border-[#00C2FF]/50'
                      }`}
                    >
                      {getInitials(athlete.nombre)}
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-white truncate">
                        {highlightText(athlete.nombre, search)}
                      </p>
                      <span className="text-[11px] font-bold text-slate-400">
                        {athlete.modalidad === '100x100' ? '100×100' : '50×100'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {isNew && (
                      <span className="text-[10px] font-bold uppercase bg-[#00C2FF] text-[#020617] px-1.5 py-0.5">
                        NUEVO
                      </span>
                    )}
                    {athlete.esDobleReto && (
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-[#00C2FF]/15 text-[#00C2FF] border border-[#00C2FF]/40 px-2 py-0.5">
                        DOBLE RETO
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
};
