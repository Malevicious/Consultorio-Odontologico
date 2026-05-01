import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProfesionalIdFromCookies } from "@/lib/auth";
import { validatePatientOwnership } from "@/lib/validateAccess";

const METODOS_PAGO_VALIDOS = [
  "EFECTIVO",
  "TARJETA_DEBITO",
  "TARJETA_CREDITO",
  "TRANSFERENCIA",
  "MERCADOPAGO",
] as const;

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

    const pagos = await prisma.pago.findMany({
      where,
      include: { paciente: true },
      orderBy: { fecha: "desc" },
    });

    return NextResponse.json(pagos);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { pacienteId, monto, metodoPago, descripcion } = body;
    const profesionalId = await getProfesionalIdFromCookies();

    if (!pacienteId || monto === undefined || monto === null || !metodoPago) {
      return NextResponse.json(
        { error: "Paciente, monto y método de pago son obligatorios" },
        { status: 400 }
      );
    }

    // Validar método de pago
    if (!METODOS_PAGO_VALIDOS.includes(metodoPago)) {
      return NextResponse.json(
        {
          error: `Método de pago inválido. Válidos: ${METODOS_PAGO_VALIDOS.join(
            ", "
          )}`,
        },
        { status: 400 }
      );
    }

    const pid = parseInt(pacienteId);
    if (isNaN(pid)) {
      return NextResponse.json({ error: "pacienteId inválido" }, { status: 400 });
    }

    const montoNum = parseFloat(monto);
    if (isNaN(montoNum) || montoNum <= 0) {
      return NextResponse.json({ error: "Monto debe ser mayor a 0" }, { status: 400 });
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

    const pago = await prisma.pago.create({
      data: {
        pacienteId: pid,
        monto: montoNum,
        metodoPago,
        descripcion: descripcion || null,
      },
      include: { paciente: true },
    });

    return NextResponse.json(pago, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
