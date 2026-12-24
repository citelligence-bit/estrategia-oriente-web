import { NextResponse } from "next/server";
import { db, type Registration } from "@/lib/supabase";
import { sendTicket } from "@/lib/email";
import { codeFromReference, verifyEvent, type WompiEvent } from "@/lib/wompi";

export const runtime = "nodejs";

// Wompi > Desarrolladores > URL de eventos: https://TU-DOMINIO/api/pagos/wompi
// Wompi solo reintenta el aviso si no recibe un 200. Por eso, si falla la base de
// datos o el correo, se responde 500: así un pago aprobado no se queda sin pase.
export async function POST(req: Request) {
  const ev = (await req.json().catch(() => null)) as WompiEvent | null;
  if (!ev || !verifyEvent(ev)) return NextResponse.json({ error: "Firma no válida" }, { status: 401 });
  if (ev.event !== "transaction.updated") return NextResponse.json({ ok: true });

  const tx = ev.data.transaction as {
    id: string; status: string; reference: string; amount_in_cents: number; currency: string; payment_method_type?: string;
  };
  const supa = db();
  const { data: reg, error: readError } = await supa.from("registrations").select("*")
    .eq("code", codeFromReference(tx.reference)).maybeSingle<Registration>();
  if (readError) return retry("No se pudo leer la inscripción", tx.reference, readError);
  if (!reg) return NextResponse.json({ ok: true, note: "referencia desconocida" });
  if (reg.pago_estado === "aprobado") {
    // Reintento de un pago ya guardado: solo falta el correo si no salió la primera vez.
    if (tx.status === "APPROVED" && !reg.email_sent_at) return deliver(reg);
    return NextResponse.json({ ok: true });
  }

  if (tx.status === "APPROVED") {
    if (tx.currency !== "COP" || tx.amount_in_cents !== reg.precio * 100) {
      console.error("Monto no coincide", tx.reference, tx.amount_in_cents, reg.precio);
      return NextResponse.json({ ok: true, note: "monto no coincide" });
    }
    const { data: paid, error } = await supa.from("registrations")
      .update({ pago_estado: "aprobado", pago_tx: tx.id, pago_metodo: tx.payment_method_type || null, paid_at: new Date().toISOString() })
      .eq("id", reg.id).neq("pago_estado", "aprobado").select("*").maybeSingle<Registration>();
    if (error) return retry("No se pudo guardar el pago", tx.reference, error);
    if (paid) return deliver(paid);
  } else if (["DECLINED", "VOIDED", "ERROR"].includes(tx.status) && tx.reference === reg.pago_ref) {
    const { error } = await supa.from("registrations").update({ pago_estado: "rechazado", pago_tx: tx.id }).eq("id", reg.id).eq("pago_estado", "pendiente");
    if (error) return retry("No se pudo guardar el rechazo", tx.reference, error);
  }
  return NextResponse.json({ ok: true });
}

/** Envía el pase. Si el correo falla, pide a Wompi que reintente el aviso. */
async function deliver(reg: Registration) {
  try {
    await sendTicket(reg);
  } catch (e) {
    return retry("Correo no enviado", reg.code, e);
  }
  const { error } = await db().from("registrations").update({ email_sent_at: new Date().toISOString() }).eq("id", reg.id);
  if (error) console.error("No se pudo marcar el correo como enviado", reg.code, error);
  return NextResponse.json({ ok: true });
}

function retry(message: string, ref: string, error: unknown) {
  console.error(message, ref, error);
  return NextResponse.json({ error: message }, { status: 500 });
}
