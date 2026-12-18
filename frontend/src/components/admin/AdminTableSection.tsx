import React from 'react';
import {
  Search,
  X,
  LayoutGrid,
  Table2,
  Waves,
  ArrowUpDown,
  Trash2,
} from 'lucide-react';
import { highlightText } from '../../utils/highlightText';

export interface AdminInscripcionRow {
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

export type ViewMode = 'tabla' | 'tarjetas' | 'carriles';

const RECOGNIZED_CHIPS = new Set([
  'pagado',
  'pendiente',
  'cancelado',
  'hombres',
  'mujeres',
  'doble',
  '100x100',
  '50x100',
  'xs',
  's',
  'm',
  'l',
  'xl',
]);

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'AT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface Props {
  searchInput: string;
  setSearchInput: (v: string) => void;
  searchInputRef: React.RefObject<HTMLInputElement>;
  search: string;
  tableTotal: number;
  totalInscripciones: number;
  viewMode: ViewMode;
  setViewMode: (m: ViewMode) => void;
  fModalidad: string;
  setFModalidad: (v: string) => void;
  fCategoria: string;
  setFCategoria: (v: string) => void;
  fEstado: string;
  setFEstado: (v: string) => void;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  page: number;
  totalPages: number;
  tableItems: AdminInscripcionRow[];
  tableSummary: { totalFiltrado: number; dineroFiltrado: number; dobleRetoFiltrado: number };
  newIds: Set<string>;
  onSortNombres: () => void;
  onSelectRow: (r: AdminInscripcionRow) => void;
  onUpdatePago: (id: string, st: 'pendiente' | 'pagado' | 'cancelado') => void;
  onToggleShirt: (atletaId: string, current: boolean) => void;
  onDelete: (id: string) => void;
  onExport: (format: 'xlsx' | 'csv') => void;
}

