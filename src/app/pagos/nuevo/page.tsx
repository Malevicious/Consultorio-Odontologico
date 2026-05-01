import { Suspense } from "react";
import NuevoPagoContent from "./NuevoPagoContent";

export default function NuevoPagoPage() {
  return (
    <Suspense fallback={<div className="pt-12 md:pt-0 text-center text-muted">Cargando...</div>}>
      <NuevoPagoContent />
    </Suspense>
  );
}
