import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProfesionalIdFromCookies } from "@/lib/auth";
import { validatePatientOwnership } from "@/lib/validateAccess";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const pacienteId = searchParams.get("pacienteId");
    const profesionalId = await getProfesionalIdFromCookies();

    const where: Record<string, unknown> = {};
    if (pacienteId) {
      const pid = parseInt(pacienteId);
      if (!isNaN(pid)) where.pacienteId = pid;
    }
    if (profesionalId) {
      where.paciente = { profesionalId };
    }

    const registros = await prisma.historiaClinica.findMany({
      where,
      include: { paciente: true },
      orderBy: { fecha: "desc" },
    });

    return NextResponse.json(registros);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pacienteId, descripcion, diagnostico, tratamientoRealizado, observaciones } = body;
    const profesionalId = await getProfesionalIdFromCookies();

    if (!pacienteId || !descripcion) {
      return NextResponse.json(
        { error: "Paciente y descripción son obligatorios" },
        { status: 400 }
      );
    }

    const pid = parseInt(pacienteId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "pacienteId inválido" }, { status: 400 });
    }

    const paciente = await prisma.paciente.findUnique({ where: { id: pid } });
    if (!paciente) {
      return NextResponse.json({ error: "Paciente no encontrado" }, { status: 404 });
    }

    // Validar que el paciente pertenezca al profesional activo
    try {
      await validatePatientOwnership(pid, profesionalId);
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "Acceso denegado" },
        { status: 403 }
      );
    }

    const registro = await prisma.historiaClinica.create({
      data: {
        pacienteId: pid,
        descripcion,
        diagnostico: diagnostico || null,
        tratamientoRealizado: tratamientoRealizado || null,
        observaciones: observaciones || null,
      },
      include: { paciente: true },
    });

    return NextResponse.json(registro, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
