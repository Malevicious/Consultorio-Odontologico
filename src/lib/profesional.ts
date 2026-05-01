import { cache } from "react";
import { cookies } from "next/headers";

export const getProfesionalActivo = cache(async (): Promise<number | null> => {
  const cookieStore = await cookies();
  const id = cookieStore.get("profesionalId")?.value;
  return id ? parseInt(id) : null;
});
