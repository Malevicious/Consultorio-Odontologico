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

export default function NuevoPagoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { show } = useToast();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [buscarPaciente, setBuscarPaciente] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const preselectedPacienteId = searchParams.get("pacienteId") || "";
  const preselectedMonto = searchParams.get("monto");
  const presupuestoId = searchParams.get("presupuestoId") || "";
  const defaultMontoValue = preselectedMonto ? parseFloat(preselectedMonto) : undefined;

  useEffect(() => {
    fetch("/api/pacientes")
      .then((res) => res.json())
      .then(setPacientes)
      .catch(() => setError("Error al cargar pacientes"));
  }, []);

  function handleBuscarPaciente(val: string) {
    setBuscarPaciente(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      const query = val.trim();
      fetch(`/api/pacientes${query ? `?buscar=${encodeURIComponent(query)}` : ""}`)
        .then((res) => res.json())
        .then(setPacientes)
        .catch(() => {});
    }, 300);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const formData = new FormData(e.currentTarget);
      const data = {
        pacienteId: parseInt(formData.get("pacienteId") as string),
        monto: parseFloat(formData.get("monto") as string),
        metodoPago: formData.get("metodoPago"),
        descripcion: formData.get("descripcion"),
      };

      const res = await fetch("/api/pagos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        const err = await res.json();
        setError(err.error || "Error al registrar pago");
        return;
      }

      show("Pago registrado exitosamente");
      router.push("/pagos");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="max-w-2xl mx-auto pt-12 md:pt-0">
      <form onSubmit={handleSubmit} className="bg-card rounded-xl shadow-sm border border-border p-6">
        <h2 className="text-lg font-semibold mb-4">Registrar Pago</h2>

        {presupuestoId && (
          <div className="bg-blue-50 text-blue-700 p-3 rounded-lg mb-4 text-sm">
            Pago asociado al Presupuesto #{presupuestoId}
          </div>
        )}

        {error && (
          <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4 text-sm">{error}</div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Paciente *</label>
          <input
            type="text"
            placeholder="Buscar paciente..."
            value={buscarPaciente}
            onChange={(e) => handleBuscarPaciente(e.target.value)}
            className="w-full px-3 py-2 rounded-lg border border-border mb-2 focus:outline-none focus:ring-2 focus:ring-primary/50"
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <div>
            <label className="block text-sm font-medium mb-1">Monto *</label>
            <input
              type="number"defaultMontoValue
              name="monto"
              required
              min="0.01"
              step="0.01"
              defaultValue={preselectedMonto}
              placeholder="0.00"
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-lg"
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Método de Pago *</label>
            <select
              name="metodoPago"
              required
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">Seleccionar...</option>
              <option value="EFECTIVO">💵 Efectivo</option>
              <option value="TARJETA_DEBITO">💳 Tarjeta Débito</option>
              <option value="TARJETA_CREDITO">💳 Tarjeta Crédito</option>
              <option value="TRANSFERENCIA">🏦 Transferencia</option>
              <option value="MERCADOPAGO">📱 MercadoPago</option>
            </select>
          </div>
        </div>

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Descripción</label>
          <input
            type="text"
            name="descripcion"
            defaultValue={presupuestoId ? `Pago presupuesto #${presupuestoId}` : ""}
            placeholder="Ej: Pago parcial presupuesto, Consulta, etc."
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>

        <div className="flex gap-3">
          <button
            type="submit"
            disabled={loading}
            className="bg-accent text-white px-6 py-2 rounded-lg font-medium hover:bg-green-700 transition-colors disabled:opacity-50"
          >
            {loading ? "Registrando..." : "Confirmar Pago"}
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
