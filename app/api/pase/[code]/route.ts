import { NextResponse } from "next/server";
import { db, publicView, type Registration } from "@/lib/supabase";
import { normalizeCode } from "@/lib/code";
import { redActiva } from "@/lib/red";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Estado del pase para la página de regreso del pago.
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await ctx.params).code);
  if (!code) return NextResponse.json({ error: "Código no válido" }, { status: 400 });
  const { data } = await db().from("registrations").select("*").eq("code", code).maybeSingle<Registration>();
  if (!data) return NextResponse.json({ error: "No encontrado" }, { status: 404 });
  return NextResponse.json({ registration: publicView(data), red: redActiva() });
}
