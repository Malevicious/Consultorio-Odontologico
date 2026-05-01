import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getProfesionalActivo } from "@/lib/profesional";
import HistoriaClinicaList from "@/components/HistoriaClinicaList";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

function buildUrl(params: Record<string, string | undefined>, page: number) {
  const p = new URLSearchParams();
  if (params.pacienteId) p.set("pacienteId", params.pacienteId);
  if (params.buscar) p.set("buscar", params.buscar);
  if (page > 1) p.set("page", String(page));
  return `/historia-clinica?${p.toString()}`;
}

export default async function HistoriaClinicaPage({
  searchParams,
}: {
  searchParams: Promise<{ pacienteId?: string; page?: string; buscar?: string }>;
}) {
  const { pacienteId, page: pageParam, buscar } = await searchParams;
  const page = Math.max(1, parseInt(pageParam || "1") || 1);
  const profesionalId = await getProfesionalActivo();

  const where: Record<string, unknown> = {};
  if (pacienteId) {
    where.pacienteId = parseInt(pacienteId);
  }
  if (profesionalId) {
    where.paciente = { profesionalId };
  }
  if (buscar) {
    where.OR = [
      { descripcion: { contains: buscar } },
      { diagnostico: { contains: buscar } },
      { tratamientoRealizado: { contains: buscar } },
    ];
  }

  const [registros, total] = await Promise.all([
    prisma.historiaClinica.findMany({
      where,
      include: { paciente: true },
      orderBy: { fecha: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.historiaClinica.count({ where }),
  ]);

  const totalPages = Math.ceil(total / PAGE_SIZE);

  const paciente = pacienteId
    ? await prisma.paciente.findUnique({ where: { id: parseInt(pacienteId) } })
    : null;

  return (
    <div className="max-w-4xl mx-auto pt-12 md:pt-0">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Historia Clínica</h1>
          {paciente && (
            <p className="text-muted text-sm">
              {paciente.apellido}, {paciente.nombre} — DNI: {paciente.dni}
            </p>
          )}
        </div>
        <Link
          href={`/historia-clinica/nueva${pacienteId ? `?pacienteId=${pacienteId}` : ""}`}
          className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          + Nueva Consulta
        </Link>
      </div>

      {/* Filtro búsqueda */}
      <form className="mb-5 flex gap-2" method="get" action="/historia-clinica">
        {pacienteId && <input type="hidden" name="pacienteId" value={pacienteId} />}
        <input
          type="text"
          name="buscar"
          defaultValue={buscar || ""}
          placeholder="Buscar en descripción, diagnóstico, tratamiento..."
          className="flex-1 px-4 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
        <button
          type="submit"
          className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
        >
          Buscar
        </button>
        {buscar && (
          <Link
            href={`/historia-clinica${pacienteId ? `?pacienteId=${pacienteId}` : ""}`}
            className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-gray-50 transition-colors"
          >
            Limpiar
          </Link>
        )}
      </form>

      <HistoriaClinicaList registros={registros} pacienteId={pacienteId} />

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-6">
          <p className="text-sm text-muted">
            {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, total)} de {total} registros
          </p>
          <div className="flex gap-2">
            {page > 1 && (
              <Link
                href={buildUrl({ pacienteId, buscar }, page - 1)}
                className="px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-gray-50 transition-colors"
              >
                ← Anterior
              </Link>
            )}
            {page < totalPages && (
              <Link
                href={buildUrl({ pacienteId, buscar }, page + 1)}
                className="px-3 py-1.5 rounded-lg border border-border text-sm hover:bg-gray-50 transition-colors"
              >
                Siguiente →
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
