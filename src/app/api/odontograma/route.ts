import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  try {
    const pacienteId = request.nextUrl.searchParams.get("pacienteId");

    if (!pacienteId) {
      return NextResponse.json({ error: "pacienteId requerido" }, { status: 400 });
    }

    const pid = parseInt(pacienteId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "pacienteId inválido" }, { status: 400 });
    }

    const odontograma = await prisma.odontograma.findUnique({
      where: { pacienteId: pid },
    });

    return NextResponse.json(odontograma || { datos: "{}" });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pacienteId, datos } = body;

    if (!pacienteId) {
      return NextResponse.json({ error: "pacienteId requerido" }, { status: 400 });
    }

    const pid = parseInt(pacienteId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "pacienteId inválido" }, { status: 400 });
    }

    const datosStr = typeof datos === "string" ? datos : JSON.stringify(datos);

    const odontograma = await prisma.odontograma.upsert({
      where: { pacienteId: pid },
      update: { datos: datosStr },
      create: { pacienteId: pid, datos: datosStr },
    });

    return NextResponse.json(odontograma);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
