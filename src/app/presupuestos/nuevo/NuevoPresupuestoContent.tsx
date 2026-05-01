"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LABEL_CATEGORIA } from "@/lib/constants";
import { useToast } from "@/context/toast";

interface Paciente {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
}

interface Tratamiento {
  id: number;
  nombre: string;
  precio: number;
}

interface Arancel {
  id: number;
  nombre: string;
  categoria: string;
  precio: number;
}

interface ItemPresupuesto {
  tratamientoId?: number;
  arancelId?: number;
  nombre: string;
  precioUnitario: number;
  cantidad: number;
  pieza: string;
}

export default function NuevoPresupuestoContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { show } = useToast();
  const [pacientes, setPacientes] = useState<Paciente[]>([]);
  const [buscarPaciente, setBuscarPaciente] = useState("");
  const [tratamientos, setTratamientos] = useState<Tratamiento[]>([]);
  const [aranceles, setAranceles] = useState<Arancel[]>([]);
  const [tabFuente, setTabFuente] = useState<"aranceles" | "tratamientos">("aranceles");
  const [items, setItems] = useState<ItemPresupuesto[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>(undefined);

  const preselectedPacienteId = searchParams.get("pacienteId") || "";

  // Load tratamientos y aranceles once on mount
  useEffect(() => {
    const cookieRaw = document.cookie
      .split("; ")
      .find((c) => c.startsWith("profesionalId="))
      ?.split("=")[1];
    const cookieId = cookieRaw?.split(".")[0]; // strip HMAC signature

    Promise.all([
      fetch("/api/tratamientos").then((r) => r.json()),
      cookieId
        ? fetch(`/api/aranceles?profesionalId=${cookieId}`).then((r) => r.json())
        : Promise.resolve([]),
    ]).then(([t, a]) => {
      setTratamientos(t);
      setAranceles(a);
      if (a.length === 0) setTabFuente("tratamientos");
    });
  }, []);

  // Debounced patient search
  useEffect(() => {
    if (buscarPaciente.length < 2) {
      if (!preselectedPacienteId) setPacientes([]);
      return;
    }
    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      fetch(`/api/pacientes?buscar=${encodeURIComponent(buscarPaciente)}`)
        .then((r) => r.json())
        .then(setPacientes)
        .catch(() => {});
    }, 300);
    return () => clearTimeout(debounceRef.current);
  }, [buscarPaciente, preselectedPacienteId]);

  // Pre-load the preselected patient
  useEffect(() => {
    if (!preselectedPacienteId) return;
    fetch(`/api/pacientes/${preselectedPacienteId}`)
      .then((r) => r.json())
      .then((p: Paciente) => { if (p && p.id) setPacientes([p]); })
      .catch(() => {});
  }, [preselectedPacienteId]);

  function agregarDesdeArancel(a: Arancel) {
    setItems((prev) => [
      ...prev,
      { arancelId: a.id, nombre: a.nombre, precioUnitario: a.precio, cantidad: 1, pieza: "" },
    ]);
  }

  function agregarDesdeTratamiento(t: Tratamiento) {
    setItems((prev) => [
      ...prev,
      { tratamientoId: t.id, nombre: t.nombre, precioUnitario: t.precio, cantidad: 1, pieza: "" },
    ]);
  }

  function eliminarItem(index: number) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  function actualizarItem(index: number, campo: "cantidad" | "precioUnitario" | "pieza", valor: string | number) {
    setItems((prev) => {
      const next = [...prev];
      const item = { ...next[index] };
      if (campo === "cantidad") item.cantidad = typeof valor === "number" ? valor : parseInt(valor as string) || 1;
      else if (campo === "precioUnitario") item.precioUnitario = typeof valor === "number" ? valor : parseFloat(valor as string) || 0;
      else item.pieza = String(valor);
      next[index] = item;
      return next;
    });
  }

  const total = items.reduce((sum, item) => sum + item.precioUnitario * item.cantidad, 0);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");

    if (items.length === 0) {
      setError("Agregue al menos un ítem");
      setLoading(false);
      return;
    }

    const formData = new FormData(e.currentTarget);
    const data = {
      pacienteId: formData.get("pacienteId"),
      observaciones: formData.get("observaciones"),
      items: items.map((item) => ({
        tratamientoId: item.tratamientoId ?? null,
        arancelId: item.arancelId ?? null,
        precioUnitario: item.precioUnitario,
        cantidad: item.cantidad,
        pieza: item.pieza || null,
      })),
    };

    const res = await fetch("/api/presupuestos", {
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

    show("Presupuesto creado exitosamente");
    router.push("/presupuestos");
    router.refresh();
  }

  // Aranceles agrupados por categoría para el selector
  const categorias = [...new Set(aranceles.map((a) => a.categoria))];

  return (
    <div className="max-w-3xl mx-auto pt-12 md:pt-0">
      <form onSubmit={handleSubmit} className="bg-card rounded-xl shadow-sm border border-border p-6">
        <h2 className="text-lg font-semibold mb-4">Nuevo Presupuesto</h2>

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

        {/* Tabs aranceles / tratamientos */}
        <div className="mb-3">
          <div className="flex gap-1 border-b border-border mb-3">
            <button
              type="button"
              onClick={() => setTabFuente("aranceles")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                tabFuente === "aranceles"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              Desde Aranceles
              {aranceles.length > 0 && (
                <span className="ml-1.5 text-xs bg-primary/10 text-primary px-1.5 py-0.5 rounded-full">
                  {aranceles.length}
                </span>
              )}
            </button>
            <button
              type="button"
              onClick={() => setTabFuente("tratamientos")}
              className={`px-4 py-2 text-sm font-medium border-b-2 transition-colors ${
                tabFuente === "tratamientos"
                  ? "border-primary text-primary"
                  : "border-transparent text-muted hover:text-foreground"
              }`}
            >
              Desde Tratamientos
            </button>
          </div>

          {tabFuente === "aranceles" && (
            <div>
              {aranceles.length === 0 ? (
                <p className="text-sm text-muted py-2">
                  El profesional activo no tiene aranceles cargados.{" "}
                  <a href="/aranceles" className="text-primary underline">Ir a Aranceles</a>
                </p>
              ) : (
                <select
                  onChange={(e) => {
                    const a = aranceles.find((a) => a.id === parseInt(e.target.value));
                    if (a) agregarDesdeArancel(a);
                    e.target.value = "";
                  }}
                  className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="">Seleccionar arancel...</option>
                  {categorias.map((cat) => (
                    <optgroup key={cat} label={LABEL_CATEGORIA[cat] ?? cat}>
                      {aranceles
                        .filter((a) => a.categoria === cat)
                        .map((a) => (
                          <option key={a.id} value={a.id}>
                            {a.nombre} — ${a.precio.toLocaleString("es-AR")}
                          </option>
                        ))}
                    </optgroup>
                  ))}
                </select>
              )}
            </div>
          )}

          {tabFuente === "tratamientos" && (
            <select
              onChange={(e) => {
                const t = tratamientos.find((t) => t.id === parseInt(e.target.value));
                if (t) agregarDesdeTratamiento(t);
                e.target.value = "";
              }}
              className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              <option value="">Seleccionar tratamiento...</option>
              {tratamientos.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.nombre} — ${t.precio.toLocaleString("es-AR")}
                </option>
              ))}
            </select>
          )}
        </div>

        {/* Items del presupuesto */}
        {items.length > 0 && (
          <div className="border border-border rounded-lg overflow-hidden mb-4">
            <table className="w-full text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left p-3 font-medium">Ítem</th>
                  <th className="text-left p-3 font-medium w-20">Pieza</th>
                  <th className="text-left p-3 font-medium w-16">Cant.</th>
                  <th className="text-right p-3 font-medium w-24">Precio</th>
                  <th className="text-right p-3 font-medium w-28">Subtotal</th>
                  <th className="p-3 w-10"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {items.map((item, i) => (
                  <tr key={i}>
                    <td className="p-3">
                      <span>{item.nombre}</span>
                      {item.arancelId && (
                        <span className="ml-1.5 text-[10px] bg-primary/10 text-primary px-1 py-0.5 rounded">arancel</span>
                      )}
                    </td>
                    <td className="p-3">
                      <input type="text" value={item.pieza}
                        onChange={(e) => actualizarItem(i, "pieza", e.target.value)}
                        placeholder="Ej: 36"
                        className="w-full px-2 py-1 rounded border border-border text-sm" />
                    </td>
                    <td className="p-3">
                      <input type="number" min="1" value={item.cantidad}
                        onChange={(e) => actualizarItem(i, "cantidad", parseInt(e.target.value) || 1)}
                        className="w-full px-2 py-1 rounded border border-border text-sm" />
                    </td>
                    <td className="p-3 text-right">
                      <input type="number" min="0.01" step="0.01" value={item.precioUnitario}
                        onChange={(e) => actualizarItem(i, "precioUnitario", parseFloat(e.target.value) || 0)}
                        className="w-full px-2 py-1 rounded border border-border text-sm text-right" />
                    </td>
                    <td className="p-3 text-right font-medium">
                      ${(item.precioUnitario * item.cantidad).toLocaleString("es-AR")}
                    </td>
                    <td className="p-3">
                      <button type="button" onClick={() => eliminarItem(i)} className="text-danger hover:text-red-700">✕</button>
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-gray-50">
                <tr>
                  <td colSpan={4} className="p-3 text-right font-bold">TOTAL</td>
                  <td className="p-3 text-right font-bold text-lg">${total.toLocaleString("es-AR")}</td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        )}

        <div className="mb-4">
          <label className="block text-sm font-medium mb-1">Observaciones</label>
          <textarea name="observaciones" rows={2}
            className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50" />
        </div>

        <div className="flex gap-3">
          <button type="submit" disabled={loading}
            className="bg-primary text-white px-6 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50">
            {loading ? "Guardando..." : "Crear Presupuesto"}
          </button>
          <button type="button" onClick={() => router.back()}
            className="px-6 py-2 rounded-lg border border-border hover:bg-gray-50 transition-colors">
            Cancelar
          </button>
        </div>
      </form>
    </div>
  );
}
