"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter } from "next/navigation";

interface Paciente {
  id: number;
  nombre: string;
  apellido: string;
  dni: string;
  obraSocial?: string | null;
}

interface Turno {
  id: number;
  fecha: string;
  horaInicio: string;
  horaFin: string;
  motivo?: string | null;
  estado: string;
  paciente: Paciente;
}

interface Profesional {
  id: number;
  nombre: string;
  apellido: string;
  matricula: string;
  especialidad?: string | null;
}

interface Presupuesto {
  id: number;
  total: number;
  estado: string;
  fecha: string;
  paciente: Paciente;
}

interface HistoriaClinica {
  id: number;
  descripcion: string;
  diagnostico?: string | null;
  fecha: string;
  paciente: Paciente;
}

interface SearchResults {
  pacientes: Paciente[];
  turnos: Turno[];
  profesionales: Profesional[];
  presupuestos: Presupuesto[];
  historiaClinica: HistoriaClinica[];
}

export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResults>({ pacientes: [], turnos: [], profesionales: [], presupuestos: [], historiaClinica: [] });
  const [loading, setLoading] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Keyboard shortcut: Ctrl+K
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        setOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Focus input when opening
  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 50);
      setQuery("");
      setResults({ pacientes: [], turnos: [], profesionales: [], presupuestos: [], historiaClinica: [] });
      setSelectedIndex(0);
    }
  }, [open]);

  // Debounced search
  useEffect(() => {
    if (!query || query.length < 2) {
      setResults({ pacientes: [], turnos: [], profesionales: [], presupuestos: [], historiaClinica: [] });
      return;
    }

    clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/search?q=${encodeURIComponent(query)}`);
        const data = await res.json();
        setResults(data);
        setSelectedIndex(data.pacientes.length > 0 || data.turnos.length > 0 || data.profesionales.length > 0 ? 0 : -1);
      } catch (err) {
        console.error("Error en búsqueda global:", err);
      }
      setLoading(false);
    }, 250);

    return () => clearTimeout(debounceRef.current);
  }, [query]);

  // Build flat list of navigable items
  const items: { type: string; label: string; sub: string; href: string }[] = [];
  results.pacientes.forEach((p) =>
    items.push({
      type: "Paciente",
      label: `${p.apellido}, ${p.nombre}`,
      sub: `DNI: ${p.dni}${p.obraSocial ? ` · ${p.obraSocial}` : ""}`,
      href: `/pacientes/${p.id}`,
    })
  );
  results.turnos.forEach((t) =>
    items.push({
      type: "Turno",
      label: `${t.paciente.apellido}, ${t.paciente.nombre}`,
      sub: `${new Date(t.fecha).toLocaleDateString("es-AR", { timeZone: "UTC" })} ${t.horaInicio} · ${t.estado}`,
      href: `/turnos/${t.id}`,
    })
  );
  results.profesionales.forEach((p) =>
    items.push({
      type: "Profesional",
      label: `${p.apellido}, ${p.nombre}`,
      sub: `Mat: ${p.matricula}${p.especialidad ? ` · ${p.especialidad}` : ""}`,
      href: `/profesionales`,
    })
  );
  results.presupuestos.forEach((p) =>
    items.push({
      type: "Presupuesto",
      label: `${p.paciente.apellido}, ${p.paciente.nombre}`,
      sub: `Presupuesto #${p.id} · $${p.total.toLocaleString("es-AR")} · ${p.estado}`,
      href: `/presupuestos?pacienteId=${p.paciente.id}`,
    })
  );
  results.historiaClinica.forEach((hc) =>
    items.push({
      type: "HC",
      label: `${hc.paciente.apellido}, ${hc.paciente.nombre}`,
      sub: hc.diagnostico ? `${hc.descripcion} · Dx: ${hc.diagnostico}` : hc.descripcion,
      href: `/historia-clinica?pacienteId=${hc.paciente.id}`,
    })
  );

  const navigate = useCallback(
    (href: string) => {
      setOpen(false);
      router.push(href);
    },
    [router]
  );

  // Keyboard navigation
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((i) => Math.min(i + 1, items.length - 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((i) => Math.max(i - 1, 0));
    } else if (e.key === "Enter" && items[selectedIndex]) {
      e.preventDefault();
      navigate(items[selectedIndex].href);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center pt-[15vh]">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={() => setOpen(false)}
      />

      {/* Modal */}
      <div className="relative w-full max-w-lg mx-4 bg-card rounded-xl shadow-2xl border border-border overflow-hidden">
        {/* Search input */}
        <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
          <svg className="w-5 h-5 text-muted flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Buscar pacientes, turnos, presupuestos, historia clínica..."
            className="flex-1 bg-transparent outline-none text-sm placeholder:text-muted min-h-0"
          />
          {loading && (
            <div className="w-4 h-4 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          )}
          <kbd className="hidden md:inline-flex text-[10px] bg-gray-100 text-muted px-1.5 py-0.5 rounded border border-border font-mono">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[50vh] overflow-y-auto">
          {query.length >= 2 && items.length === 0 && !loading && (
            <div className="px-4 py-8 text-center text-muted text-sm">
              No se encontraron resultados para &quot;{query}&quot;
            </div>
          )}

          {items.length > 0 && (
            <div className="py-2">
              {items.map((item, idx) => (
                <button
                  key={`${item.type}-${idx}`}
                  onClick={() => navigate(item.href)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors min-h-0 ${
                    idx === selectedIndex ? "bg-primary-light" : "hover:bg-gray-50"
                  }`}
                >
                  <span className="text-[10px] font-bold uppercase tracking-wide text-muted bg-gray-100 px-1.5 py-0.5 rounded flex-shrink-0">
                    {item.type === "Paciente" ? "👤" : item.type === "Turno" ? "📅" : item.type === "Presupuesto" ? "📋" : item.type === "HC" ? "🩺" : "👨‍⚕️"}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">{item.label}</p>
                    <p className="text-xs text-muted truncate">{item.sub}</p>
                  </div>
                  <svg className="w-4 h-4 text-muted flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                  </svg>
                </button>
              ))}
            </div>
          )}

          {query.length < 2 && (
            <div className="px-4 py-6 text-center text-muted text-sm">
              Escribí al menos 2 caracteres para buscar
            </div>
          )}
        </div>

        {/* Footer hint */}
        <div className="px-4 py-2 border-t border-border bg-gray-50/50 flex items-center gap-4 text-[10px] text-muted">
          <span>
            <kbd className="bg-gray-100 px-1 py-0.5 rounded border border-border font-mono">↑↓</kbd> navegar
          </span>
          <span>
            <kbd className="bg-gray-100 px-1 py-0.5 rounded border border-border font-mono">Enter</kbd> abrir
          </span>
          <span>
            <kbd className="bg-gray-100 px-1 py-0.5 rounded border border-border font-mono">Esc</kbd> cerrar
          </span>
        </div>
      </div>
    </div>
  );
}
