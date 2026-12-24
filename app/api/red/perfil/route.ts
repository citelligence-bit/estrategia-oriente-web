import { db } from "@/lib/supabase";
import { CONSENT_VERSION, json, perfilDe, seguro, sesion, sinSesion } from "@/lib/red";
import { limpiarTemas } from "@/lib/temas";
import { panel } from "@/lib/panel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = () => seguro(async () => {
  const yo = await sesion();
  if (!yo) return sinSesion();
  const p = await perfilDe(yo.id);
  const persona = { nombre: yo.nombre, apellido: yo.apellido, organizacion: yo.organizacion, cargo: yo.cargo, eje: yo.eje, email: yo.email, telefono: yo.telefono };
  if (!p) return json({ persona, perfil: null });
  const perfil = { activo: p.activo, busca: p.busca, ofrece: p.ofrece, presentacion: p.presentacion, comparte_telefono: p.comparte_telefono };
  return json({ persona, perfil, ...(await panel(yo, p)) });
});

export const PUT = (req: Request) => seguro(async () => {
  const yo = await sesion();
  if (!yo) return sinSesion();
  const b = await req.json().catch(() => ({}));
  const busca = limpiarTemas(b.busca), ofrece = limpiarTemas(b.ofrece);
  if (!busca.length || !ofrece.length) return json({ error: "Elige al menos una cosa que buscas y una que ofreces." }, 422);
  const campos = {
    busca, ofrece, activo: b.activo !== false, comparte_telefono: b.comparte_telefono === true,
    presentacion: String(b.presentacion ?? "").trim().slice(0, 160) || null, updated_at: new Date().toISOString(),
  };
  const actual = await perfilDe(yo.id);
  if (!actual && b.consent !== true) return json({ error: "Para participar debes autorizar el uso de tu perfil." }, 422);
  const { error } = actual
    ? await db().from("red_perfiles").update(campos).eq("registration_id", yo.id)
    : await db().from("red_perfiles").insert({ registration_id: yo.id, consent_version: CONSENT_VERSION, ...campos });
  if (error) throw error;
  return json({ ok: true });
});

// Retirar la autorización: borra perfil, conexiones, visitas y toques. El pase de ingreso sigue válido.
export const DELETE = () => seguro(async () => {
  const yo = await sesion();
  if (!yo) return sinSesion();
  const s = db();
  for (const op of [
    s.from("red_conexiones").delete().or(`de.eq.${yo.id},para.eq.${yo.id}`),
    s.from("red_visitas").delete().eq("registration_id", yo.id),
    s.from("red_toques").delete().eq("registration_id", yo.id),
    s.from("red_perfiles").delete().eq("registration_id", yo.id),
  ]) {
    const { error } = await op;
    if (error) throw error;
  }
  return json({ ok: true });
});
