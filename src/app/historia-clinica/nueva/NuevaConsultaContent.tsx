"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/context/toast";

interface Paciente {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
}

export default function NuevaConsultaContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { show } = useToast();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [buscarPaciente, setBuscarPaciente] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const preselectedPacienteId = searchParams.get("pacienteId") || "";

  // Pre-load the preselected patient so the <select> renders it
  useEffect(() => {
    if (!preselectedPacienteId) return;
    fetch(`/api/pacientes/${preselectedPacienteId}`)
      .then((res) => res.json())
      .then((p: Paciente) => {
        if (p && p.id) setPacientes([p]);
      })
      .catch(() => {});
  }, [preselectedPacienteId]);

  useEffect(() => {
    if (buscarPaciente.length < 2) {
      if (!preselectedPacienteId) setPacientes([]);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetch(`/api/pacientes?buscar=${encodeURIComponent(buscarPaciente)}`)
        .then((res) => res.json())
        .then(setPacientes)
        .catch(() => setError("Error al buscar pacientes"));
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [buscarPaciente, preselectedPacienteId]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    const formData = new FormData(e.currentTarget);
    const data = {
      pacienteId: formData.get("pacienteId"),
      descripcion: formData.get("descripcion"),
      diagnostico: formData.get("diagnostico"),
      tratamientoRealizado: formData.get("tratamientoRealizado"),
      observaciones: formData.get("observaciones"),
    };

    const res = await fetch("/api/historia-clinica", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      setError(err.error || "Error al guardar");
      setLoading(false);
      return;
    }

    show("Consulta registrada exitosamente");
    const pacienteId = formData.get("pacienteId");
    router.push(`/historia-clinica?pacienteId=${pacienteId}`);
    router.refresh();
  }

  return (
    <div className="max-w-2xl mx-auto pt-12 md:pt-0">
      <form onSubmit={handleSubmit} className="bg-card rounded-xl shadow-sm border border-border p-6">
        <h2 className="text-lg font-semibold mb-4">Nueva Consulta</h2>

        {error && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Paciente *</label>
          <input
            type="text"
            value={buscarPaciente}
            onChange={(e) => setBuscarPaciente(e.target.value)}
            placeholder="Buscar por nombre, apellido o DNI..."
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 mb-2"
          />
          <select
            name="pacienteId"
            required
            defaultValue={preselectedPacienteId}
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="">Seleccionar paciente...</option>
            {pacientes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.apellido}, {p.nombre} — DNI: {p.dni}
              </option>
            ))}
          </select>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Descripción de la consulta *</label>
          <textarea
            name="descripcion"
            required
            rows={3}
            placeholder="Describa el motivo de la consulta y hallazgos..."
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Diagnóstico</label>
          <input
            type="text"
            name="diagnostico"
            placeholder="Ej: Caries en pieza 36, Gingivitis leve..."
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Tratamiento Realizado</label>
          <textarea
            name="tratamientoRealizado"
            rows={2}
            placeholder="Ej: Restauración con resina, Limpieza dental..."
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Observaciones</label>
          <textarea
            name="observaciones"
            rows={2}
            placeholder="Notas adicionales..."
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {loading ? "Guardando..." : "Guardar Consulta"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 rounded-lg border border-border hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
