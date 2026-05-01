import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

const ESTADOS_VALIDOS = ["PENDIENTE", "APROBADO", "EN_CURSO", "COMPLETADO", "CANCELADO"];

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const presupuestoId = parseInt(id);
    if (isNaN(presupuestoId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const body = await request.json();
    const { estado } = body;

    if (!estado || !ESTADOS_VALIDOS.includes(estado)) {
      return NextResponse.json({ error: "Estado inválido" }, { status: 400 });
    }

    const presupuesto = await prisma.presupuesto.update({
      where: { id: presupuestoId },
      data: { estado },
    });

    return NextResponse.json(presupuesto);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
