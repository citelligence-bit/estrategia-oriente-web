import { db } from "@/lib/supabase";
import { json, seguro, sesion, sinSesion } from "@/lib/red";

export const runtime = "nodejs";

const UUID = /^[0-9a-f-]{36}$/i;

// Responder una solicitud: solo puede hacerlo quien la recibió.
export const POST = (req: Request) => seguro(async () => {
  const yo = await sesion();
  if (!yo) return sinSesion();
  const b = await req.json().catch(() => ({}));
  if (!UUID.test(String(b.id))) return json({ error: "Solicitud no válida." }, 422);
  const { data, error } = await db().from("red_conexiones")
    .update({ estado: b.aceptar === true ? "aceptada" : "rechazada", respondida_at: new Date().toISOString() })
    .eq("id", b.id).eq("para", yo.id).eq("estado", "pendiente").select("id").maybeSingle();
  if (error) throw error;
  return data ? json({ ok: true }) : json({ error: "Esa solicitud ya no está disponible." }, 404);
});

// Quitar un contacto: desaparece para las dos personas.
export const DELETE = (req: Request) => seguro(async () => {
  const yo = await sesion();
  if (!yo) return sinSesion();
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!UUID.test(id)) return json({ error: "Contacto no válido." }, 422);
  const { error } = await db().from("red_conexiones").delete().eq("id", id).eq("estado", "aceptada").or(`de.eq.${yo.id},para.eq.${yo.id}`);
  if (error) throw error;
  return json({ ok: true });
});
