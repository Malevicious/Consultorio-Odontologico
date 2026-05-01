import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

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

    const existente = await prisma.tratamiento.findUnique({ where: { id: numId } });
    if (!existente) {
      return NextResponse.json({ error: "Tratamiento no encontrado" }, { status: 404 });
    }

    if (body.precio !== undefined) {
      const precioNum = parseFloat(body.precio);
      if (isNaN(precioNum) || precioNum < 0) {
        return NextResponse.json({ error: "Precio inválido" }, { status: 400 });
      }
    }

    const tratamiento = await prisma.tratamiento.update({
      where: { id: numId },
      data: {
        ...(body.nombre && { nombre: body.nombre }),
        ...(body.descripcion !== undefined && { descripcion: body.descripcion || null }),
        ...(body.precio !== undefined && { precio: parseFloat(body.precio) }),
        ...(body.duracionMin !== undefined && { duracionMin: body.duracionMin ? parseInt(body.duracionMin) : null }),
        ...(body.activo !== undefined && { activo: body.activo }),
      },
    });

    return NextResponse.json(tratamiento);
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
    // Soft delete
    await prisma.tratamiento.update({
      where: { id: numId },
      data: { activo: false },
    });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
