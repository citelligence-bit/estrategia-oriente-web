import { json, perfilDe, seguro, sesion, sinSesion } from "@/lib/red";
import { enviarResumen } from "@/lib/resumen";

export const runtime = "nodejs";

// El asistente se envía su propia lista. Una vez cada 10 minutos.
export const POST = () => seguro(async () => {
  const yo = await sesion();
  if (!yo) return sinSesion();
  const p = await perfilDe(yo.id);
  if (p?.resumen_enviado_at && Date.now() - new Date(p.resumen_enviado_at).getTime() < 10 * 60000)
    return json({ error: "Ya te enviamos la lista hace poco. Revisa tu correo." }, 429);
  return (await enviarResumen(yo)) ? json({ ok: true, email: yo.email }) : json({ error: "Aún no tienes contactos ni materiales." }, 422);
});
