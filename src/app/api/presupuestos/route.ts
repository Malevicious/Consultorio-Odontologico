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
    if (profesionalId) where.paciente = { profesionalId };

    const presupuestos = await prisma.presupuesto.findMany({
      where,
      include: {
        paciente: true,
        items: { include: { tratamiento: true, arancel: true } },
      },
      orderBy: { fecha: "desc" },
    });

    return NextResponse.json(presupuestos);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pacienteId, observaciones, items } = body;
    const profesionalId = await getProfesionalIdFromCookies();

    if (!pacienteId || !items || items.length === 0) {
      return NextResponse.json(
        { error: "Paciente y al menos un item son obligatorios" },
        { status: 400 }
      );
    }

    const pid = parseInt(pacienteId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "pacienteId inválido" }, { status: 400 });
    }

    // Validar cantidades y precios
    for (const item of items) {
      if (!item.cantidad || item.cantidad <= 0) {
        return NextResponse.json(
          { error: "Cantidad debe ser mayor a 0" },
          { status: 400 }
        );
      }
      if (!item.precioUnitario || item.precioUnitario <= 0) {
        return NextResponse.json(
          { error: "Precio unitario debe ser mayor a 0" },
          { status: 400 }
        );
      }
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

    const total = items.reduce(
      (sum: number, item: { precioUnitario: number; cantidad: number }) =>
        sum + item.precioUnitario * item.cantidad,
      0
    );

    const presupuesto = await prisma.presupuesto.create({
      data: {
        pacienteId: pid,
        observaciones: observaciones || null,
        total,
        items: {
          create: items.map(
            (item: {
              tratamientoId?: number;
              arancelId?: number;
              cantidad: number;
              precioUnitario: number;
              pieza: string | null;
            }) => ({
              tratamientoId: item.tratamientoId ?? null,
              arancelId: item.arancelId ?? null,
              cantidad: item.cantidad || 1,
              precioUnitario: item.precioUnitario,
              pieza: item.pieza || null,
            })
          ),
        },
      },
      include: {
        paciente: true,
        items: { include: { tratamiento: true, arancel: true } },
      },
    });

    return NextResponse.json(presupuesto, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