export const AdminTableSection: React.FC<Props> = ({
  searchInput,
  setSearchInput,
  searchInputRef,
  search,
  tableTotal,
  totalInscripciones,
  viewMode,
  setViewMode,
  fModalidad,
  setFModalidad,
  fCategoria,
  setFCategoria,
  fEstado,
  setFEstado,
  setPage,
  page,
  totalPages,
  tableItems,
  tableSummary,
  newIds,
  onSortNombres,
  onSelectRow,
  onUpdatePago,
  onToggleShirt,
  onDelete,
  onExport,
}) => {
  return (
    <div className="space-y-4">
      {/* Buscador Universal */}
      <div className="bg-[#071124]/95 border border-[#00C2FF]/40 p-4 space-y-3 shadow-[0_0_24px_rgba(0,194,255,0.1)]">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-5 h-5 text-[#00C2FF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Buscador universal (ej. maria mujeres 100 pagado)... Pulsa / para enfocar"
              className="w-full bg-[#020617] border border-slate-700 focus:border-[#00C2FF] pl-11 pr-24 py-3 text-sm sm:text-base text-white outline-none transition-colors"
            />
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-2">
              <span className="text-xs font-bold text-slate-400">
                {tableTotal} de {totalInscripciones}
              </span>
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  className="text-slate-400 hover:text-white p-1"
                  title="Limpiar"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>

          {/* Selector de 3 modos de vista */}
          <div className="flex items-center gap-1 bg-[#020617] border border-slate-700 p-1 shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('tabla')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase transition-colors ${
                viewMode === 'tabla' ? 'bg-[#0066FF] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Table2 className="w-4 h-4" />
              <span className="hidden sm:inline">Tabla pro</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('tarjetas')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase transition-colors ${
                viewMode === 'tarjetas' ? 'bg-[#0066FF] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
              <span className="hidden sm:inline">Tarjetas</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('carriles')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold uppercase transition-colors ${
                viewMode === 'carriles' ? 'bg-[#0066FF] text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Waves className="w-4 h-4" />
              <span className="hidden sm:inline">Carriles</span>
            </button>
          </div>
        </div>

        {/* Chips automáticos + filtros rápidos + exportar */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {searchInput
              .trim()
              .split(/\s+/)
              .filter((t) => RECOGNIZED_CHIPS.has(t.toLowerCase()))
              .map((chip, idx) => (
                <span
                  key={`${chip}-${idx}`}
                  className="inline-flex items-center gap-1 bg-[#00C2FF]/15 border border-[#00C2FF]/40 text-[#00C2FF] text-xs font-bold uppercase px-2.5 py-1"
                >
                  {chip}
                  <button
                    type="button"
                    onClick={() => {
                      const next = searchInput
                        .split(/\s+/)
                        .filter((w) => w.toLowerCase() !== chip.toLowerCase())
                        .join(' ');
                      setSearchInput(next);
                    }}
                    className="hover:text-white"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}

            <select
              value={fModalidad}
              onChange={(e) => {
                setFModalidad(e.target.value);
                setPage(1);
              }}
              className="bg-[#020617] border border-slate-700 px-2.5 py-1 text-xs text-white"
            >
              <option value="">Modalidad: Todas</option>
              <option value="100x100">100×100</option>
              <option value="50x100">50×100</option>
            </select>
            <select
              value={fCategoria}
              onChange={(e) => {
                setFCategoria(e.target.value);
                setPage(1);
              }}
              className="bg-[#020617] border border-slate-700 px-2.5 py-1 text-xs text-white"
            >
              <option value="">Categoría: Todas</option>
              <option value="Hombres">Hombres</option>
              <option value="Mujeres">Mujeres</option>
            </select>
            <select
              value={fEstado}
              onChange={(e) => {
                setFEstado(e.target.value);
                setPage(1);
              }}
              className="bg-[#020617] border border-slate-700 px-2.5 py-1 text-xs text-white"
            >
              <option value="">Pago: Todos</option>
              <option value="pendiente">Pendiente</option>
              <option value="pagado">Pagado</option>
              <option value="cancelado">Cancelado</option>
            </select>
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => onExport('xlsx')}
              className="bg-[#00C2FF]/15 hover:bg-[#00C2FF]/25 border border-[#00C2FF]/40 text-[#00C2FF] text-xs font-bold uppercase px-3 py-1.5"
            >
              .XLSX
            </button>
            <button
              type="button"
              onClick={() => onExport('csv')}
              className="bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white text-xs font-bold uppercase px-3 py-1.5"
            >
              .CSV
            </button>
          </div>
        </div>
      </div>

      {/* Mini barra de resumen */}
      <div className="grid grid-cols-3 gap-3 bg-[#071124]/70 border border-slate-800 px-4 py-2.5 text-xs">
        <div>
          <span className="text-slate-400">Total filtrado: </span>
          <strong className="text-white">{tableSummary.totalFiltrado}</strong>
        </div>
        <div>
          <span className="text-slate-400">Dinero filtrado: </span>
          <strong className="text-emerald-400">${tableSummary.dineroFiltrado} USD</strong>
        </div>
        <div>
          <span className="text-slate-400">Doble reto: </span>
          <strong className="text-[#00C2FF]">{tableSummary.dobleRetoFiltrado}</strong>
        </div>
      </div>

      {tableItems.length === 0 ? (
        <div className="bg-[#071124]/80 border border-slate-800 p-12 text-center">
          <p className="font-display italic font-bold uppercase text-xl text-white">
            Sin coincidencias
          </p>
          <p className="text-sm text-slate-400 mt-1">
            Prueba quitando algún filtro o buscando por nombre, cédula o teléfono.
          </p>
        </div>
      ) : viewMode === 'tabla' ? (
        <div className="overflow-x-auto bg-[#071124]/90 border border-[#00C2FF]/30 max-h-[600px]">
          <table className="w-full text-left text-sm">
            <thead className="bg-[#020617] text-xs uppercase text-slate-400 border-b border-slate-800 sticky top-0 z-10">
              <tr>
                <th
                  onClick={onSortNombres}
                  className="px-4 py-3.5 cursor-pointer hover:text-[#00C2FF]"
                >
                  <span className="inline-flex items-center gap-1">
                    Atleta <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="px-4 py-3.5">Cédula / Tel</th>
                <th className="px-4 py-3.5">Modalidad</th>
                <th className="px-4 py-3.5">Cat / Talla</th>
                <th className="px-4 py-3.5">Estado de Pago</th>
                <th className="px-4 py-3.5">Camiseta</th>
                <th className="px-4 py-3.5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {tableItems.map((r) => {
                const isNew = newIds.has(r.inscripcion_id);
                const isMen = r.categoria === 'Hombres';
                return (
                  <tr
                    key={r.inscripcion_id}
                    onClick={() => onSelectRow(r)}
                    className={`group cursor-pointer transition-all duration-200 hover:bg-[#00C2FF]/5 ${
                      isNew ? 'bg-[#00C2FF]/10 animate-pulse' : ''
                    }`}
                  >
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-9 h-9 rounded-full shrink-0 flex items-center justify-center font-display italic font-extrabold text-xs ${
                            isMen
                              ? 'bg-[#0066FF]/30 text-[#60A5FA] border border-[#0066FF]/60'
                              : 'bg-[#00C2FF]/20 text-[#00C2FF] border border-[#00C2FF]/50'
                          }`}
                        >
                          {getInitials(r.nombres)}
                        </div>
                        <div className="font-semibold text-white flex items-center gap-2">
                          {highlightText(r.nombres, search)}
                          {isNew && (
                            <span className="text-[10px] font-bold uppercase bg-[#00C2FF] text-[#020617] px-1.5 py-0.5">
                              NUEVO
                            </span>
                          )}
                          {r.es_doble_reto && (
                            <span className="text-[10px] font-bold uppercase bg-[#00C2FF]/15 text-[#00C2FF] border border-[#00C2FF]/40 px-1.5 py-0.5">
                              DOBLE RETO
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4 text-slate-300">
                      <div>{highlightText(r.cedula, search)}</div>
                      <div className="text-xs text-slate-400">
                        {highlightText(r.telefono, search)}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className="inline-block bg-[#0066FF]/20 border border-[#00C2FF]/40 text-[#00C2FF] text-xs font-bold px-2.5 py-1">
                        {r.modalidad === '100x100' ? '100×100' : '50×100'} (${r.precio})
                      </span>
                    </td>
                    <td className="px-4 py-4 text-slate-300">
                      {r.categoria} • <strong className="text-white">{r.talla}</strong>
                    </td>
                    <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                      <div className="inline-flex border border-slate-700 bg-[#020617] p-0.5">
                        {(['pendiente', 'pagado', 'cancelado'] as const).map((st) => (
                          <button
                            key={st}
                            type="button"
                            onClick={() => onUpdatePago(r.inscripcion_id, st)}
                            className={`px-2 py-1 text-[11px] font-bold uppercase transition-colors ${
                              r.estado_pago === st
                                ? st === 'pagado'
                                  ? 'bg-emerald-600 text-white'
                                  : st === 'pendiente'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-rose-600 text-white'
                                : 'text-slate-400 hover:text-white'
                            }`}
                          >
                            {st === 'pendiente' ? 'Pend' : st === 'pagado' ? 'Pagado' : 'Canc'}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-4" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => onToggleShirt(r.atleta_id, r.camiseta_entregada)}
                        className={`text-xs font-bold px-2.5 py-1 border ${
                          r.camiseta_entregada
                            ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                            : 'bg-slate-800 border-slate-600 text-slate-300'
                        }`}
                      >
                        {r.camiseta_entregada ? 'Entregada' : 'Pendiente'}
                      </button>
                    </td>
                    <td
                      className="px-4 py-4 text-right space-x-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={() => onDelete(r.inscripcion_id)}
                        className="text-rose-400 hover:text-rose-300 p-1 opacity-70 group-hover:opacity-100"
                        title="Eliminar"
                      >
                        <Trash2 className="w-4 h-4 inline" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : viewMode === 'tarjetas' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {tableItems.map((r) => {
            const isNew = newIds.has(r.inscripcion_id);
            return (
              <div
                key={r.inscripcion_id}
                onClick={() => onSelectRow(r)}
                className={`cursor-pointer bg-[#071124]/90 border p-4 space-y-3 transition-transform hover:-translate-y-0.5 ${
                  isNew
                    ? 'border-[#00C2FF] shadow-[0_0_20px_rgba(0,194,255,0.3)]'
                    : 'border-[#00C2FF]/30'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <p className="font-bold text-white">{highlightText(r.nombres, search)}</p>
                    <p className="text-xs text-slate-400">
                      {highlightText(r.cedula, search)} • {highlightText(r.telefono, search)}
                    </p>
                  </div>
                  <span className="text-xs font-bold text-[#00C2FF]">
                    {r.modalidad === '100x100' ? '100×100' : '50×100'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs pt-2 border-t border-slate-800">
                  <span className="text-slate-300">
                    {r.categoria} • Talla {r.talla}
                  </span>
                  <span
                    className={
                      r.estado_pago === 'pagado'
                        ? 'text-emerald-400 font-bold'
                        : r.estado_pago === 'pendiente'
                        ? 'text-amber-400 font-bold'
                        : 'text-rose-400 font-bold'
                    }
                  >
                    {r.estado_pago.toUpperCase()}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="space-y-2.5 bg-[#071124]/90 border border-[#00C2FF]/30 p-4">
          {tableItems.map((r, idx) => (
            <div
              key={r.inscripcion_id}
              onClick={() => onSelectRow(r)}
              className="cursor-pointer bg-[#020617]/90 border border-slate-800 hover:border-[#00C2FF]/50 p-3 flex items-center gap-4"
            >
              <span className="font-display italic font-extrabold text-lg text-[#00C2FF] w-8 text-center">
                #{idx + 1}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between text-sm mb-1.5">
                  <span className="font-semibold text-white truncate">
                    {highlightText(r.nombres, search)}
                  </span>
                  <span className="text-xs text-slate-400">
                    {r.modalidad === '100x100' ? '100×100' : '50×100'} •{' '}
                    {r.estado_pago.toUpperCase()}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all duration-500 ${
                      r.estado_pago === 'pagado'
                        ? 'w-full bg-gradient-to-r from-[#0066FF] to-[#00C2FF]'
                        : r.estado_pago === 'pendiente'
                        ? 'w-1/3 bg-amber-500/80'
                        : 'w-1/6 bg-rose-500/80'
                    }`}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Paginación */}
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>
          Mostrando {tableItems.length} de {tableTotal} registros
        </span>
        <div className="flex gap-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
            className="px-3 py-1.5 border border-slate-700 disabled:opacity-40"
          >
            Anterior
          </button>
          <span className="px-2 py-1.5">
            Página {page} / {totalPages}
          </span>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
            className="px-3 py-1.5 border border-slate-700 disabled:opacity-40"
          >
            Siguiente
          </button>
        </div>
      </div>
    </div>
  );
};
