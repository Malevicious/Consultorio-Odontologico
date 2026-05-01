"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/context/toast";

const ESTADOS = ["PENDIENTE", "APROBADO", "EN_CURSO", "COMPLETADO", "CANCELADO"];

const estadoColor: Record<string, string> = {
  PENDIENTE: "bg-yellow-100 text-yellow-800",
  APROBADO: "bg-blue-100 text-blue-800",
  EN_CURSO: "bg-purple-100 text-purple-800",
  COMPLETADO: "bg-green-100 text-green-800",
  CANCELADO: "bg-red-100 text-red-800",
};

interface Props {
  presupuestoId: number;
  estadoActual: string;
}

export default function PresupuestoEstadoSelect({ presupuestoId, estadoActual }: Props) {
  const [estado, setEstado] = useState(estadoActual);
  const [saving, setSaving] = useState(false);
  const { show } = useToast();
  const router = useRouter();

  async function cambiarEstado(nuevoEstado: string) {
    if (nuevoEstado === estado) return;
    setSaving(true);
    const res = await fetch(`/api/presupuestos/${presupuestoId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado: nuevoEstado }),
    });
    setSaving(false);
    if (res.ok) {
      setEstado(nuevoEstado);
      show(`Estado actualizado a ${nuevoEstado}`);
      router.refresh();
    } else {
      show("Error al cambiar estado", "error");
    }
  }

  return (
    <select
      value={estado}
      onChange={(e) => cambiarEstado(e.target.value)}
      disabled={saving}
      className={`text-xs font-medium px-2 py-1 rounded-full border-0 cursor-pointer focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-60 ${estadoColor[estado]}`}
    >
      {ESTADOS.map((e) => (
        <option key={e} value={e}>{e}</option>
      ))}
    </select>
  );
}
