"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import ConfirmModal from "@/components/ConfirmModal";
import { useToast } from "@/context/toast";

export default function EliminarPacienteBtn({ id }: { id: number }) {
  const router = useRouter();
  const { show } = useToast();
  const [open, setOpen] = useState(false);

  async function handleDelete() {
    const res = await fetch(`/api/pacientes/${id}`, { method: "DELETE" });
    if (res.ok) {
      show("Paciente eliminado");
      router.push("/pacientes");
      router.refresh();
    } else {
      show("Error al eliminar paciente", "error");
    }
    setOpen(false);
  }

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="bg-danger text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-red-700 transition-colors"
      >
        Eliminar
      </button>
      <ConfirmModal
        open={open}
        title="Eliminar paciente"
        message="¿Estás seguro de eliminar este paciente? Esta acción no se puede deshacer."
        confirmLabel="Eliminar"
        danger
        onConfirm={handleDelete}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
