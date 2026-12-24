import { NextResponse } from "next/server";
import { db, publicView, type Registration } from "@/lib/supabase";
import { newCode } from "@/lib/code";
import { sendTicket } from "@/lib/email";
import { EVENT, priceFor, type Tipo } from "@/lib/event";
import { checkoutUrl, newReference } from "@/lib/wompi";

export const runtime = "nodejs";

const clean = (v: unknown, max = 120) => String(v ?? "").trim().slice(0, max);
// Una reserva sin pagar guarda su cupo durante este tiempo.
const HOLD_MINUTES = 30;

export async function POST(req: Request) {
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Solicitud no válida." }, { status: 400 });
  }
  if (clean(body.website)) return NextResponse.json({ ok: true });

  const d = {
    nombre: clean(body.nombre, 80),
    apellido: clean(body.apellido, 80),
    email: clean(body.email, 160).toLowerCase(),
    telefono: clean(body.telefono, 30),
    documento: clean(body.documento, 30),
    municipio: clean(body.municipio, 80),
    organizacion: clean(body.organizacion, 120) || null,
    cargo: clean(body.cargo, 120) || null,
    perfil: clean(body.perfil, 60),
    eje: clean(body.eje, 80),
  };
  const modo = clean(body.tipo, 20); // general | vip | cortesia
  const cortesia = clean(body.cortesia, 40).toUpperCase().replace(/\s/g, "");

  const miss: string[] = [];
  if (!d.nombre) miss.push("nombres");
  if (!d.apellido) miss.push("apellidos");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.email)) miss.push("un correo válido");
  if (d.telefono.replace(/\D/g, "").length < 7) miss.push("un celular válido");
  if (!d.documento) miss.push("documento");
  if (!d.municipio) miss.push("municipio");
  if (!EVENT.perfiles.includes(d.perfil)) miss.push("perfil");
  if (!EVENT.ejes.includes(d.eje)) miss.push("eje de interés");
  if (!["general", "vip", "cortesia"].includes(modo)) miss.push("tipo de entrada");
  if (modo === "cortesia" && !cortesia) miss.push("código de cortesía");
  if (miss.length) return NextResponse.json({ error: `Revisa: ${miss.join(", ")}.` }, { status: 422 });
  if (body.consent !== true)
    return NextResponse.json({ error: "Para inscribirte debes autorizar el tratamiento de datos." }, { status: 422 });

  const supa = db();

  // ¿Ya inscrito con este correo?
  const { data: existing } = await supa.from("registrations").select("*").eq("email", d.email).maybeSingle<Registration>();
  if (existing && existing.pago_estado !== "pendiente" && existing.pago_estado !== "rechazado") {
    await trySend(existing);
    return NextResponse.json({ ok: true, existing: true, registration: publicView(existing) });
  }

  // Cortesía: reclamar un uso del código.
  let tipo: Tipo = modo === "vip" ? "vip" : "general";
  if (modo === "cortesia") {
    const { data: claimed, error } = await supa.rpc("claim_courtesy", { p_code: cortesia });
    if (error) return fail(error);
    if (!claimed) return NextResponse.json({ error: "Ese código de cortesía no es válido o ya se usó." }, { status: 422 });
    tipo = claimed as Tipo;
  }

  // Cupos: confirmados + reservas recientes sin pagar.
  if (modo !== "cortesia") {
    const cutoff = new Date(Date.now() - HOLD_MINUTES * 60000).toISOString();
    const { data: held, error } = await supa.from("registrations").select("tipo")
      .or(`pago_estado.in.(aprobado,cortesia),and(pago_estado.eq.pendiente,created_at.gt.${cutoff})`)
      .neq("email", d.email);
    if (error) return fail(error);
    const total = held.length;
    const vip = held.filter((r) => r.tipo === "vip").length;
    if (total >= EVENT.capacity.total) return NextResponse.json({ error: "Las entradas están agotadas." }, { status: 409 });
    if (tipo === "vip" && vip >= EVENT.capacity.vip)
      return NextResponse.json({ error: "Las entradas VIP están agotadas. Puedes elegir General." }, { status: 409 });
  }

  const price = modo === "cortesia" ? { amount: 0, label: "Cortesía" } : priceFor(tipo);
  const fields = {
    ...d, tipo, tarifa: price.label, precio: price.amount,
    pago_estado: modo === "cortesia" ? "cortesia" : "pendiente",
    cortesia_code: modo === "cortesia" ? cortesia : null,
    created_at: new Date().toISOString(),
  };

  let reg: Registration | null = null;
  if (existing) {
    // Reserva previa sin pagar: se actualiza con la nueva elección.
    const { data, error } = await supa.from("registrations").update(fields).eq("id", existing.id).select("*").single<Registration>();
    if (error) return fail(error);
    reg = data;
  } else {
    for (let i = 0; i < 4 && !reg; i++) {
      const { data, error } = await supa.from("registrations").insert({ ...fields, code: newCode() }).select("*").single<Registration>();
      if (!error) reg = data;
      else if (error.code !== "23505" || /email/.test(error.message)) {
        if (modo === "cortesia") await supa.rpc("release_courtesy", { p_code: cortesia });
        return fail(error);
      }
    }
  }
  if (!reg) return NextResponse.json({ error: "Intenta de nuevo en un momento." }, { status: 500 });

  // De qué red llegó. Va aparte para que un fallo aquí nunca impida la inscripción.
  const origen = clean(body.origen, 120);
  if (origen) {
    const { error } = await supa.from("registrations").update({ origen }).eq("id", reg.id);
    if (error) console.error("Origen no guardado", reg.code, error);
  }

  if (reg.pago_estado === "cortesia") {
    const sent = await trySend(reg);
    return NextResponse.json({ ok: true, emailSent: sent, registration: publicView(reg) });
  }

  // Pago: referencia nueva por intento y URL del checkout.
  const reference = newReference(reg.code);
  await supa.from("registrations").update({ pago_ref: reference }).eq("id", reg.id);
  try {
    return NextResponse.json({ ok: true, registration: publicView(reg), checkout: checkoutUrl(reg, reference) });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "El pago en línea aún no está disponible. Intenta más tarde." }, { status: 503 });
  }
}

function fail(error: unknown) {
  console.error(error);
  const msg = String((error as { message?: string })?.message || "");
  if (/registrations_email_key/.test(msg))
    return NextResponse.json({ error: "Este correo ya está inscrito. Revisa tu bandeja de entrada." }, { status: 409 });
  return NextResponse.json({ error: "No pudimos guardar la inscripción. Intenta de nuevo." }, { status: 500 });
}

async function trySend(r: Registration) {
  try {
    await sendTicket(r);
    await db().from("registrations").update({ email_sent_at: new Date().toISOString() }).eq("id", r.id);
    return true;
  } catch (e) {
    console.error("Correo no enviado", r.code, e);
    return false;
  }
}
