import { prisma } from "@/lib/prisma";
import { notFound } from "next/navigation";
import PacienteForm from "@/components/PacienteForm";

export const dynamic = "force-dynamic";

export default async function EditarPacientePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const paciente = await prisma.paciente.findUnique({
    where: { id: parseInt(id) },
  });

  if (!paciente) notFound();

  const pacienteData = {
    ...paciente,
    fechaNacimiento: paciente.fechaNacimiento?.toISOString() || null,
  };

  return (
    <div className="pt-12 md:pt-0">
      <PacienteForm paciente={pacienteData} />
    </div>
  );
}
