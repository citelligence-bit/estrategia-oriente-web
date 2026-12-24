import { db } from "@/lib/supabase";
import { normalizeCode } from "@/lib/code";
import { isStaff } from "@/lib/staff";
import { enlaceEtiqueta, json, leerToken, nuevoToken, seguro } from "@/lib/red";

export const runtime = "nodejs";

const ERR: Record<string, string> = {
  sin_pase: "Ese pase no existe.",
  sin_pago: "Ese pase no tiene el pago aprobado.",
  sin_etiqueta: "Esa escarapela no está en el sistema. Créala primero en un lote.",
  es_stand: "Ese es el punto de toque de un stand, no una escarapela.",
  ocupada: "Esa escarapela ya es de otra persona o fue anulada. Toma una nueva.",
};

// Crear un lote de escarapelas libres. Devuelve los enlaces para grabarlas o enviarlas al fabricante.
export const POST = (req: Request) => seguro(async () => {
  if (!isStaff(req)) return json({ error: "PIN incorrecto." }, 401);
  const b = await req.json().catch(() => ({}));
  const n = Math.floor(Number(b.cantidad));
  if (!(n >= 1 && n <= 500)) return json({ error: "La cantidad debe estar entre 1 y 500." }, 422);
  const lote = String(b.lote ?? "").trim().slice(0, 40) || "sin nombre";
  const filas = Array.from({ length: n }, () => ({ token: nuevoToken(), lote }));
  const { error } = await db().from("red_etiquetas").insert(filas);
  if (error) throw error;
  return json({ ok: true, lote, escarapelas: filas.map((f) => ({ token: f.token, url: enlaceEtiqueta(f.token) })) });
});

// Entregar una escarapela a un asistente.
export const PUT = (req: Request) => seguro(async () => {
  if (!isStaff(req)) return json({ error: "PIN incorrecto." }, 401);
  const b = await req.json().catch(() => ({}));
  const token = leerToken(b.etiqueta), code = normalizeCode(b.code);
  if (!code) return json({ error: "Primero valida el pase del asistente." }, 422);
  if (!token) return json({ error: "Esa lectura no es de una escarapela del evento." }, 422);
  const { data, error } = await db().rpc("red_asignar", { p_token: token, p_code: code, p_por: String(b.station || "entrada").slice(0, 40) });
  if (error) throw error;
  return ERR[data] ? json({ error: ERR[data] }, 409) : json({ ok: true, reemplazo: data === "reemplazo" });
});

// Asignar de una vez una escarapela a cada pase válido que no tenga, para imprimirlas con nombre antes del evento.
export const PATCH = (req: Request) => seguro(async () => {
  if (!isStaff(req)) return json({ error: "PIN incorrecto." }, 401);
  const [{ data: regs, error }, { data: ya, error: e2 }] = await Promise.all([
    db().from("registrations").select("id").in("pago_estado", ["aprobado", "cortesia"]).limit(1000),
    db().from("red_etiquetas").select("registration_id").eq("estado", "activa").not("registration_id", "is", null).limit(1000),
  ]);
  if (error || e2) throw error || e2;
  const con = new Set((ya ?? []).map((x) => x.registration_id));
  const filas = (regs ?? []).filter((r) => !con.has(r.id)).map((r) => ({
    token: nuevoToken(), registration_id: r.id, estado: "activa", lote: "impresas", asignada_at: new Date().toISOString(), asignada_por: "impresión",
  }));
  if (filas.length) {
    const { error: e3 } = await db().from("red_etiquetas").insert(filas);
    if (e3) throw e3;
  }
  return json({ ok: true, nuevas: filas.length });
});

type Impresa = { token: string; lote: string | null; registrations: { nombre: string; apellido: string; organizacion: string | null; cargo: string | null; tipo: string } | null };

// Escarapelas para imprimir y grabar: las asignadas con su nombre y, con ?libres=1, las que están en blanco.
export const GET = (req: Request) => seguro(async () => {
  if (!isStaff(req)) return json({ error: "PIN incorrecto." }, 401);
  const q = new URL(req.url).searchParams;
  if (q.has("code")) {
    // ¿Este pase ya tiene escarapela? Lo usa la mesa de registro.
    const code = normalizeCode(q.get("code")!);
    const { data, error } = await db().from("red_etiquetas").select("token, registrations!inner(code)").eq("estado", "activa").eq("registrations.code", code ?? "").maybeSingle();
    if (error) throw error;
    return json({ tiene: !!data });
  }
  const libres = q.get("libres") === "1";
  const { data, error } = await db().from("red_etiquetas")
    .select("token, lote, registrations(nombre, apellido, organizacion, cargo, tipo)")
    .eq("estado", libres ? "libre" : "activa").is("stand_id", null).limit(1000).returns<Impresa[]>();
  if (error) throw error;
  const filas = (data ?? []).map((x) => {
    const r = x.registrations;
    return { token: x.token, lote: x.lote, url: enlaceEtiqueta(x.token), nombre: r?.nombre ?? "", apellido: r?.apellido ?? "", organizacion: r?.organizacion ?? "", cargo: r?.cargo ?? "", vip: r?.tipo === "vip" };
  }).sort((a, b) => a.apellido.localeCompare(b.apellido, "es") || a.nombre.localeCompare(b.nombre, "es"));
  return json({ filas });
});
