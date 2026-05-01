import { prisma } from "@/lib/prisma";

/**
 * Valida que un paciente pertenezca al profesional actual
 * @throws Error si paciente no pertenece al profesional
 */
export async function validatePatientOwnership(
  patientId: number,
  professionalId: number | null
): Promise<boolean> {
  if (!professionalId) {
    // Si no hay profesional, permitir (sin filtro)
    return true;
  }

  const patient = await prisma.paciente.findUnique({
    where: { id: patientId },
    select: { profesionalId: true },
  });

  if (!patient) {
    throw new Error("Paciente no encontrado");
  }

  if (patient.profesionalId !== professionalId) {
    throw new Error("No tienes permiso para acceder a este paciente");
  }

  return true;
}

/**
 * Obtiene un paciente solo si pertenece al profesional
 */
export async function getPacienteIfOwned(
  patientId: number,
  professionalId: number | null
) {
  const patient = await prisma.paciente.findUnique({
    where: { id: patientId },
  });

  if (!patient) {
    return null;
  }

  if (professionalId && patient.profesionalId !== professionalId) {
    return null; // No retorna si no pertenece
  }

  return patient;
}
