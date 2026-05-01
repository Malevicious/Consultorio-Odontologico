"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import ConfirmModal from "@/components/ConfirmModal";
import { useToast } from "@/context/toast";

interface Profesional {
  id: number;
  nombre: string;
  apellido: string;
  matricula: string;
  especialidad: string | null;
  telefono: string | null;
  email: string | null;
  color: string;
  activo: boolean;
}

const coloresDisponibles = [
  "#2b6cb0", "#38a169", "#d69e2e", "#e53e3e", "#805ad5",
  "#dd6b20", "#319795", "#d53f8c", "#5a67d8", "#718096",
];

export default function ProfesionalesPage() {
  const { show } = useToast();
  const [profesionales, setProfesionales] = useState<Profesional[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState<Profesional | null>(null);
  const [error, setError] = useState("");
  const [confirmarId, setConfirmarId] = useState<number | null>(null);

  function cargar() {
    fetch("/api/profesionales")
      .then((res) => res.json())
      .then((data) => {
        setProfesionales(data);
        setLoading(false);
      });
  }

  useEffect(() => { cargar(); }, []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const form = new FormData(e.currentTarget);
    const data = {
      nombre: form.get("nombre"),
      apellido: form.get("apellido"),
      matricula: form.get("matricula"),
      especialidad: form.get("especialidad"),
      telefono: form.get("telefono"),
      email: form.get("email"),
      color: form.get("color"),
    };

    const url = editando
      ? `/api/profesionales/${editando.id}`
      : "/api/profesionales";
    const method = editando ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (!res.ok) {
      const err = await res.json();
      setError(err.error || "Error al guardar");
      return;
    }

    setShowForm(false);
    setEditando(null);
    cargar();
  }

  function eliminar(id: number) {
    setConfirmarId(id);
  }

  async function confirmarEliminar() {
    if (!confirmarId) return;
    const res = await fetch(`/api/profesionales/${confirmarId}`, { method: "DELETE" });
    if (res.ok) { cargar(); show("Profesional desactivado"); }
    else show("Error al desactivar", "error");
    setConfirmarId(null);
  }

  if (loading) return <div className="pt-12 md:pt-0 text-center text-muted">Cargando...</div>;

  return (
    <div className="max-w-4xl mx-auto pt-12 md:pt-0">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Profesionales</h1>
          <p className="text-muted text-sm">{profesionales.length} dentistas registrados</p>
        </div>
        <button
          onClick={() => { setEditando(null); setShowForm(true); setError(""); }}
          className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          + Agregar Profesional
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-card rounded-xl shadow-sm border border-border p-6 mb-6">
          <h2 className="text-lg font-semibold mb-4">
            {editando ? "Editar Profesional" : "Nuevo Profesional"}
          </h2>

          {error && (
            <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre *</label>
              <input
                type="text" name="nombre" required
                defaultValue={editando?.nombre || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Apellido *</label>
              <input
                type="text" name="apellido" required
                defaultValue={editando?.apellido || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Matrícula *</label>
              <input
                type="text" name="matricula" required
                defaultValue={editando?.matricula || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Especialidad</label>
              <input
                type="text" name="especialidad"
                placeholder="Ej: Ortodoncia, Endodoncia, General..."
                defaultValue={editando?.especialidad || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Teléfono</label>
              <input
                type="tel" name="telefono"
                defaultValue={editando?.telefono || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email</label>
              <input
                type="email" name="email"
                defaultValue={editando?.email || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>

          {/* Selector de color */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-2">Color en la agenda</label>
            <div className="flex gap-2 flex-wrap">
              {coloresDisponibles.map((c) => (
                <label key={c} className="cursor-pointer">
                  <input type="radio" name="color" value={c} defaultChecked={c === (editando?.color || "#2b6cb0")} className="sr-only peer" />
                  <div
                    className="w-8 h-8 rounded-full border-2 border-transparent peer-checked:border-foreground peer-checked:ring-2 peer-checked:ring-offset-2 peer-checked:ring-primary transition-all"
                    style={{ backgroundColor: c }}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button type="submit" className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors">
              {editando ? "Guardar Cambios" : "Crear Profesional"}
            </button>
            <button
              type="button"
              onClick={() => { setShowForm(false); setEditando(null); }}
              className="px-6 py-2 rounded-lg border border-border hover:bg-gray-50 transition-colors"
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Lista */}
      {profesionales.length === 0 ? (
        <div className="bg-card rounded-xl p-8 text-center border border-border">
          <p className="text-4xl mb-3">👨‍⚕️</p>
          <p className="text-muted text-lg">No hay profesionales registrados</p>
          <p className="text-muted text-sm mt-1">
            Agregá al menos un profesional para empezar a usar el sistema
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {profesionales.map((p) => (
            <div key={p.id} className="bg-card rounded-xl shadow-sm border border-border p-5 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-white font-bold text-lg"
                  style={{ backgroundColor: p.color }}
                >
                  {p.nombre[0]}{p.apellido[0]}
                </div>
                <div>
                  <p className="font-semibold text-lg">
                    Dr/a. {p.apellido}, {p.nombre}
                  </p>
                  <p className="text-sm text-muted">
                    Mat. {p.matricula}
                    {p.especialidad && ` · ${p.especialidad}`}
                  </p>
                  <p className="text-xs text-muted">
                    {p.telefono && `📞 ${p.telefono}`}
                    {p.telefono && p.email && " · "}
                    {p.email && `✉️ ${p.email}`}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => { setEditando(p); setShowForm(true); setError(""); }}
                  className="text-primary hover:bg-primary-light px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Editar
                </button>
                <button
                  onClick={() => eliminar(p.id)}
                  className="text-danger hover:bg-red-50 px-3 py-2 rounded-lg text-sm font-medium transition-colors"
                >
                  Desactivar
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      <ConfirmModal
        open={confirmarId !== null}
        title="Desactivar profesional"
        message="¿Estás seguro de desactivar este profesional? No podrá acceder al sistema."
        confirmLabel="Desactivar"
        danger
        onConfirm={confirmarEliminar}
        onCancel={() => setConfirmarId(null)}
      />
    </div>
  );
}
