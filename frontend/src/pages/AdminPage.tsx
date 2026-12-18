import React, { useEffect, useMemo, useState } from 'react';
import {
  LogOut,
  Users,
  DollarSign,
  Shirt,
  Calendar,
  Download,
  Printer,
  MessageCircle,
  X,
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { AdminCharts, type KpisData } from '../components/admin/AdminCharts';
import { AdminLogistics, type DeletedItem } from '../components/admin/AdminLogistics';
import { AdminTableSection, type ViewMode } from '../components/admin/AdminTableSection';

interface InscripcionRow {
  inscripcion_id: string;
  atleta_id: string;
  inscripcion_created_at: string;
  modalidad: '100x100' | '50x100';
  precio: string | number;
  estado_pago: 'pendiente' | 'pagado' | 'cancelado';
  nombres: string;
  cedula: string;
  telefono: string;
  correo: string | null;
  categoria: 'Hombres' | 'Mujeres';
  talla: 'XS' | 'S' | 'M' | 'L' | 'XL';
  camiseta_entregada: boolean;
  notas: string | null;
  es_doble_reto: boolean;
}

type TabKey = 'categoria' | 'tabla' | 'graficos' | 'logistica';

export const AdminPage: React.FC = () => {
  const [authChecked, setAuthChecked] = useState(false);
  const [authenticated, setAuthenticated] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [loginError, setLoginError] = useState('');
  const [loggingIn, setLoggingIn] = useState(false);

  const [activeTab, setActiveTab] = useState<TabKey>('categoria');
  const [kpis, setKpis] = useState<KpisData | null>(null);
  const [grupos, setGrupos] = useState<Record<string, InscripcionRow[]>>({});
  const [cancelados, setCancelados] = useState<InscripcionRow[]>([]);
  const [tableItems, setTableItems] = useState<InscripcionRow[]>([]);
  const [tableTotal, setTableTotal] = useState(0);
  const [tableSummary, setTableSummary] = useState({
    totalFiltrado: 0,
    dineroFiltrado: 0,
    dobleRetoFiltrado: 0,
  });
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [eliminados, setEliminados] = useState<DeletedItem[]>([]);
  const [sseLive, setSseLive] = useState(false);
  const [newIds, setNewIds] = useState<Set<string>>(new Set());
  const prevIdsRef = React.useRef<Set<string>>(new Set());
  const isFirstTableLoadRef = React.useRef(true);
  const searchInputRef = React.useRef<HTMLInputElement>(null);

  // Vista: en móvil por defecto tarjetas
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 1024 ? 'tarjetas' : 'tabla'
  );

  // Buscador universal con debounce
  const [searchInput, setSearchInput] = useState('');
  const [search, setSearch] = useState('');
  const [fModalidad, setFModalidad] = useState('');
  const [fCategoria, setFCategoria] = useState('');
  const [fTalla] = useState('');
  const [fEstado, setFEstado] = useState('');
  const [fDobleReto] = useState(false);
  const [sortCol, setSortCol] = useState('fecha');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');

  // Panel lateral ficha
  const [selectedRow, setSelectedRow] = useState<InscripcionRow | null>(null);
  const [editNotes, setEditNotes] = useState('');

  // Meta noindex
  useEffect(() => {
    const meta = document.createElement('meta');
    meta.name = 'robots';
    meta.content = 'noindex, nofollow';
    document.head.appendChild(meta);
    return () => {
      document.head.removeChild(meta);
    };
  }, []);

  const checkAuth = async () => {
    try {
      const res = await fetch('/api/auth/me');
      setAuthenticated(res.ok);
    } catch {
      setAuthenticated(false);
    } finally {
      setAuthChecked(true);
    }
  };

  useEffect(() => {
    checkAuth();
  }, []);

  const loadAllData = async () => {
    try {
      const [kRes, cRes, eRes] = await Promise.all([
        fetch('/api/admin/kpis'),
        fetch('/api/admin/por-categoria'),
        fetch('/api/admin/eliminados'),
      ]);
      if (kRes.ok) setKpis(await kRes.json());
      if (cRes.ok) {
        const cData = await cRes.json();
        setGrupos(cData.grupos || {});
        setCancelados(cData.cancelados || []);
      }
      if (eRes.ok) {
        const eData = await eRes.json();
        setEliminados(eData.items || []);
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 200);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.key === '/' &&
        document.activeElement?.tagName !== 'INPUT' &&
        document.activeElement?.tagName !== 'TEXTAREA'
      ) {
        e.preventDefault();
        setActiveTab('tabla');
        window.setTimeout(() => searchInputRef.current?.focus(), 50);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const loadTable = async () => {
    const params = new URLSearchParams({
      page: String(page),
      limit: '25',
      sort: sortCol,
      dir: sortDir,
    });
    if (search) params.set('search', search);
    if (fModalidad) params.set('modalidad', fModalidad);
    if (fCategoria) params.set('categoria', fCategoria);
    if (fTalla) params.set('talla', fTalla);
    if (fEstado) params.set('estado_pago', fEstado);
    if (fDobleReto) params.set('doble_reto', 'true');

    const res = await fetch(`/api/admin/inscripciones?${params.toString()}`);
    if (res.ok) {
      const data = await res.json();
      const items: InscripcionRow[] = data.items || [];
      const currentIds = new Set(items.map((i) => i.inscripcion_id));
      if (!isFirstTableLoadRef.current) {
        const added = items
          .filter((i) => !prevIdsRef.current.has(i.inscripcion_id))
          .map((i) => i.inscripcion_id);
        if (added.length > 0) {
          setNewIds((prev) => new Set([...prev, ...added]));
          window.setTimeout(() => {
            setNewIds((prev) => {
              const next = new Set(prev);
              added.forEach((id) => next.delete(id));
              return next;
            });
          }, 5000);
        }
      }
      prevIdsRef.current = currentIds;
      isFirstTableLoadRef.current = false;

      setTableItems(items);
      setTableTotal(data.total || 0);
      if (data.summary) setTableSummary(data.summary);
      setTotalPages(data.totalPages || 1);
    }
  };

  useEffect(() => {
    if (!authenticated) return;
    loadAllData();
    loadTable();

    const sse = new EventSource('/api/admin/events');
    sse.onopen = () => setSseLive(true);
    sse.onerror = () => setSseLive(false);
    sse.addEventListener('nueva_inscripcion', () => {
      loadAllData();
      loadTable();
    });

    const onVisibility = () => {
      if (document.visibilityState === 'visible') {
        loadAllData();
        loadTable();
      }
    };
    const onFocus = () => {
      loadAllData();
      loadTable();
    };
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('focus', onFocus);

    return () => {
      sse.close();
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('focus', onFocus);
    };
  }, [authenticated]);

  useEffect(() => {
    if (!authenticated) return;
    loadTable();
  }, [authenticated, page, search, fModalidad, fCategoria, fTalla, fEstado, fDobleReto, sortCol, sortDir]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoggingIn(true);
    setLoginError('');
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLoginError(data.error || 'Usuario o contraseña incorrectos');
        return;
      }
      setAuthenticated(true);
    } catch {
      setLoginError('Error de conexión');
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setAuthenticated(false);
  };

  const updatePago = async (id: string, estado_pago: 'pendiente' | 'pagado' | 'cancelado') => {
    await fetch(`/api/admin/inscripciones/${id}/pago`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado_pago }),
    });
    loadAllData();
    loadTable();
  };

  const toggleShirt = async (atletaId: string, current: boolean) => {
    await fetch(`/api/admin/atletas/${atletaId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ camiseta_entregada: !current }),
    });
    loadAllData();
    loadTable();
  };

  const saveNotes = async () => {
    if (!selectedRow) return;
    await fetch(`/api/admin/atletas/${selectedRow.atleta_id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ notas: editNotes }),
    });
    setSelectedRow({ ...selectedRow, notas: editNotes });
    loadTable();
  };

  const deleteInscripcion = async (id: string) => {
    if (!window.confirm('¿Seguro que deseas eliminar esta inscripción? Podrás restaurarla desde Eliminados.')) {
      return;
    }
    await fetch(`/api/admin/inscripciones/${id}`, { method: 'DELETE' });
    setSelectedRow(null);
    loadAllData();
    loadTable();
  };

  const restoreInscripcion = async (id: string) => {
    await fetch(`/api/admin/inscripciones/${id}/restaurar`, { method: 'POST' });
    loadAllData();
    loadTable();
  };

  const exportRows = (rows: InscripcionRow[], filename: string, format: 'xlsx' | 'csv') => {
    const mapped = rows.map((r, i) => ({
      '#': i + 1,
      Nombre: r.nombres,
      Cedula: r.cedula,
      Telefono: r.telefono,
      Correo: r.correo || '',
      Modalidad: r.modalidad === '100x100' ? '100×100' : '50×100',
      DobleReto: r.es_doble_reto ? 'Sí' : 'No',
      Categoria: r.categoria,
      Talla: r.talla,
      PrecioUSD: Number(r.precio),
      EstadoPago: r.estado_pago,
      CamisetaEntregada: r.camiseta_entregada ? 'Sí' : 'No',
      Fecha: new Date(r.inscripcion_created_at).toLocaleString('es-EC', {
        timeZone: 'America/Guayaquil',
      }),
    }));
    const ws = XLSX.utils.json_to_sheet(mapped);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Inscritos');
    if (format === 'csv') {
      XLSX.writeFile(wb, `${filename}.csv`, { bookType: 'csv' });
    } else {
      XLSX.writeFile(wb, `${filename}.xlsx`);
    }
  };

  const pendientesPago = useMemo(() => {
    const all = Object.values(grupos).flat();
    return all
      .filter((r) => r.estado_pago === 'pendiente')
      .map((r) => ({
        inscripcion_id: r.inscripcion_id,
        nombres: r.nombres,
        telefono: r.telefono,
        modalidad: r.modalidad,
        precio: Number(r.precio),
      }));
  }, [grupos]);

  if (!authChecked) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center text-slate-400">
        Verificando sesión...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <div className="min-h-screen bg-[#020617] flex items-center justify-center px-4">
        <form
          onSubmit={handleLogin}
          className="w-full max-w-md bg-[#071124]/95 border border-[#00C2FF]/40 p-8 shadow-[0_0_40px_rgba(0,194,255,0.15)] space-y-5"
        >
          <div>
            <span className="text-xs font-bold uppercase tracking-[0.2em] text-[#00C2FF]">
              100×100 Endurance
            </span>
            <h1 className="font-display italic font-extrabold uppercase text-3xl text-white mt-1">
              Panel Administrativo
            </h1>
          </div>

          {loginError && (
            <div className="bg-rose-500/15 border border-rose-500/50 text-rose-300 text-sm px-4 py-2.5">
              {loginError}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Usuario
            </label>
            <input
              type="text"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              className="w-full bg-[#020617] border border-slate-700 focus:border-[#00C2FF] px-4 py-2.5 text-white outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              Contraseña
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              className="w-full bg-[#020617] border border-slate-700 focus:border-[#00C2FF] px-4 py-2.5 text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loggingIn}
            className="w-full bg-[#0066FF] hover:bg-[#0052cc] text-white font-display italic font-extrabold uppercase text-xl py-3 shadow-[0_0_20px_rgba(0,102,255,0.4)] transition-colors"
          >
            {loggingIn ? 'INGRESANDO...' : 'INGRESAR'}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020617] text-slate-100 pb-16">
      {/* Header */}
      <header className="border-b border-[#00C2FF]/20 bg-[#071124]/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-[#00C2FF]">
                100×100 THE ENDURANCE CHALLENGE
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
            <h1 className="font-display italic font-extrabold uppercase text-2xl text-white">
              Centro de Control
            </h1>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 border border-slate-700 hover:border-rose-500/60 px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-slate-300 hover:text-rose-300"
          >
            <LogOut className="w-4 h-4" />
            Salir
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 pt-6 space-y-6">
        {/* KPIs */}
        {kpis && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400 uppercase font-bold">
                <span>Atletas / Inscripciones</span>
                <Users className="w-4 h-4 text-[#00C2FF]" />
              </div>
              <p className="font-display italic font-extrabold text-3xl text-white mt-2">
                {kpis.atletasUnicos}{' '}
                <span className="text-lg text-[#00C2FF]">/ {kpis.totalInscripciones}</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">
                100×100: {kpis.modalidades.solo_100x100} • 50×100: {kpis.modalidades.solo_50x100} • Doble: {kpis.modalidades.ambas}
              </p>
            </div>

            <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400 uppercase font-bold">
                <span>Recaudación (USD)</span>
                <DollarSign className="w-4 h-4 text-emerald-400" />
              </div>
              <p className="font-display italic font-extrabold text-3xl text-emerald-400 mt-2">
                ${kpis.dinero.cobrado}{' '}
                <span className="text-sm text-slate-400 font-sans font-normal">
                  / ${kpis.dinero.esperado} esperado
                </span>
              </p>
              <p className="text-xs text-amber-400 mt-1">Pendiente: ${kpis.dinero.pendiente}</p>
            </div>

            <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400 uppercase font-bold">
                <span>Camisetas por entregar</span>
                <Shirt className="w-4 h-4 text-[#00C2FF]" />
              </div>
              <p className="font-display italic font-extrabold text-3xl text-white mt-2">
                {kpis.camisetasPorEntregar}
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Hombres: {kpis.categorias.Hombres} • Mujeres: {kpis.categorias.Mujeres}
              </p>
            </div>

            <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-4">
              <div className="flex items-center justify-between text-xs text-slate-400 uppercase font-bold">
                <span>Ritmo y Cierre (25 Dic)</span>
                <Calendar className="w-4 h-4 text-[#00C2FF]" />
              </div>
              <p className="font-display italic font-extrabold text-3xl text-white mt-2">
                {kpis.diasParaCierre} <span className="text-base text-slate-400">días</span>
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Hoy: {kpis.hoy} • Últimos 7d: {kpis.ultimos7Dias}
              </p>
            </div>
          </div>
        )}

        {/* Navegación de pestañas */}
        <div className="flex gap-2 overflow-x-auto pb-1 border-b border-slate-800">
          {(
            [
              ['categoria', 'Por categoría'],
              ['tabla', 'Inscripciones'],
              ['graficos', 'Gráficos'],
              ['logistica', 'Logística y Extras'],
            ] as [TabKey, string][]
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setActiveTab(key)}
              className={`shrink-0 px-4 py-2.5 text-xs sm:text-sm font-bold uppercase tracking-wider border-b-2 transition-colors ${
                activeTab === key
                  ? 'border-[#00C2FF] text-[#00C2FF]'
                  : 'border-transparent text-slate-400 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* TAB 1: POR CATEGORÍA */}
        {activeTab === 'categoria' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {[
                { key: '100x100_Hombres', title: '100×100 Hombres' },
                { key: '100x100_Mujeres', title: '100×100 Mujeres' },
                { key: '50x100_Hombres', title: '50×100 Hombres' },
                { key: '50x100_Mujeres', title: '50×100 Mujeres' },
              ].map((g) => {
                const list = grupos[g.key] || [];
                return (
                  <div key={g.key} className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5">
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <div>
                        <h3 className="font-display italic font-extrabold uppercase text-xl text-white">
                          {g.title}
                        </h3>
                        <span className="text-xs font-bold text-[#00C2FF]">
                          {list.length} inscritos
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => window.print()}
                          className="p-2 border border-slate-700 hover:border-[#00C2FF] text-slate-300"
                          title="Imprimir planilla"
                        >
                          <Printer className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => exportRows(list, `planilla_${g.key}`, 'xlsx')}
                          className="p-2 border border-slate-700 hover:border-[#00C2FF] text-slate-300"
                          title="Exportar Excel"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {list.length === 0 ? (
                      <p className="text-sm text-slate-500 py-4">Sin inscritos en este grupo.</p>
                    ) : (
                      <ul className="space-y-2 max-h-80 overflow-y-auto pr-1">
                        {list.map((r) => (
                          <li
                            key={r.inscripcion_id}
                            onClick={() => {
                              setSelectedRow(r);
                              setEditNotes(r.notas || '');
                            }}
                            className="cursor-pointer flex items-center justify-between gap-2 bg-[#020617]/80 border border-slate-800 hover:border-[#00C2FF]/50 px-3.5 py-2.5 text-sm"
                          >
                            <div className="min-w-0">
                              <p className="font-semibold text-white truncate">{r.nombres}</p>
                              <p className="text-xs text-slate-400">
                                Talla {r.talla} •{' '}
                                <span
                                  className={
                                    r.estado_pago === 'pagado'
                                      ? 'text-emerald-400'
                                      : 'text-amber-400'
                                  }
                                >
                                  {r.estado_pago}
                                </span>
                              </p>
                            </div>
                            {r.es_doble_reto && (
                              <span className="shrink-0 text-[10px] font-bold uppercase bg-[#00C2FF]/15 text-[#00C2FF] border border-[#00C2FF]/40 px-2 py-0.5">
                                DOBLE RETO
                              </span>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Cancelados aparte */}
            {cancelados.length > 0 && (
              <div className="bg-[#071124]/60 border border-rose-500/30 p-5">
                <h3 className="font-display italic font-bold uppercase text-lg text-rose-300 mb-3">
                  Inscripciones Canceladas ({cancelados.length})
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-sm">
                  {cancelados.map((c) => (
                    <div
                      key={c.inscripcion_id}
                      className="bg-[#020617]/80 border border-slate-800 px-3 py-2 flex justify-between"
                    >
                      <span className="text-slate-300 truncate">{c.nombres}</span>
                      <span className="text-xs text-rose-400">{c.modalidad}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: TABLA COMPLETA */}
        {activeTab === 'tabla' && (
          <AdminTableSection
            searchInput={searchInput}
            setSearchInput={setSearchInput}
            searchInputRef={searchInputRef}
            search={search}
            tableTotal={tableTotal}
            totalInscripciones={kpis?.totalInscripciones ?? tableTotal}
            viewMode={viewMode}
            setViewMode={setViewMode}
            fModalidad={fModalidad}
            setFModalidad={setFModalidad}
            fCategoria={fCategoria}
            setFCategoria={setFCategoria}
            fEstado={fEstado}
            setFEstado={setFEstado}
            setPage={setPage}
            page={page}
            totalPages={totalPages}
            tableItems={tableItems}
            tableSummary={tableSummary}
            newIds={newIds}
            onSortNombres={() => { setSortCol('nombres'); setSortDir(d => d === 'asc' ? 'desc' : 'asc'); }}
            onSelectRow={(r) => { setSelectedRow(r); setEditNotes(r.notas || ''); }}
            onUpdatePago={updatePago}
            onToggleShirt={toggleShirt}
            onDelete={deleteInscripcion}
            onExport={(fmt) => exportRows(tableItems, 'inscripciones_filtradas', fmt)}
          />
        )}

        {/* TAB 3: GRÁFICOS */}
        {activeTab === 'graficos' && kpis && <AdminCharts kpis={kpis} />}

        {/* TAB 4: LOGÍSTICA Y EXTRAS */}
        {activeTab === 'logistica' && kpis && (
          <AdminLogistics
            kpis={kpis}
            pendientes={pendientesPago}
            eliminados={eliminados}
            onRestore={restoreInscripcion}
          />
        )}
      </main>

      {/* Panel lateral ficha completa */}
      {selectedRow && (
        <div className="fixed inset-0 z-50 bg-black/60 flex justify-end">
          <div className="w-full max-w-md bg-[#071124] border-l border-[#00C2FF]/40 p-6 overflow-y-auto space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="font-display italic font-extrabold uppercase text-2xl text-white">
                Ficha del Atleta
              </h2>
              <button
                type="button"
                onClick={() => setSelectedRow(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-2 text-sm bg-[#020617]/80 border border-slate-800 p-4">
              <p><span className="text-slate-400">Nombre:</span> <strong className="text-white">{selectedRow.nombres}</strong></p>
              <p><span className="text-slate-400">Cédula:</span> <strong className="text-white">{selectedRow.cedula}</strong></p>
              <p><span className="text-slate-400">Teléfono:</span> <strong className="text-white">{selectedRow.telefono}</strong></p>
              <p><span className="text-slate-400">Correo:</span> <strong className="text-white">{selectedRow.correo || '—'}</strong></p>
              <p><span className="text-slate-400">Modalidad:</span> <strong className="text-[#00C2FF]">{selectedRow.modalidad} (${selectedRow.precio})</strong></p>
              <p><span className="text-slate-400">Categoría / Talla:</span> <strong className="text-white">{selectedRow.categoria} • {selectedRow.talla}</strong></p>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase text-slate-400 mb-1.5">
                Notas internas
              </label>
              <textarea
                rows={3}
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="w-full bg-[#020617] border border-slate-700 p-3 text-sm text-white outline-none focus:border-[#00C2FF]"
              />
              <button
                type="button"
                onClick={saveNotes}
                className="mt-2 bg-[#0066FF] hover:bg-[#0052cc] text-white text-xs font-bold uppercase px-4 py-2"
              >
                Guardar nota
              </button>
            </div>

            <div className="flex gap-3 pt-2 border-t border-slate-800">
              <a
                href={`https://wa.me/593${selectedRow.telefono.slice(1)}?text=${encodeURIComponent(
                  `Hola ${selectedRow.nombres}, confirmamos tu inscripción al 100×100 THE ENDURANCE CHALLENGE (${selectedRow.modalidad}).`
                )}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold uppercase py-2.5"
              >
                <MessageCircle className="w-4 h-4" />
                WhatsApp
              </a>
              <button
                type="button"
                onClick={() => deleteInscripcion(selectedRow.inscripcion_id)}
                className="px-4 py-2.5 border border-rose-500/50 text-rose-400 hover:bg-rose-500/10 text-xs font-bold uppercase"
              >
                Eliminar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
