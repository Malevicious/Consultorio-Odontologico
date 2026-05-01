import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { notFound } from "next/navigation";
import EliminarPacienteBtn from "@/components/EliminarPacienteBtn";
import OdontogramaSection from "@/components/OdontogramaSection";
import PresupuestoEstadoSelect from "@/components/PresupuestoEstadoSelect";

export const dynamic = "force-dynamic";

export default async function PacienteDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const pacienteId = parseInt(id);
  if (isNaN(pacienteId)) notFound();

  const [paciente, presupuestos, totalPagadoAgg, totalPresupuestadoAgg] = await Promise.all([
    prisma.paciente.findUnique({
      where: { id: pacienteId },
      include: {
        turnos: { orderBy: { fecha: "desc" }, take: 5 },
        historiaClinica: { orderBy: { fecha: "desc" }, take: 5 },
        pagos: { orderBy: { fecha: "desc" }, take: 5 },
      },
    }),
    prisma.presupuesto.findMany({
      where: { pacienteId },
      include: { items: { include: { tratamiento: true, arancel: true } } },
      orderBy: { fecha: "desc" },
      take: 5,
    }),
    prisma.pago.aggregate({ _sum: { monto: true }, where: { pacienteId } }),
    prisma.presupuesto.aggregate({
      _sum: { total: true },
      where: { pacienteId, estado: { in: ["APROBADO", "EN_CURSO", "COMPLETADO"] } },
    }),
  ]);

  if (!paciente) notFound();

  const totalPresupuestado = totalPresupuestadoAgg._sum.total ?? 0;
  const totalPagado = totalPagadoAgg._sum.monto ?? 0;
  const saldo = totalPresupuestado - totalPagado;

  const estadoColor: Record<string, string> = {
    PENDIENTE: "bg-yellow-100 text-yellow-800",
    APROBADO: "bg-blue-100 text-blue-800",
    EN_CURSO: "bg-purple-100 text-purple-800",
    COMPLETADO: "bg-green-100 text-green-800",
    CANCELADO: "bg-red-100 text-red-800",
  };

  return (
    <div className="max-w-4xl mx-auto pt-12 md:pt-0">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <div className="bg-primary-light text-primary font-bold w-14 h-14 rounded-full flex items-center justify-center text-xl">
            {paciente.apellido[0]}{paciente.nombre[0]}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{paciente.apellido}, {paciente.nombre}</h1>
            <p className="text-muted text-sm">DNI: {paciente.dni}{paciente.obraSocial && ` · ${paciente.obraSocial}`}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/pacientes/${paciente.id}/editar`}
            className="bg-primary text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors"
          >
            Editar
          </Link>
          <EliminarPacienteBtn id={paciente.id} />
        </div>
      </div>

      {/* Datos personales */}
      <div className="bg-card rounded-xl shadow-sm border border-border p-5 mb-6">
        <h2 className="font-semibold mb-3">Datos Personales</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
          <div>
            <p className="text-muted">Teléfono</p>
            <p className="font-medium">{paciente.telefono || "-"}</p>
          </div>
          <div>
            <p className="text-muted">Email</p>
            <p className="font-medium">{paciente.email || "-"}</p>
          </div>
          <div>
            <p className="text-muted">Dirección</p>
            <p className="font-medium">{paciente.direccion || "-"}</p>
          </div>
          <div>
            <p className="text-muted">Fecha Nac.</p>
            <p className="font-medium">
              {paciente.fechaNacimiento
                ? new Date(paciente.fechaNacimiento).toLocaleDateString("es-AR", { timeZone: "UTC" })
                : "-"}
            </p>
          </div>
          <div>
            <p className="text-muted">Obra Social</p>
            <p className="font-medium">{paciente.obraSocial || "-"}</p>
          </div>
          <div>
            <p className="text-muted">Nro. Afiliado</p>
            <p className="font-medium">{paciente.nroAfiliado || "-"}</p>
          </div>
        </div>
        {paciente.notas && (
          <div className="mt-4 pt-4 border-t border-border">
            <p className="text-muted text-sm">Notas</p>
            <p className="text-sm mt-1">{paciente.notas}</p>
          </div>
        )}
      </div>

      {/* Estado de Cuenta */}
      <div className="bg-card rounded-xl shadow-sm border border-border p-5 mb-6">
        <h2 className="font-semibold mb-4">💰 Estado de Cuenta</h2>
        <div className="grid grid-cols-3 gap-4 text-center">
          <div className="bg-gray-50 rounded-lg p-3">
            <p className="text-xs text-muted mb-1">Presupuestado</p>
            <p className="text-lg font-bold">${totalPresupuestado.toLocaleString("es-AR")}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-3">
            <p className="text-xs text-muted mb-1">Pagado</p>
            <p className="text-lg font-bold text-green-700">${totalPagado.toLocaleString("es-AR")}</p>
          </div>
          <div className={`rounded-lg p-3 ${saldo > 0 ? "bg-red-50" : "bg-green-50"}`}>
            <p className="text-xs text-muted mb-1">Saldo</p>
            <p className={`text-lg font-bold ${saldo > 0 ? "text-red-600" : "text-green-700"}`}>
              ${saldo.toLocaleString("es-AR")}
            </p>
          </div>
        </div>
      </div>

      {/* Acciones rápidas */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <Link
          href={`/turnos/nuevo?pacienteId=${paciente.id}`}
          className="bg-card rounded-xl p-4 shadow-sm border border-border hover:bg-primary-light transition-colors text-center"
        >
          <span className="text-xl">📅</span>
          <p className="text-xs font-medium mt-1">Nuevo Turno</p>
        </Link>
        <Link
          href={`/historia-clinica/nueva?pacienteId=${paciente.id}`}
          className="bg-card rounded-xl p-4 shadow-sm border border-border hover:bg-primary-light transition-colors text-center"
        >
          <span className="text-xl">📋</span>
          <p className="text-xs font-medium mt-1">Nueva Consulta</p>
        </Link>
        <Link
          href={`/presupuestos/nuevo?pacienteId=${paciente.id}`}
          className="bg-card rounded-xl p-4 shadow-sm border border-border hover:bg-primary-light transition-colors text-center"
        >
          <span className="text-xl">📝</span>
          <p className="text-xs font-medium mt-1">Presupuesto</p>
        </Link>
        <Link
          href={`/pagos/nuevo?pacienteId=${paciente.id}`}
          className="bg-card rounded-xl p-4 shadow-sm border border-border hover:bg-primary-light transition-colors text-center"
        >
          <span className="text-xl">💳</span>
          <p className="text-xs font-medium mt-1">Registrar Pago</p>
        </Link>
      </div>

      {/* Odontograma */}
      <div className="bg-card rounded-xl shadow-sm border border-border p-5 mb-6">
        <h2 className="font-semibold mb-4">🦷 Odontograma</h2>
        <OdontogramaSection pacienteId={paciente.id} />
      </div>

      {/* Presupuestos */}
      <div className="bg-card rounded-xl shadow-sm border border-border mb-6">
        <div className="p-4 border-b border-border flex justify-between items-center">
          <h2 className="font-semibold">Presupuestos</h2>
          <div className="flex items-center gap-3">
            <Link href={`/presupuestos?pacienteId=${paciente.id}`} className="text-primary text-sm">Ver todos</Link>
            <Link href={`/presupuestos/nuevo?pacienteId=${paciente.id}`} className="text-primary text-sm font-medium">
              + Nuevo
            </Link>
          </div>
        </div>
        {presupuestos.length === 0 ? (
          <p className="p-4 text-muted text-sm">Sin presupuestos</p>
        ) : (
          <div className="divide-y divide-border">
            {presupuestos.map((p) => (
              <div key={p.id} className="p-4 flex items-center justify-between">
                <div>
                  <p className="font-medium text-sm">
                    Presupuesto #{p.id} — {new Date(p.fecha).toLocaleDateString("es-AR", { timeZone: "UTC" })}
                  </p>
                  <p className="text-xs text-muted">
                    {p.items.length} ítem(s) ·{" "}
                    {p.items.map((i) => i.tratamiento?.nombre ?? i.arancel?.nombre ?? "?").join(", ")}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right">
                    <PresupuestoEstadoSelect presupuestoId={p.id} estadoActual={p.estado} />
                    <p className="font-bold text-sm mt-1">${p.total.toLocaleString("es-AR")}</p>
                  </div>
                  <Link
                    href={`/pagos/nuevo?pacienteId=${paciente.id}&monto=${p.total}&presupuestoId=${p.id}`}
                    className="bg-accent text-white px-3 py-1.5 rounded-lg text-xs font-medium hover:bg-green-700 transition-colors whitespace-nowrap"
                  >
                    Registrar pago
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Últimos turnos */}
      <div className="bg-card rounded-xl shadow-sm border border-border mb-6">
        <div className="p-4 border-b border-border flex justify-between items-center">
          <h2 className="font-semibold">Últimos Turnos</h2>
          <Link href={`/turnos?pacienteId=${paciente.id}`} className="text-primary text-sm">Ver todos</Link>
        </div>
        {paciente.turnos.length === 0 ? (
          <p className="p-4 text-muted text-sm">Sin turnos registrados</p>
        ) : (
          <div className="divide-y divide-border">
            {paciente.turnos.map((turno) => (
              <div key={turno.id} className="p-4 flex justify-between items-center">
                <div>
                  <p className="font-medium text-sm">
                    {new Date(turno.fecha).toLocaleDateString("es-AR", { timeZone: "UTC" })} · {turno.horaInicio} - {turno.horaFin}
                  </p>
                  <p className="text-xs text-muted">{turno.motivo || "Sin motivo"}</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  turno.estado === "COMPLETADO" ? "bg-green-100 text-green-700" :
                  turno.estado === "CANCELADO" ? "bg-red-100 text-red-700" :
                  "bg-yellow-100 text-yellow-700"
                }`}>
                  {turno.estado}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Última historia clínica */}
      <div className="bg-card rounded-xl shadow-sm border border-border mb-6">
        <div className="p-4 border-b border-border flex justify-between items-center">
          <h2 className="font-semibold">Historia Clínica</h2>
          <Link href={`/historia-clinica?pacienteId=${paciente.id}`} className="text-primary text-sm">Ver todo</Link>
        </div>
        {paciente.historiaClinica.length === 0 ? (
          <p className="p-4 text-muted text-sm">Sin registros clínicos</p>
        ) : (
          <div className="divide-y divide-border">
            {paciente.historiaClinica.map((hc) => (
              <div key={hc.id} className="p-4">
                <p className="text-sm text-muted">{new Date(hc.fecha).toLocaleDateString("es-AR", { timeZone: "UTC" })}</p>
                <p className="font-medium text-sm mt-1">{hc.descripcion}</p>
                {hc.diagnostico && <p className="text-xs text-muted mt-1">Dx: {hc.diagnostico}</p>}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Últimos pagos */}
      <div className="bg-card rounded-xl shadow-sm border border-border">
        <div className="p-4 border-b border-border flex justify-between items-center">
          <h2 className="font-semibold">Últimos Pagos</h2>
          <Link href={`/pagos?pacienteId=${paciente.id}`} className="text-primary text-sm">Ver todos</Link>
        </div>
        {paciente.pagos.length === 0 ? (
          <p className="p-4 text-muted text-sm">Sin pagos registrados</p>
        ) : (
          <div className="divide-y divide-border">
            {paciente.pagos.map((pago) => (
              <div key={pago.id} className="p-4 flex justify-between items-center">
                <div>
                  <p className="text-sm">{new Date(pago.fecha).toLocaleDateString("es-AR", { timeZone: "UTC" })}</p>
                  <p className="text-xs text-muted">{pago.metodoPago}{pago.descripcion && ` · ${pago.descripcion}`}</p>
                </div>
                <p className="font-bold text-accent">${pago.monto.toLocaleString("es-AR")}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
