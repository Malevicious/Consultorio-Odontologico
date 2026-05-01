import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { CategoriaArancel } from "@/generated/prisma/enums";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { profesionalId, porcentaje, categoria } = body;

    if (!profesionalId || porcentaje === undefined) {
      return NextResponse.json(
        { error: "profesionalId y porcentaje son requeridos" },
        { status: 400 }
      );
    }

    const pct = parseFloat(porcentaje);
    if (isNaN(pct)) {
      return NextResponse.json({ error: "Porcentaje inválido" }, { status: 400 });
    }

    // Validar rango de porcentaje
    if (pct < -100 || pct > 200) {
      return NextResponse.json(
        { error: "Porcentaje debe estar entre -100% y 200%" },
        { status: 400 }
      );
    }

    const pid = parseInt(profesionalId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "profesionalId inválido" }, { status: 400 });
    }

    // Validar que profesional existe
    const prof = await prisma.profesional.findUnique({ where: { id: pid } });
    if (!prof) {
      return NextResponse.json(
        { error: "Profesional no encontrado" },
        { status: 404 }
      );
    }

    const where: Record<string, unknown> = { profesionalId: pid, activo: true };
    if (categoria && Object.values(CategoriaArancel).includes(categoria)) {
      where.categoria = categoria as CategoriaArancel;
    }

    const aranceles = await prisma.arancel.findMany({ where });

    const updates = aranceles
      .map((a) => {
        const precioNuevo = Math.round(a.precio * (1 + pct / 100) * 100) / 100;
        if (precioNuevo === a.precio) return null;
        return prisma.arancel.update({
          where: { id: a.id },
          data: {
            precio: precioNuevo,
            historial: { create: { precioAnterior: a.precio, precioNuevo } },
          },
        });
      })
      .filter((u): u is NonNullable<typeof u> => u !== null);

    if (updates.length > 0) await prisma.$transaction(updates);

    return NextResponse.json({ ok: true, actualizados: aranceles.length });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
