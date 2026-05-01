"use client";

import { useState, useCallback, useEffect } from "react";

// FDI notation: quadrants 1-4, teeth 1-8
const DIENTES_SUPERIOR = [18,17,16,15,14,13,12,11,21,22,23,24,25,26,27,28];
const DIENTES_INFERIOR = [48,47,46,45,44,43,42,41,31,32,33,34,35,36,37,38];

const CARAS = ["vestibular", "mesial", "oclusal", "distal", "palatino"] as const;
type Cara = typeof CARAS[number];

const ESTADOS: Record<string, { label: string; color: string }> = {
  sano:         { label: "Sano",          color: "#e2e8f0" },
  caries:       { label: "Caries",        color: "#e53e3e" },
  restauracion: { label: "Restauración",  color: "#3182ce" },
  sellante:     { label: "Sellante",      color: "#38a169" },
  corona:       { label: "Corona",        color: "#d69e2e" },
  endodoncia:   { label: "Endodoncia",    color: "#805ad5" },
  fractura:     { label: "Fractura",      color: "#dd6b20" },
};

const ESTADOS_PIEZA: Record<string, { label: string; symbol: string; color: string }> = {
  presente:   { label: "Presente",     symbol: "",  color: "" },
  ausente:    { label: "Ausente",      symbol: "✕", color: "#e53e3e" },
  extraccion: { label: "A extraer",    symbol: "↓", color: "#dd6b20" },
  implante:   { label: "Implante",     symbol: "▲", color: "#805ad5" },
  protesis:   { label: "Prótesis",     symbol: "P", color: "#3182ce" },
};

type DatosDiente = Record<Cara, string>;
type DatosOdontograma = Record<string, DatosDiente & { estado?: string }>;

interface OdontogramaProps {
  pacienteId: number;
  readOnly?: boolean;
}

function getDefaultDiente(): DatosDiente & { estado?: string } {
  return {
    vestibular: "sano",
    mesial: "sano",
    oclusal: "sano",
    distal: "sano",
    palatino: "sano",
    estado: "presente",
  };
}

// SVG tooth component - simplified 5-face diagram
function DienteSVG({
  numero,
  datos,
  onClickCara,
  onClickPieza,
  isSelected,
}: {
  numero: number;
  datos: DatosDiente & { estado?: string };
  onClickCara: (cara: Cara) => void;
  onClickPieza: () => void;
  isSelected: boolean;
}) {
  const estadoPieza = datos.estado || "presente";
  const esAusente = estadoPieza === "ausente";
  const size = 48;
  const center = size / 2;
  const outer = size / 2 - 2;
  const inner = size / 4;

  return (
    <div className="flex flex-col items-center gap-0.5">
      <span className="text-[10px] font-bold text-muted select-none">{numero}</span>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className={`cursor-pointer transition-transform ${isSelected ? "ring-2 ring-primary rounded" : ""} ${esAusente ? "opacity-40" : ""}`}
      >
        {/* Vestibular (top) */}
        <polygon
          points={`${center},2 ${size - 2},2 ${center + inner},${center - inner} ${center - inner},${center - inner} 2,2`}
          fill={ESTADOS[datos.vestibular]?.color || "#e2e8f0"}
          stroke="#94a3b8"
          strokeWidth="1"
          onClick={(e) => { e.stopPropagation(); onClickCara("vestibular"); }}
          className="hover:brightness-90 cursor-pointer"
        />
        {/* Distal (right) */}
        <polygon
          points={`${size - 2},2 ${size - 2},${size - 2} ${center + inner},${center + inner} ${center + inner},${center - inner}`}
          fill={ESTADOS[datos.distal]?.color || "#e2e8f0"}
          stroke="#94a3b8"
          strokeWidth="1"
          onClick={(e) => { e.stopPropagation(); onClickCara("distal"); }}
          className="hover:brightness-90 cursor-pointer"
        />
        {/* Palatino/Lingual (bottom) */}
        <polygon
          points={`${size - 2},${size - 2} 2,${size - 2} ${center - inner},${center + inner} ${center + inner},${center + inner}`}
          fill={ESTADOS[datos.palatino]?.color || "#e2e8f0"}
          stroke="#94a3b8"
          strokeWidth="1"
          onClick={(e) => { e.stopPropagation(); onClickCara("palatino"); }}
          className="hover:brightness-90 cursor-pointer"
        />
        {/* Mesial (left) */}
        <polygon
          points={`2,${size - 2} 2,2 ${center - inner},${center - inner} ${center - inner},${center + inner}`}
          fill={ESTADOS[datos.mesial]?.color || "#e2e8f0"}
          stroke="#94a3b8"
          strokeWidth="1"
          onClick={(e) => { e.stopPropagation(); onClickCara("mesial"); }}
          className="hover:brightness-90 cursor-pointer"
        />
        {/* Oclusal/Incisal (center) */}
        <rect
          x={center - inner}
          y={center - inner}
          width={inner * 2}
          height={inner * 2}
          fill={ESTADOS[datos.oclusal]?.color || "#e2e8f0"}
          stroke="#94a3b8"
          strokeWidth="1"
          onClick={(e) => { e.stopPropagation(); onClickCara("oclusal"); }}
          className="hover:brightness-90 cursor-pointer"
        />
        {/* Pieza state overlay */}
        {estadoPieza !== "presente" && (
          <text
            x={center}
            y={center + 5}
            textAnchor="middle"
            fontSize="18"
            fontWeight="bold"
            fill={ESTADOS_PIEZA[estadoPieza]?.color || "#e53e3e"}
            className="pointer-events-none select-none"
          >
            {ESTADOS_PIEZA[estadoPieza]?.symbol}
          </text>
        )}
      </svg>
      {/* Right-click for tooth-level state */}
      <button
        onClick={onClickPieza}
        className="text-[9px] text-muted hover:text-primary transition-colors leading-tight"
        title="Estado de la pieza"
      >
        {estadoPieza !== "presente" ? ESTADOS_PIEZA[estadoPieza]?.label : "·"}
      </button>
    </div>
  );
}

