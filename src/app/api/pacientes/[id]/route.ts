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

    const paciente = await prisma.paciente.findUnique({
      where: { id: numId },
      include: {
        turnos: { orderBy: { fecha: "desc" }, take: 10 },
        historiaClinica: { orderBy: { fecha: "desc" }, take: 10 },
        presupuestos: { orderBy: { fecha: "desc" }, take: 10 },
        pagos: { orderBy: { fecha: "desc" }, take: 10 },
      },
    });

    if (!paciente) {
      return NextResponse.json({ error: "Paciente no encontrado" }, { status: 404 });
    }

    return NextResponse.json(paciente);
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
    const { nombre, apellido, dni, telefono, email, direccion, fechaNacimiento, obraSocial, nroAfiliado, notas } = body;

    if (!nombre || !apellido || !dni) {
      return NextResponse.json(
        { error: "Nombre, apellido y DNI son obligatorios" },
        { status: 400 }
      );
    }

    const existente = await prisma.paciente.findUnique({ where: { id: numId } });
    if (!existente) {
      return NextResponse.json({ error: "Paciente no encontrado" }, { status: 404 });
    }

    // Verificar que el DNI no esté en uso por otro paciente
    if (dni !== existente.dni) {
      const dniEnUso = await prisma.paciente.findUnique({ where: { dni } });
      if (dniEnUso) {
        return NextResponse.json({ error: "Ya existe otro paciente con ese DNI" }, { status: 409 });
      }
    }

    const paciente = await prisma.paciente.update({
      where: { id: numId },
      data: {
        nombre,
        apellido,
        dni,
        telefono: telefono || null,
        email: email || null,
        direccion: direccion || null,
        fechaNacimiento: fechaNacimiento ? new Date(fechaNacimiento) : null,
        obraSocial: obraSocial || null,
        nroAfiliado: nroAfiliado || null,
        notas: notas || null,
      },
    });

    return NextResponse.json(paciente);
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

    const existente = await prisma.paciente.findUnique({ where: { id: numId } });
    if (!existente) {
      return NextResponse.json({ error: "Paciente no encontrado" }, { status: 404 });
    }

    await prisma.paciente.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
