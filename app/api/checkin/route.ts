import { NextResponse } from "next/server";
import { db, type Registration } from "@/lib/supabase";
import { normalizeCode } from "@/lib/code";
import { isStaff } from "@/lib/staff";

export const runtime = "nodejs";

export async function POST(req: Request) {
  if (!isStaff(req)) return NextResponse.json({ error: "PIN incorrecto." }, { status: 401 });
  const { code: raw, station } = await req.json().catch(() => ({}));
  const code = normalizeCode(raw);
  if (!code) return NextResponse.json({ status: "invalid", message: "Formato de código no válido." });

  const supa = db();
  // Marcado atómico: solo la primera lectura del QR registra el ingreso.
  const { data: updated } = await supa
    .from("registrations")
    .update({ checked_in_at: new Date().toISOString(), checked_in_by: String(station || "entrada").slice(0, 40) })
    .eq("code", code).is("checked_in_at", null).in("pago_estado", ["aprobado", "cortesia"])
    .select("*").maybeSingle<Registration>();
  if (updated) return NextResponse.json({ status: "ok", registration: updated });

  const { data: found } = await supa.from("registrations").select("*").eq("code", code).maybeSingle<Registration>();
  if (found && !found.checked_in_at) return NextResponse.json({ status: "unpaid", registration: found });
  if (found) return NextResponse.json({ status: "duplicate", registration: found });
  return NextResponse.json({ status: "invalid", code });
}
