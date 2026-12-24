import { db } from "@/lib/supabase";
import { isStaff } from "@/lib/staff";
import { enlaceEtiqueta, json, seguro } from "@/lib/red";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

async function todo<T>(tabla: string, cols: string, orden: string): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from(tabla).select(cols).order(orden).range(from, from + 999);
    if (error) throw error;
    out.push(...(data as T[]));
    if (data.length < 1000) return out;
  }
}

// Cifras del organizador. Solo totales: no expone quién se conectó con quién.
export const GET = (req: Request) => seguro(async () => {
  if (!isStaff(req)) return json({ error: "PIN incorrecto." }, 401);
  const [perfiles, escarapelas, conexiones, visitas, stands, toques] = await Promise.all([
    todo<{ registration_id: string; resumen_enviado_at: string | null; registrations: { eje: string } }>("red_perfiles", "registration_id, resumen_enviado_at, registrations!inner(eje)", "registration_id"),
    todo<{ token: string; estado: string; stand_id: string | null }>("red_etiquetas", "token, estado, stand_id", "token"),
    todo<{ de: string; para: string; estado: string }>("red_conexiones", "de, para, estado", "id"),
    todo<{ stand_id: string; comparte: boolean }>("red_visitas", "stand_id, registration_id, comparte", "registration_id"),
    todo<{ id: string; nombre: string }>("red_stands", "id, nombre", "nombre"),
    todo<{ token: string }>("red_toques", "id, token", "id"),
  ]);
  const eje = new Map(perfiles.map((p) => [p.registration_id, p.registrations.eje]));
  const ok = conexiones.filter((c) => c.estado === "aceptada");
  const cruces: Record<string, number> = {};
  for (const c of ok) {
    const par = [eje.get(c.de), eje.get(c.para)];
    if (!par[0] || !par[1]) continue;
    const k = [...new Set(par)].sort().join(" + ");
    cruces[k] = (cruces[k] || 0) + 1;
  }
  const porToken = new Map<string, number>();
  toques.forEach((t) => porToken.set(t.token, (porToken.get(t.token) || 0) + 1));
  const personas = escarapelas.filter((m) => !m.stand_id);
  return json({
    perfiles: perfiles.length,
    escarapelas: { libres: personas.filter((m) => m.estado === "libre").length, entregadas: personas.filter((m) => m.estado === "activa").length },
    contactos: ok.length, pendientes: conexiones.filter((c) => c.estado === "pendiente").length,
    cruces: Object.entries(cruces).sort((a, b) => b[1] - a[1]).map(([ejes, n]) => ({ ejes, n })),
    stands: stands.map((s) => {
      const m = escarapelas.find((x) => x.stand_id === s.id), v = visitas.filter((x) => x.stand_id === s.id);
      return { id: s.id, nombre: s.nombre, url: m ? enlaceEtiqueta(m.token) : null, toques: m ? porToken.get(m.token) || 0 : 0, interesados: v.length, autorizaron: v.filter((x) => x.comparte).length };
    }),
    sinResumen: perfiles.filter((p) => !p.resumen_enviado_at).length,
  });
});
