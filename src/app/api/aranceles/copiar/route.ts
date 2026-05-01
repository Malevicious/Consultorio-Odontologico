import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function POST(request: NextRequest) {
  try {
  const body = await request.json();
  const { origenId, destinoId } = body;

  if (!origenId || !destinoId) {
    return NextResponse.json(
      { error: "origenId y destinoId son requeridos" },
      { status: 400 }
    );
  }

  const origen = parseInt(origenId);
  const destino = parseInt(destinoId);

  if (isNaN(origen) || isNaN(destino)) {
    return NextResponse.json({ error: "IDs inválidos" }, { status: 400 });
  }

  if (origen === destino) {
    return NextResponse.json(
      { error: "El origen y destino no pueden ser el mismo profesional" },
      { status: 400 }
    );
  }

  const [profOrigen, profDestino] = await Promise.all([
    prisma.profesional.findUnique({ where: { id: origen } }),
    prisma.profesional.findUnique({ where: { id: destino } }),
  ]);

  if (!profOrigen || !profDestino) {
    return NextResponse.json({ error: "Profesional no encontrado" }, { status: 404 });
  }

  const arancelesOrigen = await prisma.arancel.findMany({
    where: { profesionalId: origen, activo: true },
  });

  // Borrar aranceles actuales del destino y copiar del origen
  const destinoAranceles = await prisma.arancel.findMany({
    where: { profesionalId: destino },
    select: { id: true },
  });
  const destinoIds = destinoAranceles.map((a) => a.id);
  if (destinoIds.length > 0) {
    await prisma.arancelHistorial.deleteMany({ where: { arancelId: { in: destinoIds } } });
    await prisma.presupuestoItem.updateMany({
      where: { arancelId: { in: destinoIds } },
      data: { arancelId: null },
    });
    await prisma.arancel.deleteMany({ where: { profesionalId: destino } });
  }

  await prisma.arancel.createMany({
    data: arancelesOrigen.map(({ nombre, categoria, precio }) => ({
      nombre,
      categoria,
      precio,
      profesionalId: destino,
    })),
  });

  return NextResponse.json({ ok: true, copiados: arancelesOrigen.length });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
