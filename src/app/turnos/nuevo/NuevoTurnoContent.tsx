"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import { useToast } from "@/context/toast";

interface Paciente {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
}

export default function NuevoTurnoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { show } = useToast();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [buscar, setBuscar] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [recurrente, setRecurrente] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const preselectedPacienteId = searchParams.get("pacienteId") || "";
  const preselectedFecha = searchParams.get("fecha") || new Date().toISOString().split("T")[0];
  const preselectedHora = searchParams.get("hora") || "09:00";

  useEffect(() => {
    // Initial load with no query (top results)
    fetch("/api/pacientes")
      .then((res) => res.json())
      .then(setPacientes)
      .catch(() => setError("Error al cargar pacientes"));
  }, []);

  function handleBuscarChange(val: string) {
    setBuscar(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const query = val.trim();
      fetch(`/api/pacientes${query ? `?buscar=${encodeURIComponent(query)}` : ""}`)
        .then((res) => res.json())
        .then(setPacientes)
        .catch(() => {});
    }, 300);
  }

  const pacientesFiltrados = pacientes.filter((p) =>
    p.nombre.toLowerCase().includes(buscar.toLowerCase()) ||
    p.apellido.toLowerCase().includes(buscar.toLowerCase()) ||
    p.dni.includes(buscar)
  );

  function calcularHoraFin(horaInicio: string): string {
    const [hora, minutos] = horaInicio.split(":").map(Number);
    
    let newHora = hora;
    let newMinutos = minutos + 30; // Agregar 30 minutos
    
    if (newMinutos >= 60) {
      newHora += 1;
      newMinutos -= 60;
    }
    
    if (newHora > 23) {
      // Turno que termina el próximo día - retornar la misma hora
      return horaInicio;
    }
    
    return `${String(newHora).padStart(2, "0")}:${String(newMinutos).padStart(2, "0")}`;
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const formData = new FormData(e.currentTarget);
      const horaInicioValue = formData.get("horaInicio") as string;
      const horaFinValue = formData.get("horaFin") as string;

      // Validar que hora final sea mayor a hora inicial
      if (horaFinValue <= horaInicioValue) {
        setError("Hora final debe ser mayor a hora inicial");
        return;
      }

      const baseData = {
        pacienteId: formData.get("pacienteId"),
        fecha: formData.get("fecha") as string,
        horaInicio: horaInicioValue,
        horaFin: horaFinValue,
        motivo: formData.get("motivo"),
        notas: formData.get("notas"),
      };

      if (recurrente) {
        const frecuencia = parseInt(formData.get("frecuenciaSemanas") as string) || 1;
        const cantidad = Math.min(parseInt(formData.get("cantidadRepeticiones") as string) || 1, 52);
        const fechas: string[] = [baseData.fecha];
        for (let i = 1; i < cantidad; i++) {
          const d = new Date(baseData.fecha);
          d.setDate(d.getDate() + frecuencia * 7 * i);
          fechas.push(d.toISOString().split("T")[0]);
        }

        let created = 0;
        let conflictos = 0;
        for (const fecha of fechas) {
          const res = await fetch("/api/turnos", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...baseData, fecha }),
          });
          if (res.ok) created++;
          else conflictos++;
        }

        if (created === 0) {
          setError("No se pudo crear ningún turno. Revisá los horarios.");
          return;
        }

        if (conflictos > 0) {
          show(`${created} turno(s) creados. ${conflictos} no pudieron crearse por conflicto de horario.`, "info");
        } else {
          show(`${created} turnos recurrentes creados`);
        }
        router.push(`/turnos?fecha=${baseData.fecha}`);
        router.refresh();
      } else {
        const res = await fetch("/api/turnos", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(baseData),
        });

        if (!res.ok) {
          const err = await res.json();
          setError(err.error || "Error al crear turno");
          return;
        }

        show("Turno creado exitosamente");
        router.push(`/turnos?fecha=${baseData.fecha}`);
        router.refresh();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto pt-12 md:pt-0">
      <form onSubmit={handleSubmit} className="bg-card rounded-xl shadow-sm border border-border p-6">
        <h2 className="text-lg font-semibold mb-4">Nuevo Turno</h2>

        {error && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>
        )}

        {/* Selección de paciente */}
        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Paciente *</label>
          <input
            type="text"
            placeholder="Buscar paciente..."
            value={buscar}
            onChange={(e) => handleBuscarChange(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border mb-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
          <select
            name="pacienteId"
            required
            defaultValue={preselectedPacienteId}
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="">Seleccionar paciente...</option>
            {pacientesFiltrados.map((p) => (
              <option key={p.id} value={p.id}>
                {p.apellido}, {p.nombre} — DNI: {p.dni}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">Fecha *</label>
            <input
              type="date"
              name="fecha"
              required
              defaultValue={preselectedFecha}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Hora Inicio *</label>
            <input
              type="time"
              name="horaInicio"
              required
              defaultValue={preselectedHora}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Hora Fin *</label>
            <input
              type="time"
              name="horaFin"
              required
              defaultValue={preselectedHora ? calcularHoraFin(preselectedHora) : "09:30"}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Motivo</label>
          <input
            type="text"
            name="motivo"
            placeholder="Ej: Control, Limpieza, Dolor muela, etc."
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Notas</label>
          <textarea
            name="notas"
            rows={2}
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        {/* Turnos recurrentes */}
        <div className="mb-4 border border-border rounded-lg p-4 bg-gray-50">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={recurrente}
              onChange={(e) => setRecurrente(e.target.checked)}
              className="w-4 h-4 rounded"
            />
            <span className="text-sm font-medium">Crear como turnos recurrentes</span>
          </label>

          {recurrente && (
            <div className="grid grid-cols-2 gap-4 mt-3">
              <div>
                <label className="block text-sm font-medium mb-1">Repetir cada</label>
                <select
                  name="frecuenciaSemanas"
                  defaultValue="1"
                  className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="1">1 semana</option>
                  <option value="2">2 semanas</option>
                  <option value="3">3 semanas</option>
                  <option value="4">4 semanas (mensual)</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Cantidad de turnos</label>
                <input
                  type="number"
                  name="cantidadRepeticiones"
                  min="2"
                  max="52"
                  defaultValue="4"
                  className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
          )}
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {loading ? "Guardando..." : recurrente ? "Crear Turnos Recurrentes" : "Crear Turno"}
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
