import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const profesionales = await prisma.profesional.findMany({
      where: { activo: true },
      orderBy: { apellido: "asc" },
    });
    return NextResponse.json(profesionales);
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { nombre, apellido, matricula, especialidad, telefono, email, color } = body;

    if (!nombre || !apellido || !matricula) {
      return NextResponse.json(
        { error: "Nombre, apellido y matrícula son obligatorios" },
        { status: 400 }
      );
    }

    // Validar longitud
    if (nombre.length > 100 || apellido.length > 100) {
      return NextResponse.json(
        { error: "Nombre/apellido no pueden exceder 100 caracteres" },
        { status: 400 }
      );
    }

    // Validar email
    if (email && !email.match(/^[^\s@]+@[^\s@]+\.[^\s@]+$/)) {
      return NextResponse.json(
        { error: "Email inválido" },
        { status: 400 }
      );
    }

    // Validar teléfono
    if (telefono && !telefono.match(/^[\d\s\-()+-]+$/)) {
      return NextResponse.json(
        { error: "Teléfono inválido" },
        { status: 400 }
      );
    }

    // Validar color (formato hex)
    if (color && !color.match(/^#[0-9A-F]{6}$/i)) {
      return NextResponse.json(
        { error: "Color debe ser en formato hexadecimal (#RRGGBB)" },
        { status: 400 }
      );
    }

    const existe = await prisma.profesional.findUnique({ where: { matricula } });
    if (existe) {
      return NextResponse.json(
        { error: "Ya existe un profesional con esa matrícula" },
        { status: 409 }
      );
    }

    const profesional = await prisma.profesional.create({
      data: {
        nombre,
        apellido,
        matricula,
        especialidad: especialidad || null,
        telefono: telefono || null,
        email: email || null,
        color: color || "#2b6cb0",
      },
    });

    return NextResponse.json(profesional, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
