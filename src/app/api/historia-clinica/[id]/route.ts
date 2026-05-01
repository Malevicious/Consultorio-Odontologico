import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const hcId = parseInt(id);
    if (isNaN(hcId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    const body = await request.json();
    const { descripcion, diagnostico, tratamientoRealizado, observaciones } = body;

    if (!descripcion) {
      return NextResponse.json({ error: "La descripción es obligatoria" }, { status: 400 });
    }

    const registro = await prisma.historiaClinica.update({
      where: { id: hcId },
      data: {
        descripcion,
        diagnostico: diagnostico || null,
        tratamientoRealizado: tratamientoRealizado || null,
        observaciones: observaciones || null,
      },
    });

    return NextResponse.json(registro);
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
    const hcId = parseInt(id);
    if (isNaN(hcId)) {
      return NextResponse.json({ error: "ID inválido" }, { status: 400 });
    }

    await prisma.historiaClinica.delete({ where: { id: hcId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
