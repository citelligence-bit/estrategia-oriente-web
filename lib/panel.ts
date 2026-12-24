import { db, type Registration } from "./supabase";
import { afinidad, etiquetas } from "./temas";
import type { Contacto, Perfil } from "./red";

type Fila = Perfil & { registrations: Registration };
type Conexion = { id: string; de: string; para: string; estado: "pendiente" | "aceptada" | "rechazada"; created_at: string };

const nombre = (r: Registration) => `${r.nombre} ${r.apellido}`.trim();

async function perfiles(ids?: string[]): Promise<Fila[]> {
  let q = db().from("red_perfiles").select("*, registrations!inner(*)");
  if (ids) q = q.in("registration_id", ids);
  const { data, error } = await q.returns<Fila[]>();
  if (error) throw error;
  return data ?? [];
}

const intereses = (p: Perfil, r: Registration) => ({ busca: p.busca, ofrece: p.ofrece, eje: r.eje });

/** Lo que otra persona ve al tocar la escarapela, antes de intercambiar contacto. */
export function tarjeta(yo: Registration, miPerfil: Perfil, otro: Registration, suPerfil: Perfil) {
  return {
    nombre: nombre(otro), organizacion: otro.organizacion, cargo: otro.cargo, eje: otro.eje,
    presentacion: suPerfil.presentacion,
    busca: etiquetas(suPerfil.busca, "busca"), ofrece: etiquetas(suPerfil.ofrece, "ofrece"),
    ...afinidad(intereses(miPerfil, yo), intereses(suPerfil, otro)),
  };
}

export async function conexionesDe(id: string): Promise<Conexion[]> {
  const { data, error } = await db().from("red_conexiones").select("*")
    .or(`de.eq.${id},para.eq.${id}`).order("created_at", { ascending: false }).returns<Conexion[]>();
  if (error) throw error;
  return data ?? [];
}

/** Contactos aceptados por las dos partes. Solo aquí aparecen correo y teléfono. */
export async function contactosDe(yo: Registration, miPerfil: Perfil, lista?: Conexion[]): Promise<Contacto[]> {
  const ok = (lista ?? (await conexionesDe(yo.id))).filter((c) => c.estado === "aceptada");
  if (!ok.length) return [];
  const ps = new Map((await perfiles(ok.map((c) => (c.de === yo.id ? c.para : c.de)))).map((p) => [p.registration_id, p]));
  return ok.flatMap((c) => {
    const p = ps.get(c.de === yo.id ? c.para : c.de);
    if (!p) return [];
    const r = p.registrations;
    return [{
      id: c.id, nombre: nombre(r), organizacion: r.organizacion, cargo: r.cargo, email: r.email,
      telefono: p.comparte_telefono ? r.telefono : null,
      motivos: afinidad(intereses(miPerfil, yo), intereses(p, r)).motivos,
    }];
  });
}

/** Todo lo que muestra la pantalla del asistente. */
export async function panel(yo: Registration, miPerfil: Perfil) {
  const cx = await conexionesDe(yo.id);
  const [contactos, todos, escarapela, visitas] = await Promise.all([
    contactosDe(yo, miPerfil, cx),
    perfiles(),
    db().from("red_etiquetas").select("token").eq("registration_id", yo.id).eq("estado", "activa").maybeSingle(),
    materialesDe(yo.id),
  ]);
  const vistos = new Set(cx.flatMap((c) => [c.de, c.para]));
  const porId = new Map(todos.map((p) => [p.registration_id, p]));
  const sugerencias = todos
    .filter((p) => p.activo && p.registration_id !== yo.id && !vistos.has(p.registration_id))
    .map((p) => {
      const t = tarjeta(yo, miPerfil, p.registrations, p);
      return { nombre: t.nombre, organizacion: t.organizacion, cargo: t.cargo, puntos: t.puntos, motivos: t.motivos };
    })
    .filter((s) => s.puntos > 0).sort((a, b) => b.puntos - a.puntos).slice(0, 10);
  const solicitudes = cx.filter((c) => c.estado === "pendiente" && c.para === yo.id).flatMap((c) => {
    const p = porId.get(c.de);
    return p ? [{ id: c.id, ...tarjeta(yo, miPerfil, p.registrations, p) }] : [];
  });
  return {
    contactos, sugerencias, solicitudes, materiales: visitas,
    enEspera: cx.filter((c) => c.estado !== "aceptada" && c.de === yo.id).length,
    escarapela: !!escarapela.data,
  };
}

export type Material = { stand: string; titulo: string | null; url: string | null; comparte: boolean };
export async function materialesDe(id: string): Promise<Material[]> {
  const { data, error } = await db().from("red_visitas")
    .select("comparte, red_stands!inner(nombre, material_titulo, material_url)").eq("registration_id", id)
    .returns<{ comparte: boolean; red_stands: { nombre: string; material_titulo: string | null; material_url: string | null } }[]>();
  if (error) throw error;
  return (data ?? []).map((v) => ({ stand: v.red_stands.nombre, titulo: v.red_stands.material_titulo, url: v.red_stands.material_url, comparte: v.comparte }));
}
