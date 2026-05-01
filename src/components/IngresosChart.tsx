"use client";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

interface DataPoint {
  mes: string;
  monto: number;
}

interface Props {
  data: DataPoint[];
}

function formatMonto(value: number) {
  return `$${value.toLocaleString("es-AR")}`;
}

export default function IngresosChart({ data }: Props) {
  return (
    <div className="bg-card rounded-xl shadow-sm border border-border p-4 mb-8">
      <h2 className="text-lg font-semibold mb-4">Ingresos últimos 6 meses</h2>
      <ResponsiveContainer width="100%" height={220}>
        <BarChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
          <XAxis dataKey="mes" tick={{ fontSize: 12 }} />
          <YAxis
            tickFormatter={(v: number) => `$${(v / 1000).toFixed(0)}k`}
            tick={{ fontSize: 12 }}
            width={52}
          />
          <Tooltip formatter={(value) => [formatMonto(Number(value ?? 0)), "Ingresos"]} />
          <Bar dataKey="monto" fill="#6366f1" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
