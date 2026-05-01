"use client";

import { useEffect, useState } from "react";
import ConfirmModal from "@/components/ConfirmModal";
import { useToast } from "@/context/toast";

interface Tratamiento {
  id: number;
  nombre: string;
  descripcion: string | null;
  precio: number;
  duracionMin: number | null;
  activo: boolean;
}

export default function TratamientosPage() {
  const { show } = useToast();
  const [tratamientos, setTratamientos] = useState<Tratamiento[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState<Tratamiento | null>(null);
  const [loading, setLoading] = useState(false);
  const [confirmarId, setConfirmarId] = useState<number | null>(null);

  useEffect(() => {
    loadTratamientos();
  }, []);

  function loadTratamientos() {
    fetch("/api/tratamientos")
      .then((res) => res.json())
      .then(setTratamientos);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    const data = {
      nombre: formData.get("nombre"),
      descripcion: formData.get("descripcion"),
      precio: formData.get("precio"),
      duracionMin: formData.get("duracionMin"),
    };

    const url = editando ? `/api/tratamientos/${editando.id}` : "/api/tratamientos";
    const method = editando ? "PUT" : "POST";

    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });

    if (res.ok) {
      loadTratamientos();
      setShowForm(false);
      setEditando(null);
      (e.target as HTMLFormElement).reset();
    }
    setLoading(false);
  }

  function eliminar(id: number) {
    setConfirmarId(id);
  }

  async function confirmarEliminar() {
    if (!confirmarId) return;
    const res = await fetch(`/api/tratamientos/${confirmarId}`, { method: "DELETE" });
    if (res.ok) { loadTratamientos(); show("Tratamiento desactivado"); }
    else show("Error al desactivar", "error");
    setConfirmarId(null);
  }

  return (
    <div className="max-w-4xl mx-auto pt-12 md:pt-0">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Tratamientos</h1>
          <p className="text-muted text-sm">Catálogo de prestaciones y precios</p>
        </div>
        <button
          onClick={() => {
            setShowForm(!showForm);
            setEditando(null);
          }}
          className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          {showForm ? "Cancelar" : "+ Nuevo Tratamiento"}
        </button>
      </div>

      {/* Formulario */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-card rounded-xl shadow-sm border border-border p-5 mb-6">
          <h3 className="font-semibold mb-3">{editando ? "Editar Tratamiento" : "Nuevo Tratamiento"}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium mb-1">Nombre *</label>
              <input
                type="text"
                name="nombre"
                required
                defaultValue={editando?.nombre || ""}
                placeholder="Ej: Limpieza dental, Extracción, Ortodoncia..."
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Precio *</label>
              <input
                type="number"
                name="precio"
                required
                step="0.01"
                min="0.01"
                defaultValue={editando?.precio || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Duración (minutos)</label>
              <input
                type="number"
                name="duracionMin"
                min="0"
                defaultValue={editando?.duracionMin || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Descripción</label>
              <input
                type="text"
                name="descripcion"
                defaultValue={editando?.descripcion || ""}
                className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={loading}
            className="mt-4 bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {loading ? "Guardando..." : editando ? "Actualizar" : "Guardar"}
          </button>
        </form>
      )}

      {/* Lista */}
      {tratamientos.length === 0 ? (
        <div className="bg-card rounded-xl p-8 text-center border border-border">
          <p className="text-muted text-lg">No hay tratamientos registrados</p>
          <button
            onClick={() => setShowForm(true)}
            className="text-primary font-medium mt-2"
          >
            Agregar el primer tratamiento
          </button>
        </div>
      ) : (
        <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
          <div className="divide-y divide-border">
            {tratamientos.map((t) => (
              <div key={t.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium">{t.nombre}</p>
                  <p className="text-sm text-muted">
                    {t.descripcion || "Sin descripción"}
                    {t.duracionMin && ` · ${t.duracionMin} min`}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <p className="font-bold text-lg">${t.precio.toLocaleString("es-AR")}</p>
                  <button
                    onClick={() => {
                      setEditando(t);
                      setShowForm(true);
                    }}
                    className="text-primary text-sm hover:underline"
                  >
                    Editar
                  </button>
                  <button
                    onClick={() => eliminar(t.id)}
                    className="text-danger text-sm hover:underline"
                  >
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      <ConfirmModal
        open={confirmarId !== null}
        title="Desactivar tratamiento"
        message="¿Estás seguro de desactivar este tratamiento? Se ocultará del catálogo."
        confirmLabel="Desactivar"
        danger
        onConfirm={confirmarEliminar}
        onCancel={() => setConfirmarId(null)}
      />
    </div>
  );
}
