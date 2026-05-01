import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProfesionalIdFromCookies } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const buscar = searchParams.get("buscar") || "";
    const profesionalId = await getProfesionalIdFromCookies();

    const where: Record<string, unknown> = {};
    if (profesionalId) {
      where.profesionalId = profesionalId;
    }
    if (buscar) {
      where.OR = [
        { nombre: { contains: buscar } },
        { apellido: { contains: buscar } },
        { dni: { contains: buscar } },
      ];
    }

    const pacientes = await prisma.paciente.findMany({
      where: Object.keys(where).length > 0 ? where : undefined,
      orderBy: { apellido: "asc" },
    });

    return NextResponse.json(pacientes);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const profesionalId = await getProfesionalIdFromCookies();

    const { nombre, apellido, dni, telefono, email, direccion, fechaNacimiento, obraSocial, nroAfiliado, notas } = body;

    if (!nombre || !apellido || !dni) {
      return NextResponse.json(
        { error: "Nombre, apellido y DNI son obligatorios" },
        { status: 400 }
      );
    }

    const existente = await prisma.paciente.findUnique({ where: { dni } });
    if (existente) {
      return NextResponse.json(
        { error: "Ya existe un paciente con ese DNI" },
        { status: 409 }
      );
    }

    const paciente = await prisma.paciente.create({
      data: {
        nombre,
        apellido,
        dni,
        telefono: telefono || null,
        email: email || null,
        direccion: direccion || null,
        fechaNacimiento: fechaNacimiento ? new Date(fechaNacimiento) : null,
        obraSocial: obraSocial || null,
        nroAfiliado: nroAfiliado || null,
        notas: notas || null,
        ...(profesionalId && { profesionalId }),
      },
    });

    return NextResponse.json(paciente, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
