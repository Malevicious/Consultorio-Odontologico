import { NextResponse } from "next/server";
import { signCookieValue } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { profesionalId } = await request.json();
    const response = NextResponse.json({ ok: true });

    if (profesionalId) {
      const id = parseInt(profesionalId);
      if (isNaN(id)) {
        return NextResponse.json({ error: "ID inválido" }, { status: 400 });
      }
      response.cookies.set("profesionalId", signCookieValue(id), {
        path: "/",
        httpOnly: false, // Must be false so client JS can read for aranceles/presupuestos selector
        maxAge: 60 * 60 * 24 * 365,
        sameSite: "strict",
      });
    } else {
      response.cookies.delete("profesionalId");
    }

    return response;
  } catch {
    return NextResponse.json({ error: "Error interno del servidor" }, { status: 500 });
  }
}
