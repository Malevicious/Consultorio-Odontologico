import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CategoriaArancel } from "@/generated/prisma/enums";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const profesionalId = searchParams.get("profesionalId");

    if (!profesionalId) {
      return NextResponse.json({ error: "profesionalId es requerido" }, { status: 400 });
    }

    const pid = parseInt(profesionalId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "profesionalId inválido" }, { status: 400 });
    }

    const aranceles = await prisma.arancel.findMany({
      where: { profesionalId: pid, activo: true },
      orderBy: [{ categoria: "asc" }, { nombre: "asc" }],
    });

    return NextResponse.json(aranceles);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nombre, categoria, precio, profesionalId } = body;

    if (!nombre || !categoria || !profesionalId) {
      return NextResponse.json(
        { error: "Nombre, categoría y profesionalId son obligatorios" },
        { status: 400 }
      );
    }

    if (!Object.values(CategoriaArancel).includes(categoria)) {
      return NextResponse.json({ error: "Categoría inválida" }, { status: 400 });
    }

    const pid = parseInt(profesionalId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "profesionalId inválido" }, { status: 400 });
    }

    const precioNum = precio !== undefined ? parseFloat(precio) : 0;
    if (isNaN(precioNum) || precioNum < 0) {
      return NextResponse.json({ error: "Precio inválido" }, { status: 400 });
    }

    const arancel = await prisma.arancel.create({
      data: {
        nombre,
        categoria: categoria as CategoriaArancel,
        precio: precioNum,
        profesionalId: pid,
      },
    });

    return NextResponse.json(arancel, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
