import { Suspense } from "react";
import NuevoPresupuestoContent from "./NuevoPresupuestoContent";

export default function NuevoPresupuestoPage() {
  return (
    <Suspense fallback={<div className="pt-12 md:pt-0 text-center text-muted">Cargando...</div>}>
      <NuevoPresupuestoContent />
    </Suspense>
  );
}
