"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { CATEGORIAS_ARANCEL, LABEL_CATEGORIA, type CategoriaArancel } from "@/lib/constants";
import { useToast } from "@/context/toast";
import ConfirmModal from "@/components/ConfirmModal";

interface Arancel {
  id: number;
  nombre: string;
  categoria: CategoriaArancel;
  precio: number;
  activo: boolean;
}

interface ArancelHistorial {
  id: number;
  precioAnterior: number;
  precioNuevo: number;
  cambiadoEn: string;
}

interface Profesional {
  id: number;
  nombre: string;
  apellido: string;
}



export default function ArancelesPage() {
  const [aranceles, setAranceles] = useState<Arancel[]>([]);
  const [profesionales, setProfesionales] = useState<Profesional[]>([]);
  const [profesionalId, setProfesionalId] = useState<number | null>(null);
  const [categoriaFiltro, setCategoriaFiltro] = useState<CategoriaArancel | "TODAS">("TODAS");
  const [busqueda, setBusqueda] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [editando, setEditando] = useState<Arancel | null>(null);
  const [loading, setLoading] = useState(false);
  const [cargandoPlantilla, setCargandoPlantilla] = useState(false);
  const [error, setError] = useState("");

  // Edición inline de precio
  const [editandoPrecioId, setEditandoPrecioId] = useState<number | null>(null);
  const [precioInline, setPrecioInline] = useState("");
  const precioInputRef = useRef<HTMLInputElement>(null);

  // Modal ajuste masivo
  const [showAjuste, setShowAjuste] = useState(false);
  const [ajustePct, setAjustePct] = useState("");
  const [ajusteCategoria, setAjusteCategoria] = useState<CategoriaArancel | "">("");
  const [ajusteLoading, setAjusteLoading] = useState(false);

  // Modal copiar lista
  const [showCopiar, setShowCopiar] = useState(false);
  const [copiarOrigenId, setCopiarOrigenId] = useState<number | "">("");
  const [copiarLoading, setCopiarLoading] = useState(false);
  const { show } = useToast();

  // Modal historial
  const [historialArancel, setHistorialArancel] = useState<Arancel | null>(null);
  const [historial, setHistorial] = useState<ArancelHistorial[]>([]);
  const [historialLoading, setHistorialLoading] = useState(false);

  // Modales de confirmación
  type ConfirmConfig = { title: string; message: string; onConfirm: () => void };
  const [confirmConfig, setConfirmConfig] = useState<ConfirmConfig | null>(null);

  useEffect(() => {
    fetch("/api/profesionales")
      .then((r) => r.json())
      .then((data: Profesional[]) => {
        setProfesionales(data);
        const cookieRaw = document.cookie
          .split("; ")
          .find((c) => c.startsWith("profesionalId="))
          ?.split("=")[1];
        const cookieId = cookieRaw?.split(".")[0]; // strip HMAC signature
        const id = cookieId ? parseInt(cookieId) : data[0]?.id ?? null;
        setProfesionalId(id);
      });
  }, []);

  const cargarAranceles = useCallback(() => {
    if (!profesionalId) return;
    fetch(`/api/aranceles?profesionalId=${profesionalId}`)
      .then((r) => r.json())
      .then(setAranceles)
      .catch(() => setError("Error al cargar aranceles"));
  }, [profesionalId]);

  useEffect(() => {
    cargarAranceles();
  }, [cargarAranceles]);

  useEffect(() => {
    if (editandoPrecioId !== null) {
      precioInputRef.current?.focus();
      precioInputRef.current?.select();
    }
  }, [editandoPrecioId]);

  async function cargarPlantilla() {
    if (!profesionalId) return;
    setConfirmConfig({
      title: "Cargar plantilla estándar",
      message: "¿Cargar la plantilla estándar? Esto reemplazará todos los aranceles actuales de este profesional.",
      onConfirm: async () => {
        setConfirmConfig(null);
        setCargandoPlantilla(true);
        const res = await fetch("/api/aranceles/plantilla", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ profesionalId }),
        });
        if (res.ok) cargarAranceles();
        setCargandoPlantilla(false);
      },
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const data = {
      nombre: form.get("nombre"),
      categoria: form.get("categoria"),
      precio: form.get("precio"),
      profesionalId,
    };
    const url = editando ? `/api/aranceles/${editando.id}` : "/api/aranceles";
    const method = editando ? "PUT" : "POST";
    const res = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    if (res.ok) {
      cargarAranceles();
      show(editando ? "Arancel actualizado" : "Arancel creado");
      setShowForm(false);
      setEditando(null);
      (e.target as HTMLFormElement).reset();
    } else {
      const body = await res.json();
      setError(body.error || "Error al guardar");
    }
    setLoading(false);
  }

  function eliminar(id: number) {
    setConfirmConfig({
      title: "Eliminar arancel",
      message: "¿Estás seguro de eliminar este arancel?",
      onConfirm: async () => {
        setConfirmConfig(null);
        const res = await fetch(`/api/aranceles/${id}`, { method: "DELETE" });
        if (res.ok) { cargarAranceles(); show("Arancel eliminado"); }
        else show("Error al eliminar", "error");
      },
    });
  }

  function iniciarEditarPrecio(a: Arancel) {
    setEditandoPrecioId(a.id);
    setPrecioInline(String(a.precio));
  }

  async function guardarPrecioInline(id: number) {
    const precio = parseFloat(precioInline);
    if (isNaN(precio)) { setEditandoPrecioId(null); return; }
    await fetch(`/api/aranceles/${id}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ precio }),
    });
    setEditandoPrecioId(null);
    cargarAranceles();
  }

  async function handleAjuste(e: React.FormEvent) {
    e.preventDefault();
    if (!profesionalId || !ajustePct) return;
    setAjusteLoading(true);
    const res = await fetch("/api/aranceles/ajuste-masivo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        profesionalId,
        porcentaje: ajustePct,
        categoria: ajusteCategoria || undefined,
      }),
    });
    if (res.ok) {
      const data = await res.json();
      show(`${data.actualizados} aranceles actualizados con ${Number(ajustePct) > 0 ? "+" : ""}${ajustePct}%`);
      cargarAranceles();
      setShowAjuste(false);
      setAjustePct("");
      setAjusteCategoria("");
    } else {
      show("Error al aplicar ajuste", "error");
    }
    setAjusteLoading(false);
  }

  function handleCopiar(e: React.FormEvent) {
    e.preventDefault();
    if (!profesionalId || !copiarOrigenId) return;
    setConfirmConfig({
      title: "Copiar lista de aranceles",
      message: "¿Copiar la lista? Se reemplazarán los aranceles actuales de este profesional.",
      onConfirm: async () => {
        setConfirmConfig(null);
        setCopiarLoading(true);
        const res = await fetch("/api/aranceles/copiar", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ origenId: copiarOrigenId, destinoId: profesionalId }),
        });
        if (res.ok) {
          const data = await res.json();
          show(`${data.copiados} aranceles copiados`);
          cargarAranceles();
          setShowCopiar(false);
          setCopiarOrigenId("");
        } else {
          show("Error al copiar aranceles", "error");
        }
        setCopiarLoading(false);
      },
    });
  }

  async function verHistorial(a: Arancel) {
    setHistorialArancel(a);
    setHistorialLoading(true);
    const res = await fetch(`/api/aranceles/${a.id}/historial`);
    const data = await res.json();
    setHistorial(data);
    setHistorialLoading(false);
  }

  function imprimir() {
    window.print();
  }

  const arancelesFiltrados = aranceles
    .filter((a) => categoriaFiltro === "TODAS" || a.categoria === categoriaFiltro)
    .filter((a) => !busqueda || a.nombre.toLowerCase().includes(busqueda.toLowerCase()));

  const porCategoria = CATEGORIAS_ARANCEL.reduce<Record<string, Arancel[]>>((acc, cat) => {
    const items = arancelesFiltrados.filter((a) => a.categoria === cat.value);
    if (items.length > 0) acc[cat.value] = items;
    return acc;
  }, {});

  const profesionalActivo = profesionales.find((p) => p.id === profesionalId);

  return (
    <>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          #print-area, #print-area * { visibility: visible; }
          #print-area { position: absolute; left: 0; top: 0; width: 100%; }
          .no-print { display: none !important; }
        }
      `}</style>

      <div className="max-w-5xl mx-auto pt-12 md:pt-0">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6 no-print">
          <div>
            <h1 className="text-2xl font-bold">Lista de Aranceles</h1>
            <p className="text-muted text-sm mt-0.5">
              Recordatorio de aranceles —{" "}
              {profesionalActivo
                ? `Dr/a. ${profesionalActivo.apellido}, ${profesionalActivo.nombre}`
                : "Sin profesional"}{" "}
              · {aranceles.length} ítems
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={imprimir}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted/10 transition-colors"
              title="Imprimir / Exportar PDF"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Imprimir
            </button>
            {profesionales.length > 1 && (
              <button
                onClick={() => setShowCopiar(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted/10 transition-colors"
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
                </svg>
                Copiar lista
              </button>
            )}
            <button
              onClick={() => setShowAjuste(true)}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted/10 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              Ajuste masivo
            </button>
            <button
              onClick={cargarPlantilla}
              disabled={!profesionalId || cargandoPlantilla}
              className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-border text-sm font-medium hover:bg-muted/10 transition-colors disabled:opacity-50"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
              {cargandoPlantilla ? "Cargando..." : "Cargar plantilla"}
            </button>
            <button
              onClick={() => { setEditando(null); setShowForm(!showForm); setError(""); }}
              className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
            >
              {showForm && !editando ? "Cancelar" : "+ Agregar Arancel"}
            </button>
          </div>
        </div>

        {/* Selector de profesional */}
        {profesionales.length > 1 && (
          <div className="mb-4 no-print">
            <select
              value={profesionalId ?? ""}
              onChange={(e) => setProfesionalId(parseInt(e.target.value))}
              className="px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
            >
              {profesionales.map((p) => (
                <option key={p.id} value={p.id}>
                  Dr/a. {p.apellido}, {p.nombre}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Buscador */}
        <div className="mb-4 no-print">
          <input
            type="text"
            value={busqueda}
            onChange={(e) => setBusqueda(e.target.value)}
            placeholder="Buscar arancel..."
            className="w-full px-4 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50 text-sm"
          />
        </div>

        {/* Formulario agregar / editar */}
        {showForm && (
          <form
            onSubmit={handleSubmit}
            className="bg-card rounded-xl shadow-sm border border-border p-5 mb-6 no-print"
          >
            <h3 className="font-semibold mb-4">{editando ? "Editar Arancel" : "Nuevo Arancel"}</h3>
            {error && <p className="text-red-500 text-sm mb-3">{error}</p>}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">Categoría *</label>
                <select
                  name="categoria"
                  required
                  defaultValue={editando?.categoria || ""}
                  className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="">Seleccionar...</option>
                  {CATEGORIAS_ARANCEL.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Nombre *</label>
                <input
                  type="text"
                  name="nombre"
                  required
                  defaultValue={editando?.nombre || ""}
                  placeholder="Ej: Extracción simple"
                  className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Precio ($)</label>
                <input
                  type="number"
                  name="precio"
                  step="0.01"
                  min="0.01"
                  defaultValue={editando?.precio ?? 0}
                  className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <button
                type="submit"
                disabled={loading}
                className="bg-primary text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
              >
                {loading ? "Guardando..." : editando ? "Guardar cambios" : "Agregar"}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditando(null); setError(""); }}
                className="px-5 py-2 rounded-lg text-sm border border-border hover:bg-muted/10 transition-colors"
              >
                Cancelar
              </button>
            </div>
          </form>
        )}

        {/* Tabs filtro por categoría */}
        <div className="flex flex-wrap gap-2 mb-5 no-print">
          <button
            onClick={() => setCategoriaFiltro("TODAS")}
            className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              categoriaFiltro === "TODAS" ? "bg-primary text-white" : "border border-border hover:bg-muted/10"
            }`}
          >
            Todas
          </button>
          {CATEGORIAS_ARANCEL.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setCategoriaFiltro(cat.value)}
              className={`px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
                categoriaFiltro === cat.value ? "bg-primary text-white" : "border border-border hover:bg-muted/10"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Estado vacío */}
        {!profesionalId && (
          <div className="bg-card rounded-xl border border-border p-8 text-center text-muted">
            Seleccioná un profesional para ver sus aranceles.
          </div>
        )}
        {profesionalId && aranceles.length === 0 && (
          <div className="bg-card rounded-xl border border-border p-8 text-center">
            <p className="text-muted mb-4">Este profesional aún no tiene aranceles cargados.</p>
            <button
              onClick={cargarPlantilla}
              disabled={cargandoPlantilla}
              className="bg-primary text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
            >
              {cargandoPlantilla ? "Cargando..." : "Cargar plantilla estándar"}
            </button>
          </div>
        )}

        {/* Lista agrupada por categoría — área de impresión */}
        <div id="print-area">
          <div className="hidden print:block mb-4">
            <h1 className="text-xl font-bold">Lista de Aranceles</h1>
            {profesionalActivo && (
              <p className="text-sm">Dr/a. {profesionalActivo.apellido}, {profesionalActivo.nombre}</p>
            )}
          </div>

          {Object.entries(porCategoria).map(([cat, items]) => (
            <div key={cat} className="bg-card rounded-xl shadow-sm border border-border mb-4 overflow-hidden">
              <div className="px-5 py-3 bg-muted/5 border-b border-border">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
                  {LABEL_CATEGORIA[cat as CategoriaArancel]}
                </h2>
              </div>
              <div className="divide-y divide-border">
                {items.map((a) => (
                  <div key={a.id} className="flex items-center px-5 py-3 hover:bg-muted/5 group">
                    <span className="flex-1 text-sm">{a.nombre}</span>

                    {/* Precio editable inline */}
                    {editandoPrecioId === a.id ? (
                      <input
                        ref={precioInputRef}
                        type="number"
                        min="0.01"
                        step="0.01"
                        value={precioInline}
                        onChange={(e) => setPrecioInline(e.target.value)}
                        onBlur={() => guardarPrecioInline(a.id)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") guardarPrecioInline(a.id);
                          if (e.key === "Escape") setEditandoPrecioId(null);
                        }}
                        className="w-28 text-right px-2 py-1 rounded border border-primary text-sm focus:outline-none no-print"
                      />
                    ) : (
                      <button
                        onClick={() => iniciarEditarPrecio(a)}
                        title="Click para editar precio"
                        className="no-print text-sm font-medium w-24 text-right hover:text-primary hover:underline transition-colors"
                      >
                        {a.precio === 0 ? (
                          <span className="text-muted">$0</span>
                        ) : (
                          `$${a.precio.toLocaleString("es-AR")}`
                        )}
                      </button>
                    )}

                    {/* Precio solo impresión */}
                    <span className="hidden print:inline text-sm font-medium w-24 text-right">
                      {a.precio === 0 ? "$0" : `$${a.precio.toLocaleString("es-AR")}`}
                    </span>

                    <div className="flex gap-3 ml-6 text-xs no-print">
                      <button
                        onClick={() => { setEditando(a); setShowForm(true); setError(""); }}
                        className="text-primary hover:underline"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => verHistorial(a)}
                        className="text-muted hover:text-primary hover:underline"
                      >
                        Historial
                      </button>
                      <button
                        onClick={() => eliminar(a.id)}
                        className="text-red-500 hover:underline"
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}

          {arancelesFiltrados.length === 0 && aranceles.length > 0 && (
            <div className="bg-card rounded-xl border border-border p-6 text-center text-muted text-sm">
              No hay aranceles que coincidan con la búsqueda.
            </div>
          )}
        </div>
      </div>

      {/* ── Modal: Ajuste masivo de precios ──────────────────────────────── */}
      {showAjuste && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-xl shadow-lg border border-border w-full max-w-sm p-6">
            <h3 className="text-lg font-semibold mb-4">Ajuste masivo de precios</h3>
            <form onSubmit={handleAjuste} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Porcentaje de ajuste *</label>
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    step="0.1"
                    value={ajustePct}
                    onChange={(e) => setAjustePct(e.target.value)}
                    placeholder="Ej: 15 o -10"
                    required
                    className="flex-1 px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                  />
                  <span className="text-lg font-bold">%</span>
                </div>
                <p className="text-xs text-muted mt-1">Positivo para aumentar, negativo para reducir.</p>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Aplicar a</label>
                <select
                  value={ajusteCategoria}
                  onChange={(e) => setAjusteCategoria(e.target.value as CategoriaArancel | "")}
                  className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="">Todas las categorías</option>
                  {CATEGORIAS_ARANCEL.map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={ajusteLoading}
                  className="flex-1 bg-primary text-white py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
                >
                  {ajusteLoading ? "Aplicando..." : "Aplicar ajuste"}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowAjuste(false); setAjustePct(""); setAjusteCategoria(""); }}
                  className="flex-1 py-2 rounded-lg text-sm border border-border hover:bg-muted/10 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Copiar lista de profesional ────────────────────────────── */}
      {showCopiar && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-xl shadow-lg border border-border w-full max-w-sm p-6">
            <h3 className="text-lg font-semibold mb-1">Copiar lista de otro profesional</h3>
            <p className="text-sm text-muted mb-4">
              Se reemplazarán los aranceles actuales de{" "}
              {profesionalActivo ? `Dr/a. ${profesionalActivo.apellido}` : "este profesional"}.
            </p>
            <form onSubmit={handleCopiar} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Copiar desde *</label>
                <select
                  value={copiarOrigenId}
                  onChange={(e) => setCopiarOrigenId(parseInt(e.target.value))}
                  required
                  className="w-full px-3 py-2 rounded-lg border border-border focus:outline-none focus:ring-2 focus:ring-primary/50"
                >
                  <option value="">Seleccionar profesional...</option>
                  {profesionales
                    .filter((p) => p.id !== profesionalId)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        Dr/a. {p.apellido}, {p.nombre}
                      </option>
                    ))}
                </select>
              </div>
              <div className="flex gap-2 pt-2">
                <button
                  type="submit"
                  disabled={copiarLoading || !copiarOrigenId}
                  className="flex-1 bg-primary text-white py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
                >
                  {copiarLoading ? "Copiando..." : "Copiar lista"}
                </button>
                <button
                  type="button"
                  onClick={() => { setShowCopiar(false); setCopiarOrigenId(""); }}
                  className="flex-1 py-2 rounded-lg text-sm border border-border hover:bg-muted/10 transition-colors"
                >
                  Cancelar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal: Historial de precios ───────────────────────────────────── */}
      {historialArancel && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-card rounded-xl shadow-lg border border-border w-full max-w-md p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h3 className="text-lg font-semibold">Historial de precios</h3>
                <p className="text-sm text-muted">{historialArancel.nombre}</p>
              </div>
              <button
                onClick={() => setHistorialArancel(null)}
                className="text-muted hover:text-foreground"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            {historialLoading ? (
              <p className="text-sm text-muted text-center py-4">Cargando...</p>
            ) : historial.length === 0 ? (
              <p className="text-sm text-muted text-center py-4">Sin cambios registrados aún.</p>
            ) : (
              <div className="divide-y divide-border max-h-72 overflow-y-auto">
                {historial.map((h) => {
                  const subio = h.precioNuevo > h.precioAnterior;
                  const diff = Math.abs(h.precioNuevo - h.precioAnterior);
                  const pct =
                    h.precioAnterior > 0
                      ? (((h.precioNuevo - h.precioAnterior) / h.precioAnterior) * 100).toFixed(1)
                      : "—";
                  return (
                    <div key={h.id} className="py-3 flex items-center gap-3">
                      <span className={`text-lg ${subio ? "text-green-500" : "text-red-400"}`}>
                        {subio ? "▲" : "▼"}
                      </span>
                      <div className="flex-1">
                        <p className="text-sm">
                          <span className="line-through text-muted">
                            ${h.precioAnterior.toLocaleString("es-AR")}
                          </span>
                          {" → "}
                          <span className="font-medium">
                            ${h.precioNuevo.toLocaleString("es-AR")}
                          </span>
                        </p>
                        <p className="text-xs text-muted">
                          {new Date(h.cambiadoEn).toLocaleDateString("es-AR", {
                            day: "2-digit",
                            month: "2-digit",
                            year: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                          {" · "}
                          <span className={subio ? "text-green-600" : "text-red-500"}>
                            {subio ? "+" : "-"}${diff.toLocaleString("es-AR")} ({subio ? "+" : ""}
                            {pct}%)
                          </span>
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="pt-4 border-t border-border text-sm flex justify-between items-center">
              <span className="text-muted">Precio actual</span>
              <span className="font-bold">
                ${historialArancel.precio.toLocaleString("es-AR")}
              </span>
            </div>
          </div>
        </div>
      )}
      <ConfirmModal
        open={!!confirmConfig}
        title={confirmConfig?.title ?? ""}
        message={confirmConfig?.message ?? ""}
        confirmLabel="Confirmar"
        danger={confirmConfig?.title === "Eliminar arancel"}
        onConfirm={() => confirmConfig?.onConfirm()}
        onCancel={() => setConfirmConfig(null)}
      />
    </>
  );
}
