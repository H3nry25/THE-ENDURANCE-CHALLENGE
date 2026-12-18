import React from 'react';
import { AlertTriangle, RotateCcw, Shirt, Trophy, MessageCircle } from 'lucide-react';
import type { KpisData } from './AdminCharts';

export interface DeletedItem {
  inscripcion_id: string;
  atleta_id: string;
  nombres: string;
  cedula: string;
  modalidad: string;
  estado_pago: string;
  inscripcion_eliminado_at: string | null;
  atleta_eliminado_at: string | null;
}

export interface PendingItem {
  inscripcion_id: string;
  nombres: string;
  telefono: string;
  modalidad: string;
  precio: number;
}

interface Props {
  kpis: KpisData;
  pendientes: PendingItem[];
  eliminados: DeletedItem[];
  onRestore: (inscripcionId: string) => void;
}

export const AdminLogistics: React.FC<Props> = ({
  kpis,
  pendientes,
  eliminados,
  onRestore,
}) => {
  const buildReminderUrl = (p: PendingItem) => {
    const mod = p.modalidad === '100x100' ? '100×100' : '50×100';
    const msg = `Hola ${p.nombres}! Te recordamos que tu inscripción al *100×100 THE ENDURANCE CHALLENGE* (${mod} - $${p.precio} USD) está pendiente de pago. ¿Deseas coordinar el pago para asegurar tu cupo?`;
    const phone = p.telefono.startsWith('0') ? `593${p.telefono.slice(1)}` : p.telefono;
    return `https://wa.me/${phone}?text=${encodeURIComponent(msg)}`;
  };

  return (
    <div className="space-y-6">
      {/* Alerta de teléfonos repetidos */}
      {kpis.alertasTelefonosRepetidos.length > 0 && (
        <div className="bg-amber-500/10 border border-amber-500/50 p-4">
          <div className="flex items-center gap-2 text-amber-400 font-bold uppercase text-xs tracking-wider mb-2">
            <AlertTriangle className="w-4 h-4" />
            Alerta: Teléfonos repetidos con distinta cédula
          </div>
          <ul className="text-sm text-amber-200 space-y-1">
            {kpis.alertasTelefonosRepetidos.map((a) => (
              <li key={a.telefono}>
                <strong>{a.telefono}</strong> → Cédulas: {a.cedulas.join(', ')}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Logística: Camisetas, Medallas y Trofeos */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5">
          <div className="flex items-center gap-2 text-[#00C2FF] font-bold uppercase text-xs tracking-wider mb-4">
            <Shirt className="w-4 h-4" />
            Logística de Camisetas (por atleta)
          </div>
          <div className="grid grid-cols-5 gap-2 text-center">
            {Object.entries(kpis.tallasResumen).map(([talla, info]) => (
              <div key={talla} className="bg-[#020617]/80 border border-slate-700/80 p-3">
                <span className="block font-display italic font-extrabold text-xl text-white">
                  {talla}
                </span>
                <span className="block text-sm font-bold text-[#00C2FF]">{info.total}</span>
                <span className="block text-[10px] text-amber-400">{info.pendientes} pend.</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5">
          <div className="flex items-center gap-2 text-[#00C2FF] font-bold uppercase text-xs tracking-wider mb-4">
            <Trophy className="w-4 h-4" />
            Medallas y Trofeos Estimados
          </div>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-300">Medallas finisher (inscripciones activas)</span>
              <strong className="text-white">{kpis.totalInscripciones}</strong>
            </div>
            <div className="flex justify-between border-b border-slate-800 pb-2">
              <span className="text-slate-300">Trofeos podio (4 grupos × Top 3)</span>
              <strong className="text-[#00C2FF]">12 trofeos</strong>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-300">Atletas Doble Reto</span>
              <strong className="text-white">{kpis.modalidades.ambas}</strong>
            </div>
          </div>
        </div>
      </div>

      {/* Pendientes de pago */}
      <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5">
        <h3 className="font-display italic font-bold uppercase text-lg text-white mb-4">
          Pendientes de pago ({pendientes.length})
        </h3>
        {pendientes.length === 0 ? (
          <p className="text-sm text-slate-400">No hay inscripciones pendientes de pago.</p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-72 overflow-y-auto pr-1">
            {pendientes.map((p) => (
              <div
                key={p.inscripcion_id}
                className="flex items-center justify-between gap-3 bg-[#020617]/80 border border-slate-700/80 px-4 py-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-white truncate">{p.nombres}</p>
                  <p className="text-xs text-slate-400">
                    {p.modalidad === '100x100' ? '100×100' : '50×100'} • ${p.precio} USD
                  </p>
                </div>
                <a
                  href={buildReminderUrl(p)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="shrink-0 inline-flex items-center gap-1.5 bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/50 text-emerald-300 text-xs font-bold px-3 py-1.5"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  Recordar
                </a>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Eliminados (borrado lógico) */}
      <div className="bg-[#071124]/90 border border-rose-500/30 p-5">
        <h3 className="font-display italic font-bold uppercase text-lg text-white mb-4">
          Eliminados ({eliminados.length})
        </h3>
        {eliminados.length === 0 ? (
          <p className="text-sm text-slate-400">La papelera está vacía.</p>
        ) : (
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {eliminados.map((e) => (
              <div
                key={e.inscripcion_id}
                className="flex items-center justify-between gap-3 bg-[#020617]/80 border border-slate-800 px-4 py-2.5 text-sm"
              >
                <div>
                  <span className="font-semibold text-white">{e.nombres}</span>{' '}
                  <span className="text-slate-400">({e.cedula})</span>
                  <span className="ml-2 text-xs text-[#00C2FF]">
                    {e.modalidad === '100x100' ? '100×100' : '50×100'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => onRestore(e.inscripcion_id)}
                  className="inline-flex items-center gap-1.5 bg-[#00C2FF]/15 hover:bg-[#00C2FF]/30 border border-[#00C2FF]/40 text-[#00C2FF] text-xs font-bold px-3 py-1.5"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Restaurar
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
