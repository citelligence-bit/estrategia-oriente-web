import { db, type Registration } from "@/lib/supabase";
import { normalizeCode } from "@/lib/code";
import { abrirSesion, cerrarSesion, json, seguro } from "@/lib/red";

export const runtime = "nodejs";

const MAX_FALLOS = 6;
const VENTANA_MIN = 15;

// Entrar: código del pase + últimos 4 caracteres del documento. El QR solo no basta, porque se muestra en la entrada.
export const POST = (req: Request) => seguro(async () => {
  const b = await req.json().catch(() => ({}));
  const code = normalizeCode(b.code);
  const doc = String(b.documento ?? "").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (!code || doc.length !== 4) return json({ error: "Escribe el código de tu pase y los últimos 4 dígitos de tu documento." }, 422);

  const supa = db();
  const desde = new Date(Date.now() - VENTANA_MIN * 60000).toISOString();
  const { count, error } = await supa.from("red_intentos").select("*", { count: "exact", head: true }).eq("code", code).gt("created_at", desde);
  if (error) throw error;
  if ((count ?? 0) >= MAX_FALLOS) return json({ error: `Demasiados intentos. Espera ${VENTANA_MIN} minutos o acércate a la mesa de registro.` }, 429);

  const { data: r } = await supa.from("registrations").select("*").eq("code", code).maybeSingle<Registration>();
  const real = r?.documento.replace(/[^A-Za-z0-9]/g, "").toUpperCase().slice(-4);
  if (!r || real !== doc) {
    await supa.from("red_intentos").insert({ code });
    return json({ error: "El código o el documento no coinciden." }, 401);
  }
  if (r.pago_estado !== "aprobado" && r.pago_estado !== "cortesia") return json({ error: "Este pase aún no tiene el pago confirmado." }, 403);
  await abrirSesion(r.id);
  return json({ ok: true });
});

export const DELETE = () => seguro(async () => {
  await cerrarSesion();
  return json({ ok: true });
});
