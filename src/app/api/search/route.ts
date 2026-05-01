import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getProfesionalIdFromCookies } from "@/lib/auth";

export async function GET(request: NextRequest) {
  try {
    const q = request.nextUrl.searchParams.get("q")?.trim();

    if (!q || q.length < 2) {
      return NextResponse.json({ pacientes: [], turnos: [], profesionales: [], presupuestos: [], historiaClinica: [] });
    }

    const profesionalId = await getProfesionalIdFromCookies();
    const profFilter = profesionalId ? { profesionalId } : {};

    const [pacientes, turnos, profesionales, presupuestos, historiaClinica] = await Promise.all([
      prisma.paciente.findMany({
        where: {
          ...profFilter,
          OR: [
            { nombre: { contains: q } },
            { apellido: { contains: q } },
            { dni: { contains: q } },
          ],
        },
        take: 8,
        orderBy: { apellido: "asc" },
      }),
      prisma.turno.findMany({
        where: {
          ...profFilter,
          paciente: {
            OR: [
              { nombre: { contains: q } },
              { apellido: { contains: q } },
              { dni: { contains: q } },
            ],
          },
          fecha: { gte: new Date(new Date().setHours(0, 0, 0, 0)) },
        },
        include: { paciente: true },
        take: 5,
        orderBy: [{ fecha: "asc" }, { horaInicio: "asc" }],
      }),
      prisma.profesional.findMany({
        where: {
          OR: [
            { nombre: { contains: q } },
            { apellido: { contains: q } },
            { matricula: { contains: q } },
          ],
          activo: true,
        },
        take: 5,
        orderBy: { apellido: "asc" },
      }),
      prisma.presupuesto.findMany({
        where: {
          paciente: {
            ...profFilter,
            OR: [
              { nombre: { contains: q } },
              { apellido: { contains: q } },
              { dni: { contains: q } },
            ],
          },
        },
        include: { paciente: true },
        take: 5,
        orderBy: { fecha: "desc" },
      }),
      prisma.historiaClinica.findMany({
        where: {
          paciente: { ...profFilter },
          OR: [
            { descripcion: { contains: q } },
            { diagnostico: { contains: q } },
            { tratamientoRealizado: { contains: q } },
          ],
        },
        include: { paciente: true },
        take: 4,
        orderBy: { fecha: "desc" },
      }),
    ]);

    return NextResponse.json({ pacientes, turnos, profesionales, presupuestos, historiaClinica });
  } catch {
    return NextResponse.json({ pacientes: [], turnos: [], profesionales: [], presupuestos: [], historiaClinica: [] }, { status: 500 });
  }
}
