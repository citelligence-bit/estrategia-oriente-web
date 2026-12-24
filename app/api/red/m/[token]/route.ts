import { db, type Registration } from "@/lib/supabase";
import { json, leerToken, perfilDe, seguro, sesion, type Perfil } from "@/lib/red";
import { conexionesDe, contactosDe, tarjeta } from "@/lib/panel";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ token: string }> };
type Stand = { id: string; nombre: string; descripcion: string | null; material_titulo: string | null; material_url: string | null; logo_url: string | null };
type Etiqueta = { token: string; estado: string; registration_id: string | null; stand_id: string | null };

async function etiqueta(ctx: Ctx): Promise<Etiqueta | null> {
  const token = leerToken((await ctx.params).token);
  if (!token) return null;
  const { data, error } = await db().from("red_etiquetas").select("*").eq("token", token).maybeSingle<Etiqueta>();
  if (error) throw error;
  return data;
}
async function stand(id: string): Promise<Stand> {
  const { data, error } = await db().from("red_stands").select("*").eq("id", id).single<Stand>();
  if (error) throw error;
  return data;
}

// Un toque por persona y escarapela cada 5 minutos, para que recargar la página no infle las cifras.
async function registrarToque(token: string, id: string) {
  const desde = new Date(Date.now() - 5 * 60000).toISOString();
  const { data } = await db().from("red_toques").select("id").eq("token", token).eq("registration_id", id).gt("created_at", desde).limit(1);
  if (!data?.length) await db().from("red_toques").insert({ token, registration_id: id });
}

// Qué se ve al tocar una escarapela o el punto de toque de un stand.
export const GET = (_req: Request, ctx: Ctx) => seguro(async () => {
  const m = await etiqueta(ctx);
  if (!m || m.estado === "anulada") return json({ tipo: "desconocida" }, 404);
  if (!m.stand_id && m.estado === "libre") return json({ tipo: "libre" });

  const yo = await sesion();
  const mio = yo && (await perfilDe(yo.id));
  if (!yo) return json({ tipo: "entrar" });
  if (m.registration_id === yo.id) return json({ tipo: "propia" });
  if (!mio) return json({ tipo: "sin_perfil" });
  await registrarToque(m.token, yo.id);

  if (m.stand_id) {
    const s = await stand(m.stand_id);
    const { data: v } = await db().from("red_visitas").select("comparte").eq("stand_id", s.id).eq("registration_id", yo.id).maybeSingle();
    return json({ tipo: "stand", nombre: s.nombre, descripcion: s.descripcion, logo: s.logo_url, material_titulo: s.material_titulo, material_url: s.material_url, comparte: v?.comparte ?? null });
  }

  const [{ data: otro }, suyo] = await Promise.all([
    db().from("registrations").select("*").eq("id", m.registration_id!).maybeSingle<Registration>(),
    perfilDe(m.registration_id!) as Promise<Perfil | null>,
  ]);
  if (!otro || !suyo?.activo) return json({ tipo: "pausa" });
  const cx = (await conexionesDe(yo.id)).filter((c) => c.de === otro.id || c.para === otro.id);
  const c = cx[0];
  const estado = !c ? "nueva" : c.estado === "aceptada" ? "aceptada" : c.de === yo.id ? "pendiente" : "te_pidio";
  return json({
    tipo: "persona", estado, ...tarjeta(yo, mio, otro, suyo),
    contacto: estado === "aceptada" ? (await contactosDe(yo, mio, cx))[0] ?? null : null,
  });
});

// Persona: pedir o aceptar contacto. Stand: guardar el material y decidir si se comparte el contacto con esa marca.
export const POST = (req: Request, ctx: Ctx) => seguro(async () => {
  const m = await etiqueta(ctx);
  if (!m || m.estado !== "activa") return json({ error: "Esta escarapela no está activa." }, 404);
  const yo = await sesion();
  if (!yo) return json({ error: "Abre tu pase en este celular para continuar." }, 401);
  if (!(await perfilDe(yo.id))) return json({ error: "Primero crea tu perfil." }, 403);

  if (m.stand_id) {
    const b = await req.json().catch(() => ({}));
    const comparte = b.comparte === true;
    const { error } = await db().from("red_visitas").upsert({ stand_id: m.stand_id, registration_id: yo.id, comparte, comparte_at: comparte ? new Date().toISOString() : null });
    if (error) throw error;
    return json({ ok: true, comparte });
  }
  if (!m.registration_id || m.registration_id === yo.id) return json({ error: "Esta es tu propia escarapela." }, 422);
  if (!(await perfilDe(m.registration_id))?.activo) return json({ error: "Esta persona tiene su perfil en pausa." }, 409);
  const { data, error } = await db().rpc("red_conectar", { p_de: yo.id, p_para: m.registration_id });
  if (error) throw error;
  return json({ ok: true, estado: data });
});
