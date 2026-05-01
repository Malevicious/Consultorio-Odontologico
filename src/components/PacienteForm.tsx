"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

interface PacienteFormProps {
  paciente?: {
    id: number;
    nombre: string;
    apellido: string;
    dni: string;
    telefono: string | null;
    email: string | null;
    direccion: string | null;
    fechaNacimiento: string | null;
    obraSocial: string | null;
    nroAfiliado: string | null;
    notas: string | null;
  };
}

export default function PacienteForm({ paciente }: PacienteFormProps) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const isEditing = !!paciente;

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const formData = new FormData(e.currentTarget);
      const data = {
        nombre: formData.get("nombre"),
        apellido: formData.get("apellido"),
        dni: formData.get("dni"),
        telefono: formData.get("telefono"),
        email: formData.get("email"),
        direccion: formData.get("direccion"),
        fechaNacimiento: formData.get("fechaNacimiento"),
        obraSocial: formData.get("obraSocial"),
        nroAfiliado: formData.get("nroAfiliado"),
        notas: formData.get("notas"),
      };

      const url = isEditing ? `/api/pacientes/${paciente.id}` : "/api/pacientes";
      const method = isEditing ? "PUT" : "POST";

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

      const saved = await res.json();
      router.push(`/pacientes/${saved.id}`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error al guardar");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="max-w-2xl mx-auto">
      <div className="bg-card rounded-xl shadow-sm border border-border p-6">
        <h2 className="text-lg font-semibold mb-4">
          {isEditing ? "Editar Paciente" : "Nuevo Paciente"}
        </h2>

        {error && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">
            {error}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium mb-1">Nombre *</label>
            <input
              type="text"
              name="nombre"
              required
              defaultValue={paciente?.nombre || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Apellido *</label>
            <input
              type="text"
              name="apellido"
              required
              defaultValue={paciente?.apellido || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">DNI *</label>
            <input
              type="text"
              name="dni"
              required
              defaultValue={paciente?.dni || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Teléfono</label>
            <input
              type="tel"
              name="telefono"
              defaultValue={paciente?.telefono || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Email</label>
            <input
              type="email"
              name="email"
              defaultValue={paciente?.email || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Fecha de Nacimiento</label>
            <input
              type="date"
              name="fechaNacimiento"
              defaultValue={paciente?.fechaNacimiento?.split("T")[0] || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Dirección</label>
            <input
              type="text"
              name="direccion"
              defaultValue={paciente?.direccion || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Obra Social</label>
            <input
              type="text"
              name="obraSocial"
              defaultValue={paciente?.obraSocial || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Nro. Afiliado</label>
            <input
              type="text"
              name="nroAfiliado"
              defaultValue={paciente?.nroAfiliado || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium mb-1">Notas</label>
            <textarea
              name="notas"
              rows={3}
              defaultValue={paciente?.notas || ""}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button
            type="submit"
            disabled={loading}
            className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {loading ? "Guardando..." : isEditing ? "Actualizar" : "Guardar Paciente"}
          </button>
          <button
            type="button"
            onClick={() => router.back()}
            className="px-6 py-2 rounded-lg border border-border hover:bg-gray-50 transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}
