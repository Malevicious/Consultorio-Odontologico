import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getProfesionalActivo } from "@/lib/profesional";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 20;

export default async function PagosPage({
  searchParams,
}: {
  searchParams: Promise<{ desde?: string; hasta?: string; page?: string; pacienteId?: string }>;
}) {
  const { desde, hasta, page, pacienteId } = await searchParams;
  const profesionalId = await getProfesionalActivo();
  const pacProfFilter = profesionalId ? { paciente: { profesionalId } } : {};
  const currentPage = Math.max(1, parseInt(page || "1") || 1);

  const now = new Date();
  const inicioMes = new Date(now.getFullYear(), now.getMonth(), 1);
  const inicioHoy = new Date(now.setHours(0, 0, 0, 0));
  const finHoy = new Date(new Date().setHours(23, 59, 59, 999));

  const dateFilter: Record<string, Date> = {};
  if (desde) dateFilter.gte = new Date(desde);
  if (hasta) {
    const h = new Date(hasta);
    h.setHours(23, 59, 59, 999);
    dateFilter.lte = h;
  }

  const where: Record<string, unknown> = { ...pacProfFilter };
  if (pacienteId) {
    const pid = parseInt(pacienteId);
    if (!isNaN(pid)) where.pacienteId = pid;
  }
  if (desde || hasta) where.fecha = dateFilter;

  const [pagos, total, totalHoy, totalMes] = await Promise.all([
    prisma.pago.findMany({
      where,
      include: { paciente: true },
      orderBy: { fecha: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.pago.count({ where }),
    prisma.pago.aggregate({
      _sum: { monto: true },
      where: { ...pacProfFilter, fecha: { gte: inicioHoy, lt: finHoy } },
    }),
    prisma.pago.aggregate({
      _sum: { monto: true },
      where: { ...pacProfFilter, fecha: { gte: inicioMes } },
    }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const metodoLabel: Record<string, string> = {
    EFECTIVO: "💵 Efectivo",
    TARJETA_DEBITO: "💳 Débito",
    TARJETA_CREDITO: "💳 Crédito",
    TRANSFERENCIA: "🏦 Transferencia",
    MERCADOPAGO: "📱 MercadoPago",
  };

  const buildUrl = (p: number) => {
    const params = new URLSearchParams();
    if (desde) params.set("desde", desde);
    if (hasta) params.set("hasta", hasta);
    if (pacienteId) params.set("pacienteId", pacienteId);
    params.set("page", String(p));
    return `/pagos?${params.toString()}`;
  };

  return (
    <div className="max-w-4xl mx-auto pt-12 md:pt-0">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Pagos</h1>
          <p className="text-muted text-sm">
            Hoy: <span className="font-bold text-accent">${(totalHoy._sum.monto ?? 0).toLocaleString("es-AR")}</span>
            {" · "}
            Este mes: <span className="font-bold text-accent">${(totalMes._sum.monto ?? 0).toLocaleString("es-AR")}</span>
          </p>
        </div>
        <Link
          href="/pagos/nuevo"
          className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          + Registrar Pago
        </Link>
      </div>

      {/* Filtros de fecha */}
      <form className="bg-card rounded-xl border border-border p-4 mb-6 flex flex-wrap gap-3 items-end">
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs text-muted mb-1">Desde</label>
          <input
            type="date"
            name="desde"
            defaultValue={desde || ""}
            className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        <div className="flex-1 min-w-[140px]">
          <label className="block text-xs text-muted mb-1">Hasta</label>
          <input
            type="date"
            name="hasta"
            defaultValue={hasta || ""}
            className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            Filtrar
          </button>
          <Link
            href="/pagos"
            className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-gray-50 transition-colors"
          >
            Limpiar
          </Link>
        </div>
      </form>

      {pagos.length === 0 ? (
        <div className="bg-card rounded-xl p-8 text-center border border-border">
          <p className="text-muted text-lg">No hay pagos registrados</p>
        </div>
      ) : (
        <>
          <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden mb-4">
            <div className="divide-y divide-border">
              {pagos.map((pago) => (
                <div key={pago.id} className="p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="bg-green-50 text-green-600 font-bold w-11 h-11 rounded-full flex items-center justify-center text-lg">
                      $
                    </div>
                    <div>
                      <p className="font-medium">
                        {pago.paciente.apellido}, {pago.paciente.nombre}
                      </p>
                      <p className="text-sm text-muted">
                        {new Date(pago.fecha).toLocaleDateString("es-AR", { timeZone: "UTC" })} · {metodoLabel[pago.metodoPago] || pago.metodoPago}
                        {pago.descripcion && ` · ${pago.descripcion}`}
                      </p>
                    </div>
                  </div>
                  <p className="font-bold text-lg text-accent">
                    ${pago.monto.toLocaleString("es-AR")}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Paginación */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between text-sm">
              <p className="text-muted">
                Página {currentPage} de {totalPages} · {total} registros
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