export default function Odontograma({ pacienteId, readOnly = false }: OdontogramaProps) {
  const [datos, setDatos] = useState<DatosOdontograma>({});
  const [selectedDiente, setSelectedDiente] = useState<number | null>(null);
  const [selectedCara, setSelectedCara] = useState<Cara | null>(null);
  const [showPiezaMenu, setShowPiezaMenu] = useState<number | null>(null);
  const [saving, setSaving] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [saveError, setSaveError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);

  // Warn user before leaving with unsaved changes
  useEffect(() => {
    if (!dirty) return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);

  // Load odontogram data
  useEffect(() => {
    setLoaded(false);
    setLoadError(false);
    fetch(`/api/odontograma?pacienteId=${pacienteId}`)
      .then((res) => res.json())
      .then((data) => {
        if (data.datos) {
          try {
            setDatos(typeof data.datos === "string" ? JSON.parse(data.datos) : data.datos);
          } catch {
            setDatos({});
          }
        }
        setLoaded(true);
      })
      .catch((err) => {
        console.error("Error al cargar odontograma:", err);
        setLoaded(true);
        setLoadError(true);
      });
  }, [pacienteId, retryKey]);

  const getDiente = useCallback(
    (num: number) => datos[String(num)] || getDefaultDiente(),
    [datos]
  );

  const handleClickCara = useCallback(
    (num: number, cara: Cara) => {
      if (readOnly) return;
      setSelectedDiente(num);
      setSelectedCara(cara);
      setShowPiezaMenu(null);
    },
    [readOnly]
  );

  const handleClickPieza = useCallback(
    (num: number) => {
      if (readOnly) return;
      setShowPiezaMenu(showPiezaMenu === num ? null : num);
      setSelectedDiente(null);
      setSelectedCara(null);
    },
    [readOnly, showPiezaMenu]
  );

  const setEstadoCara = useCallback(
    (estado: string) => {
      if (!selectedDiente || !selectedCara) return;
      setDatos((prev) => {
        const d = { ...prev };
        const key = String(selectedDiente);
        d[key] = { ...(d[key] || getDefaultDiente()), [selectedCara]: estado };
        return d;
      });
      setDirty(true);
      setSelectedCara(null);
    },
    [selectedDiente, selectedCara]
  );

  const setEstadoPieza = useCallback(
    (num: number, estado: string) => {
      setDatos((prev) => {
        const d = { ...prev };
        const key = String(num);
        d[key] = { ...(d[key] || getDefaultDiente()), estado };
        return d;
      });
      setDirty(true);
      setShowPiezaMenu(null);
    },
    []
  );

  const handleSave = async () => {
    setSaving(true);
    setSaveError(false);
    try {
      const res = await fetch("/api/odontograma", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pacienteId, datos }),
      });
      if (!res.ok) throw new Error();
      setDirty(false);
    } catch {
      setSaveError(true);
    }
    setSaving(false);
  };

  if (!loaded) {
    return <div className="text-muted text-sm py-4">Cargando odontograma...</div>;
  }

  if (loadError) {
    return (
      <div className="rounded-lg bg-red-50 border border-red-200 p-4 text-sm text-red-700 flex items-center justify-between">
        <span>No se pudo cargar el odontograma.</span>
        <button
          onClick={() => setRetryKey((k) => k + 1)}
          className="underline hover:no-underline font-medium"
        >
          Reintentar
        </button>
      </div>
    );
  }

  const renderRow = (dientes: number[], label: string) => (
    <div className="flex flex-col items-center">
      <span className="text-xs font-semibold text-muted mb-1">{label}</span>
      <div className="flex gap-0.5 md:gap-1 flex-wrap justify-center">
        {dientes.map((num) => (
          <DienteSVG
            key={num}
            numero={num}
            datos={getDiente(num)}
            onClickCara={(cara) => handleClickCara(num, cara)}
            onClickPieza={() => handleClickPieza(num)}
            isSelected={selectedDiente === num}
          />
        ))}
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Reference labels */}
      <div className="flex flex-wrap gap-2 text-[10px]">
        {Object.entries(ESTADOS).map(([key, val]) => (
          <span key={key} className="flex items-center gap-1">
            <span
              className="w-3 h-3 rounded-sm inline-block border border-gray-300"
              style={{ backgroundColor: val.color }}
            />
            {val.label}
          </span>
        ))}
        <span className="ml-2 border-l border-border pl-2 flex items-center gap-1">
          Pieza:
        </span>
        {Object.entries(ESTADOS_PIEZA).filter(([k]) => k !== "presente").map(([key, val]) => (
          <span key={key} className="flex items-center gap-1">
            <span className="font-bold" style={{ color: val.color }}>{val.symbol}</span>
            {val.label}
          </span>
        ))}
      </div>

      {/* Upper teeth */}
      {renderRow(DIENTES_SUPERIOR, "Arcada Superior")}

      {/* Divider */}
      <div className="border-t-2 border-primary/30 mx-4" />

      {/* Lower teeth */}
      {renderRow(DIENTES_INFERIOR, "Arcada Inferior")}

      {/* Face state selector */}
      {selectedDiente && selectedCara && !readOnly && (
        <div className="bg-card border border-border rounded-lg p-3 shadow-md">
          <p className="text-sm font-medium mb-2">
            Pieza {selectedDiente} — Cara{" "}
            <span className="capitalize">{selectedCara === "palatino" ? "palatino/lingual" : selectedCara}</span>
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ESTADOS).map(([key, val]) => (
              <button
                key={key}
                onClick={() => setEstadoCara(key)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border hover:bg-gray-100 text-sm transition-colors"
              >
                <span
                  className="w-3 h-3 rounded-sm inline-block"
                  style={{ backgroundColor: val.color }}
                />
                {val.label}
              </button>
            ))}
            <button
              onClick={() => { setSelectedDiente(null); setSelectedCara(null); }}
              className="px-3 py-1.5 rounded-lg text-sm text-muted hover:text-foreground transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Tooth-level state selector */}
      {showPiezaMenu !== null && !readOnly && (
        <div className="bg-card border border-border rounded-lg p-3 shadow-md">
          <p className="text-sm font-medium mb-2">
            Estado de pieza {showPiezaMenu}
          </p>
          <div className="flex flex-wrap gap-2">
            {Object.entries(ESTADOS_PIEZA).map(([key, val]) => (
              <button
                key={key}
                onClick={() => setEstadoPieza(showPiezaMenu, key)}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-border hover:bg-gray-100 text-sm transition-colors"
              >
                {val.symbol && (
                  <span className="font-bold" style={{ color: val.color }}>{val.symbol}</span>
                )}
                {val.label}
              </button>
            ))}
            <button
              onClick={() => setShowPiezaMenu(null)}
              className="px-3 py-1.5 rounded-lg text-sm text-muted hover:text-foreground transition-colors"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}

      {/* Save button */}
      {!readOnly && (
        <div className="flex flex-col items-end gap-2">
          {saveError && (
            <p className="text-red-600 text-xs">Error al guardar. Intente nuevamente.</p>
          )}
          <button
            onClick={handleSave}
            disabled={saving || !dirty}
            className="bg-primary text-white px-5 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50"
          >
            {saving ? "Guardando..." : dirty ? "Guardar Odontograma" : "Guardado ✓"}
          </button>
        </div>
      )}
    </div>
  );
}
