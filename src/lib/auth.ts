import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "crypto";

const SECRET = process.env.COOKIE_SECRET ?? "fallback_dev_secret";

function sign(value: string): string {
  const mac = createHmac("sha256", SECRET).update(value).digest("hex");
  return `${value}.${mac}`;
}

function verify(signed: string): string | null {
  const lastDot = signed.lastIndexOf(".");
  if (lastDot === -1) return null;
  const value = signed.slice(0, lastDot);
  const mac = signed.slice(lastDot + 1);
  const expected = createHmac("sha256", SECRET).update(value).digest("hex");
  try {
    if (!timingSafeEqual(Buffer.from(mac, "hex"), Buffer.from(expected, "hex"))) return null;
  } catch {
    return null;
  }
  return value;
}

export function signCookieValue(id: number): string {
  return sign(String(id));
}

export async function getProfesionalIdFromCookies(): Promise<number | null> {
  const cookieStore = await cookies();
  const raw = cookieStore.get("profesionalId")?.value;
  if (!raw) return null;
  // Support both signed and legacy unsigned values during transition
  const verified = verify(raw) ?? (raw.match(/^\d+$/) ? raw : null);
  if (!verified) return null;
  const parsed = parseInt(verified);
  return isNaN(parsed) ? null : parsed;
}
