"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface Profesional {
  id: number;
  nombre: string;
  apellido: string;
  especialidad: string | null;
  color: string;
}

export default function ProfesionalSelector({
  profesionalIdActivo,
}: {
  profesionalIdActivo: number | null;
}) {
  const router = useRouter();
  const [profesionales, setProfesionales] = useState<Profesional[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/profesionales")
      .then((res) => res.json())
      .then((data) => {
        setProfesionales(data);
        setLoading(false);
      });
  }, []);

  async function cambiarProfesional(id: string) {
    await fetch("/api/set-profesional", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ profesionalId: id || null }),
    });
    router.refresh();
  }

  if (loading) return null;

  if (profesionales.length === 0) {
    return (
      <div className="bg-warning/10 border border-warning/30 text-warning px-4 py-2 rounded-lg text-sm">
        ⚠️ No hay profesionales cargados.{" "}
        <a href="/profesionales" className="underline font-medium">
          Agregar profesional
        </a>
      </div>
    );
  }

  const activo = profesionales.find((p) => p.id === profesionalIdActivo);

  return (
    <div className="flex items-center gap-3">
      <span className="text-sm text-muted hidden sm:inline">Profesional:</span>
      <div className="relative">
        <select
          value={profesionalIdActivo ?? ""}
          onChange={(e) => cambiarProfesional(e.target.value)}
          className="appearance-none bg-card border border-border rounded-lg px-4 py-2 pr-8 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/50 min-w-[200px]"
        >
          <option value="">Todos los profesionales</option>
          {profesionales.map((p) => (
            <option key={p.id} value={p.id}>
              Dr/a. {p.apellido}, {p.nombre}
              {p.especialidad ? ` — ${p.especialidad}` : ""}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center px-2 text-muted">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>
      {activo && (
        <div
          className="w-3 h-3 rounded-full border border-white shadow-sm hidden sm:block"
          style={{ backgroundColor: activo.color }}
          title={`Color: ${activo.color}`}
        />
      )}
    </div>
  );
}
