import { prisma } from "@/lib/prisma";
import Link from "next/link";
import { getProfesionalActivo } from "@/lib/profesional";
import IngresosChart from "@/components/IngresosChart";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const profesionalId = await getProfesionalActivo();
  const profFilter = profesionalId ? { profesionalId } : {};
  const pacProfFilter = profesionalId ? { paciente: { profesionalId } } : {};

  const now = new Date();
  const diaDelMes = now.getDate();
  const inicioHoy = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const finHoy = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  const inicioMesActual = new Date(now.getFullYear(), now.getMonth(), 1);
  const inicioMesPasado = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  // Compare same period: only up to the same day number in previous month
  const finComparativaMesPasado = new Date(now.getFullYear(), now.getMonth() - 1, diaDelMes, 23, 59, 59, 999);

  const hace90dias = new Date();
  hace90dias.setDate(hace90dias.getDate() - 90);

  // 6-month income breakdown
  const ingresosUltimosMeses = await Promise.all(
    Array.from({ length: 6 }, (_, i) => {
      const inicio = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const fin = new Date(now.getFullYear(), now.getMonth() - (4 - i), 0, 23, 59, 59, 999);
      const mes = inicio.toLocaleDateString("es-AR", { month: "short", year: "2-digit" });
      return prisma.pago
        .aggregate({
          _sum: { monto: true },
          where: { ...pacProfFilter, fecha: { gte: inicio, lte: fin } },
        })
        .then((r) => ({ mes, monto: r._sum.monto ?? 0 }));
    })
  );

  const results = await Promise.allSettled([
    prisma.paciente.count({ where: profFilter }),
    prisma.turno.count({
      where: { ...profFilter, fecha: { gte: inicioHoy, lte: finHoy } },
    }),
    prisma.turno.count({
      where: { ...profFilter, estado: "PENDIENTE" },
    }),
    prisma.pago.aggregate({
      _sum: { monto: true },
      where: { ...pacProfFilter, fecha: { gte: inicioHoy, lte: finHoy } },
    }),
    prisma.pago.aggregate({
      _sum: { monto: true },
      where: { ...pacProfFilter, fecha: { gte: inicioMesActual } },
    }),
    prisma.pago.aggregate({
      _sum: { monto: true },
      where: { ...pacProfFilter, fecha: { gte: inicioMesPasado, lte: finComparativaMesPasado } },
    }),
    prisma.turno.count({
      where: {
        ...profFilter,
        estado: { in: ["CANCELADO", "AUSENTE"] },
        fecha: { gte: inicioMesActual },
      },
    }),
    profesionalId
      ? prisma.paciente.count({
          where: {
            profesionalId,
            turnos: { none: { fecha: { gte: hace90dias } } },
          },
        })
      : Promise.resolve(0),
  ]);

  const getNum = (r: PromiseSettledResult<number>) =>
    r.status === "fulfilled" ? r.value : 0;
  const getAgg = (r: PromiseSettledResult<{ _sum: { monto: number | null } }>) =>
    r.status === "fulfilled" ? r.value : { _sum: { monto: null } };

  const totalPacientes = getNum(results[0] as PromiseSettledResult<number>);
  const turnosHoy = getNum(results[1] as PromiseSettledResult<number>);
  const turnosPendientes = getNum(results[2] as PromiseSettledResult<number>);
  const totalPagosHoy = getAgg(results[3] as PromiseSettledResult<{ _sum: { monto: number | null } }>);
  const ingresosMesActual = getAgg(results[4] as PromiseSettledResult<{ _sum: { monto: number | null } }>);
  const ingresosMesPasado = getAgg(results[5] as PromiseSettledResult<{ _sum: { monto: number | null } }>);
  const ausentismoMes = getNum(results[6] as PromiseSettledResult<number>);
  const pacientesSinTurnoReciente = getNum(results[7] as PromiseSettledResult<number>);

  const proximosTurnos = await prisma.turno.findMany({
    where: {
      ...profFilter,
      fecha: { gte: inicioHoy },
      estado: { in: ["PENDIENTE", "CONFIRMADO"] },
    },
    include: { paciente: true, profesional: true },
    orderBy: [{ fecha: "asc" }, { horaInicio: "asc" }],
    take: 5,
  });

  const mesActualMonto = ingresosMesActual._sum.monto ?? 0;
  const mesPasadoMonto = ingresosMesPasado._sum.monto ?? 0;
  const variacionMes =
    mesPasadoMonto > 0
      ? Math.round(((mesActualMonto - mesPasadoMonto) / mesPasadoMonto) * 100)
      : null;

  const cards = [
    {
      title: "Pacientes",
      value: totalPacientes,
      icon: "👤",
      href: "/pacientes",
      color: "bg-blue-500",
      subtitle: null,
    },
    {
      title: "Turnos Hoy",
      value: turnosHoy,
      icon: "📅",
      href: "/turnos",
      color: "bg-green-500",
      subtitle: `${turnosPendientes} pendientes`,
    },
    {
      title: "Ingresos Hoy",
      value: `$${(totalPagosHoy._sum.monto ?? 0).toLocaleString("es-AR")}`,
      icon: "💰",
      href: "/pagos",
      color: "bg-purple-500",
      subtitle: null,
    },
    {
      title: "Ingresos del Mes",
      value: `$${mesActualMonto.toLocaleString("es-AR")}`,
      icon: "📊",
      href: "/pagos",
      color: "bg-indigo-500",
      subtitle: variacionMes !== null
        ? `${variacionMes >= 0 ? "+" : ""}${variacionMes}% vs mes anterior`
        : null,
    },
  ];

  return (
    <div className="max-w-6xl mx-auto">
      <div className="mb-6 pt-12 md:pt-0">
        <h1 className="text-2xl font-bold text-foreground">Panel de Control</h1>
        <p className="text-muted mt-1">Resumen del consultorio</p>
      </div>

      {/* Cards de resumen */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {cards.map((card) => (
          <Link
            key={card.title}
            href={card.href}
            className="bg-card rounded-xl p-4 shadow-sm border border-border hover:shadow-md transition-shadow"
          >
            <div className="flex items-center gap-3 mb-2">
              <span className={`${card.color} text-white w-10 h-10 rounded-lg flex items-center justify-center text-lg`}>
                {card.icon}
              </span>
            </div>
            <p className="text-sm text-muted">{card.title}</p>
            <p className="text-2xl font-bold">{card.value}</p>
            {card.subtitle && (
              <p className={`text-xs mt-1 ${
                card.subtitle.startsWith("+") ? "text-green-600" :
                card.subtitle.startsWith("-") ? "text-red-600" : "text-muted"
              }`}>
                {card.subtitle}
              </p>
            )}
          </Link>
        ))}
      </div>

      {/* Indicadores secundarios */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-4 mb-8">
        <div className="bg-card rounded-xl p-4 shadow-sm border border-border">
          <p className="text-sm text-muted mb-1">Ausentismo del mes</p>
          <p className="text-xl font-bold text-red-600">{ausentismoMes}</p>
          <p className="text-xs text-muted">cancelados + ausentes</p>
        </div>
        <div className="bg-card rounded-xl p-4 shadow-sm border border-border">
          <p className="text-sm text-muted mb-1">Sin turno en 90 días</p>
          <p className="text-xl font-bold text-orange-500">{pacientesSinTurnoReciente}</p>
          <p className="text-xs text-muted">pacientes inactivos</p>
        </div>
        <div className="bg-card rounded-xl p-4 shadow-sm border border-border col-span-2 md:col-span-1">
          <p className="text-sm text-muted mb-1">Mes anterior (mismo período)</p>
          <p className="text-xl font-bold">${mesPasadoMonto.toLocaleString("es-AR")}</p>
          <p className="text-xs text-muted">primeros {new Date().getDate()} días</p>
        </div>
      </div>

      {/* Gráfico de ingresos */}
      <IngresosChart data={ingresosUltimosMeses} />

      {/* Acciones rápidas */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <Link href="/pacientes/nuevo" className="bg-card rounded-xl p-4 shadow-sm border border-border hover:bg-primary-light transition-colors text-center">
          <span className="text-2xl">➕</span>
          <p className="text-sm font-medium mt-2">Nuevo Paciente</p>
        </Link>
        <Link href="/turnos/nuevo" className="bg-card rounded-xl p-4 shadow-sm border border-border hover:bg-primary-light transition-colors text-center">
          <span className="text-2xl">📅</span>
          <p className="text-sm font-medium mt-2">Nuevo Turno</p>
        </Link>
        <Link href="/presupuestos/nuevo" className="bg-card rounded-xl p-4 shadow-sm border border-border hover:bg-primary-light transition-colors text-center">
          <span className="text-2xl">📝</span>
          <p className="text-sm font-medium mt-2">Nuevo Presupuesto</p>
        </Link>
        <Link href="/pagos/nuevo" className="bg-card rounded-xl p-4 shadow-sm border border-border hover:bg-primary-light transition-colors text-center">
          <span className="text-2xl">💳</span>
          <p className="text-sm font-medium mt-2">Registrar Pago</p>
        </Link>
      </div>

      {/* Próximos turnos */}
      <div className="bg-card rounded-xl shadow-sm border border-border">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h2 className="text-lg font-semibold">Próximos Turnos</h2>
          <Link href="/turnos" className="text-primary text-sm font-medium hover:underline">
            Ver agenda →
          </Link>
        </div>
        {proximosTurnos.length === 0 ? (
          <div className="p-8 text-center text-muted">
            No hay turnos próximos programados
          </div>
        ) : (
          <div className="divide-y divide-border">
            {proximosTurnos.map((turno) => (
              <Link
                key={turno.id}
                href={`/turnos/${turno.id}`}
                className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors block"
              >
                <div className="flex items-center gap-3">
                  <div className="bg-primary-light text-primary font-bold w-12 h-12 rounded-lg flex flex-col items-center justify-center text-xs">
                    <span>{new Date(turno.fecha).toLocaleDateString("es-AR", { day: "2-digit", timeZone: "UTC" })}</span>
                    <span>{new Date(turno.fecha).toLocaleDateString("es-AR", { month: "short", timeZone: "UTC" })}</span>
                  </div>
                  <div>
                    <p className="font-medium">{turno.paciente.apellido}, {turno.paciente.nombre}</p>
                    <p className="text-sm text-muted">{turno.horaInicio} - {turno.horaFin}{turno.motivo && ` · ${turno.motivo}`}</p>
                  </div>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                  turno.estado === "CONFIRMADO" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"
                }`}>
                  {turno.estado}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
