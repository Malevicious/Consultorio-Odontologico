import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getProfesionalActivo } from "@/lib/profesional";
import PresupuestoEstadoSelect from "@/components/PresupuestoEstadoSelect";

export const dynamic = "force-dynamic";

const PAGE_SIZE = 10;

export default async function PresupuestosPage({
  searchParams,
}: {
  searchParams: Promise<{ estado?: string; desde?: string; hasta?: string; page?: string }>;
}) {
  const { estado, desde, hasta, page } = await searchParams;
  const profesionalId = await getProfesionalActivo();
  const currentPage = Math.max(1, parseInt(page || "1") || 1);

  const where: Record<string, unknown> = {};
  if (profesionalId) where.paciente = { profesionalId };
  if (estado) where.estado = estado;
  if (desde || hasta) {
    where.fecha = {};
    if (desde) (where.fecha as Record<string, Date>).gte = new Date(desde);
    if (hasta) {
      const hastaDate = new Date(hasta);
      hastaDate.setHours(23, 59, 59, 999);
      (where.fecha as Record<string, Date>).lte = hastaDate;
    }
  }

  const [presupuestos, total] = await Promise.all([
    prisma.presupuesto.findMany({
      where,
      include: {
        paciente: true,
        items: { include: { tratamiento: true, arancel: true } },
      },
      orderBy: { fecha: "desc" },
      skip: (currentPage - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.presupuesto.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const buildUrl = (p: number) => {
    const params = new URLSearchParams();
    if (estado) params.set("estado", estado);
    if (desde) params.set("desde", desde);
    if (hasta) params.set("hasta", hasta);
    params.set("page", String(p));
    return `/presupuestos?${params.toString()}`;
  };

  const estadoColor: Record<string, string> = {
    PENDIENTE: "bg-yellow-100 text-yellow-800",
    APROBADO: "bg-blue-100 text-blue-800",
    EN_CURSO: "bg-purple-100 text-purple-800",
    COMPLETADO: "bg-green-100 text-green-800",
    CANCELADO: "bg-red-100 text-red-800",
  };

  const ESTADOS = ["PENDIENTE", "APROBADO", "EN_CURSO", "COMPLETADO", "CANCELADO"];

  return (
    <div className="max-w-4xl mx-auto pt-12 md:pt-0">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold">Presupuestos</h1>
          <p className="text-muted text-sm">{total} presupuesto(s)</p>
        </div>
        <Link
          href="/presupuestos/nuevo"
          className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          + Nuevo Presupuesto
        </Link>
      </div>

      {/* Filtros */}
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
        <div className="flex-1 min-w-[160px]">
          <label className="block text-xs text-muted mb-1">Estado</label>
          <select
            name="estado"
            defaultValue={estado || ""}
            className="w-full px-3 py-2 rounded-lg border border-border text-sm focus:outline-none focus:ring-2 focus:ring-primary/50"
          >
            <option value="">Todos</option>
            {ESTADOS.map((e) => (
              <option key={e} value={e}>{e}</option>
            ))}
          </select>
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            Filtrar
          </button>
          <Link
            href="/presupuestos"
            className="px-4 py-2 rounded-lg border border-border text-sm hover:bg-gray-50 transition-colors"
          >
            Limpiar
          </Link>
        </div>
      </form>

      {presupuestos.length === 0 ? (
        <div className="bg-card rounded-xl p-8 text-center border border-border">
          <p className="text-muted text-lg">No hay presupuestos registrados</p>
        </div>
      ) : (
        <div className="space-y-4">
          {presupuestos.map((p) => (
            <div key={p.id} className="bg-card rounded-xl shadow-sm border border-border p-5">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <p className="font-medium">
                    <Link href={`/pacientes/${p.paciente.id}`} className="hover:text-primary transition-colors">
                      {p.paciente.apellido}, {p.paciente.nombre}
                    </Link>
                  </p>
                  <p className="text-sm text-muted">
                    {new Date(p.fecha).toLocaleDateString("es-AR", { timeZone: "UTC" })} · Presupuesto #{p.id}
                  </p>
                </div>
                <div className="text-right flex flex-col items-end gap-2">
                  <PresupuestoEstadoSelect presupuestoId={p.id} estadoActual={p.estado} />
                  <p className="font-bold text-lg">${p.total.toLocaleString("es-AR")}</p>
                  <Link
                    href={`/pagos/nuevo?pacienteId=${p.paciente.id}&monto=${p.total}&presupuestoId=${p.id}`}
                    className="bg-accent text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-green-700 transition-colors"
                  >
                    💳 Registrar pago
                  </Link>
                </div>
              </div>

              <div className="border-t border-border pt-3">
                {p.items.map((item) => (
                  <div key={item.id} className="flex justify-between text-sm py-1">
                    <span>
                      {item.tratamiento?.nombre ?? item.arancel?.nombre ?? "—"}
                      {item.pieza && ` (pieza ${item.pieza})`}
                      {item.cantidad > 1 && ` x${item.cantidad}`}
                    </span>
                    <span className="font-medium">
                      ${(item.precioUnitario * item.cantidad).toLocaleString("es-AR")}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Paginación */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm mt-4">
          <p className="text-muted">
            Página {currentPage} de {totalPages} · {total} presupuestos
          </p>
          <div className="flex gap-2">
            {currentPage > 1 && (
              <Link
                href={buildUrl(currentPage - 1)}
                className="px-3 py-1.5 rounded-lg border border-border hover:bg-gray-50 transition-colors"
              >
                ← Anterior
              </Link>
            )}
            {currentPage < totalPages && (
              <Link
                href={buildUrl(currentPage + 1)}
                className="px-3 py-1.5 rounded-lg border border-border hover:bg-gray-50 transition-colors"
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
