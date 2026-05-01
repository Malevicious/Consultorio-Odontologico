import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numId = parseInt(id);
    if (isNaN(numId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const turno = await prisma.turno.findUnique({
      where: { id: numId },
      include: { paciente: true, profesional: true },
    });

    if (!turno) {
      return NextResponse.json({ error: "Turno no encontrado" }, { status: 404 });
    }

    return NextResponse.json(turno);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numId = parseInt(id);
    if (isNaN(numId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const body = await request.json();
    const { pacienteId, fecha, horaInicio, horaFin, motivo, estado, notas, profesionalId } = body;

    const existente = await prisma.turno.findUnique({ where: { id: numId } });
    if (!existente) {
      return NextResponse.json({ error: "Turno no encontrado" }, { status: 404 });
    }

    const turno = await prisma.turno.update({
      where: { id: numId },
      data: {
        ...(pacienteId && { pacienteId: parseInt(pacienteId) }),
        ...(fecha && { fecha: new Date(fecha) }),
        ...(horaInicio && { horaInicio }),
        ...(horaFin && { horaFin }),
        ...(motivo !== undefined && { motivo: motivo || null }),
        ...(estado && { estado }),
        ...(notas !== undefined && { notas: notas || null }),
        ...(profesionalId !== undefined && { profesionalId: profesionalId ? parseInt(profesionalId) : null }),
      },
      include: { paciente: true, profesional: true },
    });

    return NextResponse.json(turno);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numId = parseInt(id);
    if (isNaN(numId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const existente = await prisma.turno.findUnique({ where: { id: numId } });
    if (!existente) {
      return NextResponse.json({ error: "Turno no encontrado" }, { status: 404 });
    }

    await prisma.turno.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
