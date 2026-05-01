"use client";

import { useRouter } from "next/navigation";

export default function DatePicker({ defaultValue }: { defaultValue: string }) {
  const router = useRouter();

  return (
    <form className="mb-6">
      <input
        type="date"
        name="fecha"
        defaultValue={defaultValue}
        onChange={(e) => {
          router.push(`/turnos?fecha=${e.target.value}`);
        }}
        className="px-4 py-2 rounded-lg border border-border bg-card focus:outline-none focus:ring-2 focus:ring-primary/50"
      />
    </form>
  );
}
