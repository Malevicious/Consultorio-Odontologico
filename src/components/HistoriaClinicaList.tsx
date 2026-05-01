"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/context/toast";
import ConfirmModal from "@/components/ConfirmModal";

interface Paciente {
  id: number;
  nombre: string;
  apellido: string;
}

interface RegistroHC {
  id: number;
  fecha: string | Date;
  descripcion: string;
  diagnostico?: string | null;
  tratamientoRealizado?: string | null;
  observaciones?: string | null;
  paciente: Paciente;
}

interface Props {
  registros: RegistroHC[];
  pacienteId?: string;
}

export default function HistoriaClinicaList({ registros, pacienteId }: Props) {
  const router = useRouter();
  const { show } = useToast();
  const [editandoId, setEditandoId] = useState<number | null>(null);
  const [editForm, setEditForm] = useState({ descripcion: "", diagnostico: "", tratamientoRealizado: "", observaciones: "" });
  const [savingId, setSavingId] = useState<number | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null);

  function startEdit(reg: RegistroHC) {
    setEditandoId(reg.id);
    setEditForm({
      descripcion: reg.descripcion,
      diagnostico: reg.diagnostico || "",
      tratamientoRealizado: reg.tratamientoRealizado || "",
      observaciones: reg.observaciones || "",
    });
  }

  async function saveEdit(id: number) {
    if (!editForm.descripcion.trim()) return;
    setSavingId(id);
    const res = await fetch(`/api/historia-clinica/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editForm),
    });
    setSavingId(null);
    if (res.ok) {
      show("Registro actualizado");
      setEditandoId(null);
      router.refresh();
    } else {
      show("Error al guardar", "error");
    }
  }

  async function deleteRegistro(id: number) {
    const res = await fetch(`/api/historia-clinica/${id}`, { method: "DELETE" });
    if (res.ok) {
      show("Registro eliminado");
      router.refresh();
    } else {
      show("Error al eliminar", "error");
    }
    setConfirmDelete(null);
  }

  if (registros.length === 0) {
    return (
      <div className="bg-card rounded-xl p-8 text-center border border-border">
        <p className="text-muted text-lg">No hay registros clínicos</p>
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {registros.map((reg) => (
          <div key={reg.id} className="bg-card rounded-xl shadow-sm border border-border p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-3">
                <div className="bg-primary-light text-primary font-bold w-10 h-10 rounded-lg flex items-center justify-center text-sm">
                  📋
                </div>
                <div>
                  <p className="font-medium">
                    {new Date(reg.fecha).toLocaleDateString("es-AR", {
                      weekday: "long",
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                      timeZone: "UTC",
                    })}
                  </p>
                  {!pacienteId && (
                    <a href={`/pacientes/${reg.paciente.id}`} className="text-sm text-primary hover:underline">
                      {reg.paciente.apellido}, {reg.paciente.nombre}
                    </a>
                  )}
                </div>
              </div>
              {editandoId !== reg.id && (
                <div className="flex gap-2">
                  <button
                    onClick={() => startEdit(reg)}
                    className="text-xs px-3 py-1 rounded-lg border border-border hover:bg-gray-50 transition-colors"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => setConfirmDelete(reg.id)}
                    className="text-xs px-3 py-1 rounded-lg border border-red-200 text-red-600 hover:bg-red-50 transition-colors"
                  >
                    Eliminar
                  </button>
                </div>
              )}
            </div>

            {editandoId === reg.id ? (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Descripción *</label>
                  <textarea
                    rows={2}
                    value={editForm.descripcion}
                    onChange={(e) => setEditForm((f) => ({ ...f, descripcion: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Diagnóstico</label>
                  <input
                    type="text"
                    value={editForm.diagnostico}
                    onChange={(e) => setEditForm((f) => ({ ...f, diagnostico: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Tratamiento Realizado</label>
                  <input
                    type="text"
                    value={editForm.tratamientoRealizado}
                    onChange={(e) => setEditForm((f) => ({ ...f, tratamientoRealizado: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted mb-1">Observaciones</label>
                  <textarea
                    rows={2}
                    value={editForm.observaciones}
                    onChange={(e) => setEditForm((f) => ({ ...f, observaciones: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
                  />
                </div>
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => saveEdit(reg.id)}
                    disabled={savingId === reg.id || !editForm.descripcion.trim()}
                    className="bg-primary text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
                  >
                    {savingId === reg.id ? "Guardando..." : "Guardar"}
                  </button>
                  <button
                    onClick={() => setEditandoId(null)}
                    className="px-4 py-1.5 rounded-lg text-sm border border-border hover:bg-gray-50 transition-colors"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-2 text-sm">
                <div>
                  <p className="text-muted font-medium">Descripción</p>
                  <p>{reg.descripcion}</p>
                </div>
                {reg.diagnostico && (
                  <div>
                    <p className="text-muted font-medium">Diagnóstico</p>
                    <p>{reg.diagnostico}</p>
                  </div>
                )}
                {reg.tratamientoRealizado && (
                  <div>
                    <p className="text-muted font-medium">Tratamiento Realizado</p>
                    <p>{reg.tratamientoRealizado}</p>
                  </div>
                )}
                {reg.observaciones && (
                  <div>
                    <p className="text-muted font-medium">Observaciones</p>
                    <p>{reg.observaciones}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <ConfirmModal
        open={confirmDelete !== null}
        title="Eliminar registro"
        message="¿Estás seguro de eliminar este registro clínico? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        danger
        onConfirm={() => confirmDelete !== null && deleteRegistro(confirmDelete)}
        onCancel={() => setConfirmDelete(null)}
      />
    </>
  );
}
