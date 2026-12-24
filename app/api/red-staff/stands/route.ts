import { db } from "@/lib/supabase";
import { isStaff } from "@/lib/staff";
import { enlaceEtiqueta, json, nuevoToken, seguro } from "@/lib/red";
import { csv } from "@/lib/csv";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const txt = (v: unknown, n: number) => String(v ?? "").trim().slice(0, n) || null;
const url = (v: unknown) => {
  const s = txt(v, 500);
  if (!s) return null;
  try { return /^https?:$/.test(new URL(s).protocol) ? s : undefined; } catch { return undefined; }
};

// Crear un stand con su punto de toque.
export const POST = (req: Request) => seguro(async () => {
  if (!isStaff(req)) return json({ error: "PIN incorrecto." }, 401);
  const b = await req.json().catch(() => ({}));
  const nombre = txt(b.nombre, 80), material_url = url(b.material_url), logo_url = url(b.logo_url);
  if (!nombre) return json({ error: "Escribe el nombre de la marca." }, 422);
  if (material_url === undefined || logo_url === undefined) return json({ error: "Los enlaces deben empezar por https://" }, 422);
  const { data, error } = await db().from("red_stands")
    .insert({ nombre, descripcion: txt(b.descripcion, 300), material_titulo: txt(b.material_titulo, 100), material_url, logo_url }).select("id").single();
  if (error) throw error;
  const token = nuevoToken();
  const { error: e2 } = await db().from("red_etiquetas").insert({ token, stand_id: data.id, estado: "activa", lote: "stands", asignada_at: new Date().toISOString() });
  if (e2) throw e2;
  return json({ ok: true, url: enlaceEtiqueta(token) });
});

// Lista para un patrocinador (?id=): solo quienes autorizaron compartir sus datos con esa marca.
export const GET = (req: Request) => seguro(async () => {
  if (!isStaff(req)) return json({ error: "PIN incorrecto." }, 401);
  const id = new URL(req.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return json({ error: "Stand no válido." }, 422);
  const { data, error } = await db().from("red_visitas")
    .select("comparte_at, registrations!inner(nombre, apellido, organizacion, cargo, email)").eq("stand_id", id).eq("comparte", true).order("comparte_at")
    .returns<{ comparte_at: string; registrations: { nombre: string; apellido: string; organizacion: string | null; cargo: string | null; email: string } }[]>();
  if (error) throw error;
  return csv("interesados.csv", ["nombre", "organizacion", "cargo", "correo", "autorizado_el"],
    (data ?? []).map((v) => [`${v.registrations.nombre} ${v.registrations.apellido}`, v.registrations.organizacion, v.registrations.cargo, v.registrations.email, v.comparte_at]));
});
