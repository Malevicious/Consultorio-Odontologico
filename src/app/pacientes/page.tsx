import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getProfesionalActivo } from "@/lib/profesional";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 25;

export default async function PacientesPage({
  searchParams,
}: {
  searchParams: Promise<{ buscar?: string; page?: string }>;
}) {
  const { buscar, page } = await searchParams;
  const query = buscar || "";
  const profesionalId = await getProfesionalActivo();
  const currentPage = Math.max(1, parseInt(page || "1") || 1);

  const where: Record<string, unknown> = {};
  if (profesionalId) where.profesionalId = profesionalId;
  if (query) {
    where.OR = [
      { nombre: { contains: query } },
      { apellido: { contains: query } },
      { dni: { contains: query } },
    ];
  }

  const [pacientes, total] = await Promise.all([
    prisma.paciente.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { apellido: "asc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.paciente.count({
      where: Object.keys(where).length > 0 ? where : undefined,
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const buildUrl = (p: number) => {
    const params = new URLSearchParams();
    if (query) params.set("buscar", query);
    params.set("page", String(p));
    return `/pacientes?${params.toString()}`;
  };

  return (
    <div className="max-w-6xl mx-auto">
      <div className="flex items-center justify-between mb-6 pt-12 md:pt-0">
        <div>
          <h1 className="text-2xl font-bold">Pacientes</h1>
          <p className="text-muted text-sm">{total} pacientes registrados</p>
        </div>
        <Link
          href="/pacientes/nuevo"
          className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          + Nuevo Paciente
        </Link>
      </div>

      {/* Buscador */}
      <form className="mb-6">
        <input
          type="text"
          name="buscar"
          defaultValue={query}
          placeholder="Buscar por nombre, apellido o DNI..."
          className="w-full px-4 py-3 rounded-lg border border-border bg-card focus:outline-none focus:ring-2 focus:ring-primary/50"
        />
      </form>

      {/* Lista de pacientes */}
      {pacientes.length === 0 ? (
        <div className="bg-card rounded-xl p-8 text-center border border-border">
          <p className="text-muted text-lg">No se encontraron pacientes</p>
          <Link href="/pacientes/nuevo" className="text-primary font-medium mt-2 inline-block">
            Agregar el primer paciente
          </Link>
        </div>
      ) : (
        <>
          <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden mb-4">
            <div className="divide-y divide-border">
              {pacientes.map((paciente) => (
                <Link
                  key={paciente.id}
                  href={`/pacientes/${paciente.id}`}
                  className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors block"
                >
                  <div className="flex items-center gap-3">
                    <div className="bg-primary-light text-primary font-bold w-11 h-11 rounded-full flex items-center justify-center text-sm">
                      {paciente.apellido[0]}{paciente.nombre[0]}
                    </div>
                    <div>
                      <p className="font-medium">{paciente.apellido}, {paciente.nombre}</p>
                      <p className="text-sm text-muted">DNI: {paciente.dni}{paciente.obraSocial && ` · ${paciente.obraSocial}`}</p>
                    </div>
                  </div>
                  <div className="text-right text-sm text-muted hidden md:block">
                    {paciente.telefono && <p>📞 {paciente.telefono}</p>}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <p className="text-muted">
                Página {currentPage} de {totalPages} · {total} pacientes
              </p>
              <div className="flex gap-2">
                {currentPage > 1 && (
                  <Link
                    href={buildUrl(currentPage - 1)}
                    className="px-3 py-2 rounded-lg border border-border hover:bg-gray-50 transition-colors"
                  >
                    ← Anterior
                  </Link>
                )}
                {currentPage < totalPages && (
                  <Link
                    href={buildUrl(currentPage + 1)}
                    className="px-3 py-2 rounded-lg border border-border hover:bg-gray-50 transition-colors"
                  >
                    Siguiente →
                  </Link>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
