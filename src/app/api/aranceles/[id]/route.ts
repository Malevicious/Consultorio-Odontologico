import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CategoriaArancel } from "@/generated/prisma/enums";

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
    const { nombre, categoria, precio } = body;

    if (categoria && !Object.values(CategoriaArancel).includes(categoria)) {
      return NextResponse.json({ error: "Categoría inválida" }, { status: 400 });
    }

    const actual = await prisma.arancel.findUnique({ where: { id: numId } });
    if (!actual) {
      return NextResponse.json({ error: "No encontrado" }, { status: 404 });
    }

    const precioNuevo = precio !== undefined ? parseFloat(precio) : actual.precio;
    if (precio !== undefined && (isNaN(precioNuevo) || precioNuevo < 0)) {
      return NextResponse.json({ error: "Precio inválido" }, { status: 400 });
    }

    const arancel = await prisma.arancel.update({
      where: { id: numId },
      data: {
        ...(nombre !== undefined && { nombre }),
        ...(categoria !== undefined && { categoria: categoria as CategoriaArancel }),
        ...(precio !== undefined && { precio: precioNuevo }),
        ...(precio !== undefined &&
          precioNuevo !== actual.precio && {
            historial: {
              create: {
                precioAnterior: actual.precio,
                precioNuevo,
              },
            },
          }),
      },
    });

    return NextResponse.json(arancel);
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

    await prisma.arancel.update({
      where: { id: numId },
      data: { activo: false },
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
