import { Suspense } from "react";
import NuevaConsultaContent from "./NuevaConsultaContent";

export default function NuevaConsultaPage() {
  return (
    <Suspense fallback={<div className="pt-12 md:pt-0 text-center text-muted">Cargando...</div>}>
      <NuevaConsultaContent />
    </Suspense>
  );
}
