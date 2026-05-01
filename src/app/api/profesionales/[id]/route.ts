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

    const profesional = await prisma.profesional.findUnique({
      where: { id: numId },
      include: {
        turnos: {
          include: { paciente: true },
          orderBy: [{ fecha: "desc" }, { horaInicio: "asc" }],
          take: 20,
        },
      },
    });

    if (!profesional) {
      return NextResponse.json({ error: "Profesional no encontrado" }, { status: 404 });
    }

    return NextResponse.json(profesional);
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
    const { nombre, apellido, matricula, especialidad, telefono, email, color, activo } = body;

    if (!nombre || !apellido || !matricula) {
      return NextResponse.json(
        { error: "Nombre, apellido y matrícula son obligatorios" },
        { status: 400 }
      );
    }

    const profesional = await prisma.profesional.update({
      where: { id: numId },
      data: {
        nombre,
        apellido,
        matricula,
        especialidad: especialidad || null,
        telefono: telefono || null,
        email: email || null,
        ...(color && { color }),
        ...(activo !== undefined && { activo }),
      },
    });

    return NextResponse.json(profesional);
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

    await prisma.profesional.update({
      where: { id: numId },
      data: { activo: false },
    });

    return NextResponse.json({ message: "Profesional desactivado" });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
