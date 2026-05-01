import { prisma } from "@/lib/prisma";
import Link from "next/link";
import DatePicker from "@/components/DatePicker";
import { getProfesionalActivo } from "@/lib/profesional";

export const dynamic = "force-dynamic";

export default async function TurnosPage({
  searchParams,
}: {
  searchParams: Promise<{ fecha?: string; pacienteId?: string }>;
}) {
  const { fecha, pacienteId } = await searchParams;
  const selectedDate = fecha || new Date().toISOString().split("T")[0];
  const profesionalId = await getProfesionalActivo();

  const start = new Date(selectedDate);
  start.setHours(0, 0, 0, 0);
  const end = new Date(selectedDate);
  end.setHours(23, 59, 59, 999);

  const where: Record<string, unknown> = {
    fecha: { gte: start, lt: end },
  };

  if (pacienteId) {
    where.pacienteId = parseInt(pacienteId);
  }
  if (profesionalId) {
    where.profesionalId = profesionalId;
  }

  const turnos = await prisma.turno.findMany({
    where,
    include: { paciente: true, profesional: true },
    orderBy: { horaInicio: "asc" },
  });

  // Generar franjas horarias de 08:00 a 20:00
  const horarios = [];
  for (let h = 8; h <= 20; h++) {
    horarios.push(`${h.toString().padStart(2, "0")}:00`);
    horarios.push(`${h.toString().padStart(2, "0")}:30`);
  }

  const estadoColor: Record<string, string> = {
    PENDIENTE: "bg-yellow-100 border-yellow-400 text-yellow-800",
    CONFIRMADO: "bg-blue-100 border-blue-400 text-blue-800",
    EN_CURSO: "bg-purple-100 border-purple-400 text-purple-800",
    COMPLETADO: "bg-green-100 border-green-400 text-green-800",
    CANCELADO: "bg-red-100 border-red-400 text-red-800",
    AUSENTE: "bg-gray-100 border-gray-400 text-gray-800",
  };

  // Navegación de días
  const prevDay = new Date(selectedDate);
  prevDay.setDate(prevDay.getDate() - 1);
  const nextDay = new Date(selectedDate);
  nextDay.setDate(nextDay.getDate() + 1);

  const dateStr = new Date(selectedDate).toLocaleDateString("es-AR", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <div className="max-w-4xl mx-auto pt-12 md:pt-0">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold">Agenda de Turnos</h1>
        <Link
          href="/turnos/nuevo"
          className="bg-primary text-white px-4 py-2 rounded-lg font-medium hover:bg-primary-dark transition-colors"
        >
          + Nuevo Turno
        </Link>
      </div>

      {/* Navegación de fecha */}
      <div className="bg-card rounded-xl shadow-sm border border-border p-4 mb-6 flex items-center justify-between">
        <Link
          href={`/turnos?fecha=${prevDay.toISOString().split("T")[0]}`}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-lg"
        >
          ◀
        </Link>
        <div className="text-center">
          <p className="font-semibold capitalize">{dateStr}</p>
          <p className="text-sm text-muted">{turnos.length} turno(s)</p>
        </div>
        <Link
          href={`/turnos?fecha=${nextDay.toISOString().split("T")[0]}`}
          className="p-2 rounded-lg hover:bg-gray-100 transition-colors text-lg"
        >
          ▶
        </Link>
      </div>

      {/* Selector de fecha */}
      <DatePicker defaultValue={selectedDate} />

      {/* Vista de agenda por horario */}
      <div className="bg-card rounded-xl shadow-sm border border-border overflow-hidden">
        {horarios.map((hora) => {
          const turnosEnHora = turnos.filter((t) => t.horaInicio === hora);

          return (
            <div
              key={hora}
              className="flex border-b border-border last:border-b-0 min-h-[56px]"
            >
              <div className="w-20 flex-shrink-0 p-3 text-sm text-muted font-mono bg-gray-50 flex items-center justify-center border-r border-border">
                {hora}
              </div>
              <div className="flex-1 p-2">
                {turnosEnHora.length > 0 ? (
                  turnosEnHora.map((turno) => (
                    <Link
                      key={turno.id}
                      href={`/turnos/${turno.id}`}
                      className={`block p-2 rounded-lg border-l-4 mb-1 last:mb-0 ${estadoColor[turno.estado]}`}
                      style={turno.profesional ? { borderLeftColor: turno.profesional.color } : {}}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium text-sm">
                            {turno.paciente.apellido}, {turno.paciente.nombre}
                          </p>
                          <p className="text-xs opacity-75">
                            {turno.horaInicio} - {turno.horaFin}
                            {turno.profesional && ` · Dr/a. ${turno.profesional.apellido}`}
                            {turno.motivo && ` · ${turno.motivo}`}
                          </p>
                        </div>
                        <span className="text-xs font-medium">{turno.estado}</span>
                      </div>
                    </Link>
                  ))
                ) : (
                  <Link
                    href={`/turnos/nuevo?fecha=${selectedDate}&hora=${hora}`}
                    className="w-full h-full flex items-center justify-center text-muted/30 hover:text-muted/60 hover:bg-gray-50 rounded transition-colors text-sm"
                  >
                    +
                  </Link>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
