import { db, type Registration } from "@/lib/supabase";
import { isStaff } from "@/lib/staff";
import { json, seguro } from "@/lib/red";
import { enviarResumen } from "@/lib/resumen";

export const runtime = "nodejs";

const TANDA = 20;

// Envía el resumen final por tandas a quienes no lo han recibido. ?desde= continúa después del último revisado.
export const POST = (req: Request) => seguro(async () => {
  if (!isStaff(req)) return json({ error: "PIN incorrecto." }, 401);
  const desde = new URL(req.url).searchParams.get("desde") || "";
  let q = db().from("red_perfiles").select("registration_id, registrations!inner(*)").is("resumen_enviado_at", null).order("registration_id").limit(TANDA);
  if (/^[0-9a-f-]{36}$/i.test(desde)) q = q.gt("registration_id", desde);
  const { data, error } = await q.returns<{ registration_id: string; registrations: Registration }[]>();
  if (error) throw error;
  let enviados = 0, fallidos = 0;
  for (const f of data ?? []) {
    try {
      if (await enviarResumen(f.registrations)) enviados++;
    } catch (e) {
      console.error("Resumen no enviado", f.registration_id, e);
      fallidos++;
    }
    await new Promise((r) => setTimeout(r, 250)); // no superar el ritmo que permite Resend
  }
  const ultimo = data?.length === TANDA ? data[TANDA - 1].registration_id : null;
  return json({ ok: true, enviados, fallidos, siguiente: ultimo });
});
