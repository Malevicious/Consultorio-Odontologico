import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProfesionalIdFromCookies } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const fecha = searchParams.get("fecha");
    const pacienteId = searchParams.get("pacienteId");
    const profesionalId = await getProfesionalIdFromCookies();

    const where: Record<string, unknown> = {};

    if (fecha) {
      const start = new Date(fecha);
      if (isNaN(start.getTime())) {
        return NextResponse.json({ error: "Fecha inválida" }, { status: 400 });
      }
      start.setHours(0, 0, 0, 0);
      const end = new Date(fecha);
      end.setHours(23, 59, 59, 999);
      where.fecha = { gte: start, lt: end };
    }

    if (pacienteId) {
      const pid = parseInt(pacienteId);
      if (!isNaN(pid)) where.pacienteId = pid;
    }

    if (profesionalId) {
      where.profesionalId = profesionalId;
    }

    const turnos = await prisma.turno.findMany({
      where,
      include: { paciente: true, profesional: true },
      orderBy: [{ fecha: "asc" }, { horaInicio: "asc" }],
    });

    return NextResponse.json(turnos);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pacienteId, fecha, horaInicio, horaFin, motivo, notas, profesionalId } = body;

    if (!pacienteId || !fecha || !horaInicio || !horaFin) {
      return NextResponse.json(
        { error: "Paciente, fecha, hora inicio y hora fin son obligatorios" },
        { status: 400 }
      );
    }

    const fechaObj = new Date(fecha);
    if (isNaN(fechaObj.getTime())) {
      return NextResponse.json({ error: "Fecha inválida" }, { status: 400 });
    }

    const pid = parseInt(pacienteId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "pacienteId inválido" }, { status: 400 });
    }

    const paciente = await prisma.paciente.findUnique({ where: { id: pid } });
    if (!paciente) {
      return NextResponse.json({ error: "Paciente no encontrado" }, { status: 404 });
    }

    const profId = profesionalId ? parseInt(profesionalId) : await getProfesionalIdFromCookies();

    // Validar solapamiento de turnos para el mismo profesional
    if (profId) {
      const solapado = await prisma.turno.findFirst({
        where: {
          profesionalId: profId,
          fecha: fechaObj,
          estado: { not: "CANCELADO" },
          horaInicio: { lt: horaFin },
          horaFin: { gt: horaInicio },
        },
        select: { horaInicio: true, horaFin: true },
      });
      if (solapado) {
        return NextResponse.json(
          { error: `Conflicto de horario: ya existe un turno de ${solapado.horaInicio} a ${solapado.horaFin}` },
          { status: 409 }
        );
      }
    }

    const turno = await prisma.turno.create({
      data: {
        pacienteId: pid,
        fecha: fechaObj,
        horaInicio,
        horaFin,
        motivo: motivo || null,
        notas: notas || null,
        ...(profId && { profesionalId: profId }),
      },
      include: { paciente: true, profesional: true },
    });

    return NextResponse.json(turno, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
