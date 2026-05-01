import { Suspense } from "react";
import NuevoTurnoContent from "./NuevoTurnoContent";

export default function NuevoTurnoPage() {
  return (
    <Suspense fallback={<div className="pt-12 md:pt-0 text-center text-muted">Cargando...</div>}>
      <NuevoTurnoContent />
    </Suspense>
  );
}
