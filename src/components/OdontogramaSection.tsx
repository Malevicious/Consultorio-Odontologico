"use client";

import dynamic from "next/dynamic";

const Odontograma = dynamic(() => import("@/components/Odontograma"), { ssr: false });

export default function OdontogramaSection({ pacienteId }: { pacienteId: number }) {
  return <Odontograma pacienteId={pacienteId} />;
}
