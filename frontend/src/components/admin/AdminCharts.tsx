import React from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  Legend,
} from 'recharts';

export interface KpisData {
  atletasUnicos: number;
  totalInscripciones: number;
  modalidades: { solo_100x100: number; solo_50x100: number; ambas: number };
  categorias: { Hombres: number; Mujeres: number };
  camisetasPorEntregar: number;
  tallasResumen: Record<string, { total: number; pendientes: number }>;
  dinero: { esperado: number; cobrado: number; pendiente: number; cancelado: number };
  hoy: number;
  ultimos7Dias: number;
  diasParaCierre: number;
  porDia: { fecha: string; cantidad: number; acumulado: number }[];
  cruceModalidadCategoria: { modalidad: string; categoria: string; cantidad: number }[];
  alertasTelefonosRepetidos: { telefono: string; cedulas: string[] }[];
}

const COLORS = ['#00C2FF', '#0066FF', '#22D3EE', '#F59E0B', '#F43F5E'];

const tooltipStyle = {
  backgroundColor: '#020617',
  border: '1px solid rgba(0,194,255,0.4)',
  color: '#f8fafc',
  fontSize: '12px',
};

export const AdminCharts: React.FC<{ kpis: KpisData }> = ({ kpis }) => {
  const modalidadData = [
    { name: 'Solo 100×100', value: kpis.modalidades.solo_100x100 },
    { name: 'Solo 50×100', value: kpis.modalidades.solo_50x100 },
    { name: 'Doble Reto', value: kpis.modalidades.ambas },
  ];

  const pagoData = [
    { name: 'Cobrado ($)', value: kpis.dinero.cobrado },
    { name: 'Pendiente ($)', value: kpis.dinero.pendiente },
    { name: 'Cancelado ($)', value: kpis.dinero.cancelado },
  ];

  const tallasData = Object.entries(kpis.tallasResumen).map(([talla, info]) => ({
    talla,
    Total: info.total,
    Pendientes: info.pendientes,
  }));

  const cruceData = [
    {
      grupo: '100×100',
      Hombres:
        kpis.cruceModalidadCategoria.find((c) => c.modalidad === '100x100' && c.categoria === 'Hombres')
          ?.cantidad || 0,
      Mujeres:
        kpis.cruceModalidadCategoria.find((c) => c.modalidad === '100x100' && c.categoria === 'Mujeres')
          ?.cantidad || 0,
    },
    {
      grupo: '50×100',
      Hombres:
        kpis.cruceModalidadCategoria.find((c) => c.modalidad === '50x100' && c.categoria === 'Hombres')
          ?.cantidad || 0,
      Mujeres:
        kpis.cruceModalidadCategoria.find((c) => c.modalidad === '50x100' && c.categoria === 'Mujeres')
          ?.cantidad || 0,
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Inscripciones por día con acumulado */}
      <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5 lg:col-span-2">
        <h3 className="font-display italic font-bold uppercase text-lg text-white mb-4">
          Inscripciones por día y acumulado
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={kpis.porDia}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="fecha" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Area
                type="monotone"
                dataKey="acumulado"
                name="Acumulado"
                stroke="#00C2FF"
                fill="#00C2FF"
                fillOpacity={0.2}
              />
              <Area
                type="monotone"
                dataKey="cantidad"
                name="Por día"
                stroke="#0066FF"
                fill="#0066FF"
                fillOpacity={0.3}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Dona de modalidades */}
      <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5">
        <h3 className="font-display italic font-bold uppercase text-lg text-white mb-4">
          Distribución por modalidad
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={modalidadData}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                {modalidadData.map((_, i) => (
                  <Cell key={i} fill={COLORS[i % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Dona de estado de pago */}
      <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5">
        <h3 className="font-display italic font-bold uppercase text-lg text-white mb-4">
          Estado de recaudación (USD)
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={pagoData}
                dataKey="value"
                nameKey="name"
                innerRadius={55}
                outerRadius={85}
                paddingAngle={3}
              >
                <Cell fill="#10B981" />
                <Cell fill="#F59E0B" />
                <Cell fill="#F43F5E" />
              </Pie>
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Barras cruce modalidad x categoría */}
      <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5">
        <h3 className="font-display italic font-bold uppercase text-lg text-white mb-4">
          Modalidad × Categoría
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={cruceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="grupo" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Bar dataKey="Hombres" fill="#00C2FF" />
              <Bar dataKey="Mujeres" fill="#0066FF" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Barras tallas de camiseta */}
      <div className="bg-[#071124]/90 border border-[#00C2FF]/30 p-5">
        <h3 className="font-display italic font-bold uppercase text-lg text-white mb-4">
          Tallas de camiseta (por atleta)
        </h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={tallasData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="talla" stroke="#94a3b8" fontSize={12} />
              <YAxis stroke="#94a3b8" fontSize={12} />
              <Tooltip contentStyle={tooltipStyle} />
              <Legend />
              <Bar dataKey="Total" fill="#00C2FF" />
              <Bar dataKey="Pendientes" fill="#F59E0B" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};
