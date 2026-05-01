"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useToast } from "@/context/toast";
import ConfirmModal from "@/components/ConfirmModal";

interface Turno {
  id: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  motivo: string | null;
  estado: string;
  notas: string | null;
  paciente: {
    id: number;
    nombre: string;
    apellido: string;
    dni: string;
  };
}

export default function TurnoDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const router = useRouter();
  const { show } = useToast();
  const [turno, setTurno] = useState<Turno | null>(null);
  const [loading, setLoading] = useState(true);
  const [turnoId, setTurnoId] = useState<string>("");
  const [notaHC, setNotaHC] = useState("");
  const [guardandoNota, setGuardandoNota] = useState(false);
  const [confirmarEliminar, setConfirmarEliminar] = useState(false);

  useEffect(() => {
    params.then(({ id }) => {
      setTurnoId(id);
      fetch(`/api/turnos/${id}`)
        .then((res) => res.json())
        .then((data) => {
          setTurno(data);
          setLoading(false);
        });
    });
  }, [params]);

  async function cambiarEstado(estado: string) {
    const res = await fetch(`/api/turnos/${turnoId}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ estado }),
    });

    if (res.ok) {
      const updated = await res.json();
      setTurno(updated);
      show(`Estado cambiado a ${estado}`);
    } else {
      show("Error al cambiar estado", "error");
    }
  }

  async function guardarNotaHC() {
    if (!notaHC.trim() || !turno) return;
    setGuardandoNota(true);

    const res = await fetch("/api/historia-clinica", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        pacienteId: turno.paciente.id,
        descripcion: notaHC,
        diagnostico: "",
        tratamiento: "",
        observaciones: `Registrado desde turno #${turnoId}`,
      }),
    });

    if (res.ok) {
      show("Nota guardada en historia clínica");
      setNotaHC("");
    } else {
      show("Error al guardar nota", "error");
    }
    setGuardandoNota(false);
  }

  async function eliminar() {
    const res = await fetch(`/api/turnos/${turnoId}`, { method: "DELETE" });
    if (res.ok) {
      show("Turno eliminado");
      router.back();
    } else {
      show("Error al eliminar turno", "error");
    }
    setConfirmarEliminar(false);
  }

  if (loading) return <div className="pt-12 md:pt-0 text-center text-muted">Cargando...</div>;
  if (!turno) return <div className="pt-12 md:pt-0 text-center text-muted">Turno no encontrado</div>;

  const estadoColor: Record<string, string> = {
    PENDIENTE: "bg-yellow-100 text-yellow-800",
    CONFIRMADO: "bg-blue-100 text-blue-800",
    EN_CURSO: "bg-purple-100 text-purple-800",
    COMPLETADO: "bg-green-100 text-green-800",
    CANCELADO: "bg-red-100 text-red-800",
    AUSENTE: "bg-gray-100 text-gray-800",
  };

  return (
    <div className="max-w-2xl mx-auto pt-12 md:pt-0">
      <div className="bg-card rounded-xl shadow-sm border border-border p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">Detalle del Turno</h2>
          <span className={`px-3 py-1 rounded-full text-sm font-medium ${estadoColor[turno.estado]}`}>
            {turno.estado}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
          <div>
            <p className="text-muted">Paciente</p>
            <p className="font-medium">{turno.paciente.apellido}, {turno.paciente.nombre}</p>
          </div>
          <div>
            <p className="text-muted">DNI</p>
            <p className="font-medium">{turno.paciente.dni}</p>
          </div>
          <div>
            <p className="text-muted">Fecha</p>
            <p className="font-medium">{new Date(turno.fecha).toLocaleDateString("es-AR", { timeZone: "UTC" })}</p>
          </div>
          <div>
            <p className="text-muted">Horario</p>
            <p className="font-medium">{turno.horaInicio} - {turno.horaFin}</p>
          </div>
          <div className="col-span-2">
            <p className="text-muted">Motivo</p>
            <p className="font-medium">{turno.motivo || "-"}</p>
          </div>
          {turno.notas && (
            <div className="col-span-2">
              <p className="text-muted">Notas</p>
              <p className="font-medium">{turno.notas}</p>
            </div>
          )}
        </div>

        {/* Cambiar estado */}
        <div className="border-t border-border pt-4 mb-4">
          <p className="text-sm font-medium mb-2">Cambiar estado:</p>
          <div className="flex flex-wrap gap-2">
            {["PENDIENTE", "CONFIRMADO", "EN_CURSO", "COMPLETADO", "CANCELADO", "AUSENTE"].map(
              (estado) => (
                <button
                  key={estado}
                  onClick={() => cambiarEstado(estado)}
                  disabled={turno.estado === estado}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                    turno.estado === estado
                      ? "bg-gray-200 text-gray-500 cursor-default"
                      : "bg-gray-100 hover:bg-gray-200 text-gray-700"
                  }`}
                >
                  {estado}
                </button>
              )
            )}
          </div>
        </div>

        {/* Nota rápida a Historia Clínica */}
        <div className="border-t border-border pt-4 mb-4">
          <p className="text-sm font-medium mb-2">📋 Agregar nota a Historia Clínica:</p>
          <textarea
            value={notaHC}
            onChange={(e) => setNotaHC(e.target.value)}
            rows={3}
            placeholder="Descripción de la consulta, observaciones, tratamiento realizado..."
            className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 mb-2"
          />
          <button
            onClick={guardarNotaHC}
            disabled={guardandoNota || !notaHC.trim()}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {guardandoNota ? "Guardando..." : "Guardar en HC"}
          </button>
        </div>

        <div className="flex gap-3 border-t border-border pt-4">
          <button
            onClick={() => router.push(`/pacientes/${turno.paciente.id}`)}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            Ver Paciente
          </button>
          <button
            onClick={() => setConfirmarEliminar(true)}
            className="bg-danger text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
          >
            Eliminar Turno
          </button>
          <button
            onClick={() => router.back()}
            className="px-4 py-2 rounded-lg border border-border hover:bg-gray-50 transition-colors text-sm"
          >
            Volver
          </button>
        </div>
      </div>
      <ConfirmModal
        open={confirmarEliminar}
        title="Eliminar turno"
        message="¿Estás seguro de eliminar este turno? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        danger
        onConfirm={eliminar}
        onCancel={() => setConfirmarEliminar(false)}
      />
    </div>
  );
}
