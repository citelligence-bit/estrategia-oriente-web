import { NextResponse } from "next/server";
import { db, type Registration } from "@/lib/supabase";
import { sendTicket } from "@/lib/email";
import { codeFromReference, verifyEvent, type WompiEvent } from "@/lib/wompi";

export const runtime = "nodejs";

// Wompi > Desarrolladores > URL de eventos: https://TU-DOMINIO/api/pagos/wompi
export async function POST(req: Request) {
  const ev = (await req.json().catch(() => null)) as WompiEvent | null;
  if (!ev || !verifyEvent(ev)) return NextResponse.json({ error: "Firma no válida" }, { status: 401 });
  if (ev.event !== "transaction.updated") return NextResponse.json({ ok: true });

  const tx = ev.data.transaction as {
    id: string; status: string; reference: string; amount_in_cents: number; currency: string; payment_method_type?: string;
  };
  const supa = db();
  const { data: reg } = await supa.from("registrations").select("*")
    .eq("code", codeFromReference(tx.reference)).maybeSingle<Registration>();
  if (!reg) return NextResponse.json({ ok: true, note: "referencia desconocida" });
  if (reg.pago_estado === "aprobado") return NextResponse.json({ ok: true });

  if (tx.status === "APPROVED") {
    if (tx.currency !== "COP" || tx.amount_in_cents !== reg.precio * 100) {
      console.error("Monto no coincide", tx.reference, tx.amount_in_cents, reg.precio);
      return NextResponse.json({ ok: true, note: "monto no coincide" });
    }
    const { data: paid } = await supa.from("registrations")
      .update({ pago_estado: "aprobado", pago_tx: tx.id, pago_metodo: tx.payment_method_type || null, paid_at: new Date().toISOString() })
      .eq("id", reg.id).neq("pago_estado", "aprobado").select("*").maybeSingle<Registration>();
    if (paid) {
      try {
        await sendTicket(paid);
        await supa.from("registrations").update({ email_sent_at: new Date().toISOString() }).eq("id", paid.id);
      } catch (e) {
        console.error("Correo no enviado", paid.code, e);
      }
    }
  } else if (["DECLINED", "VOIDED", "ERROR"].includes(tx.status) && tx.reference === reg.pago_ref) {
    await supa.from("registrations").update({ pago_estado: "rechazado", pago_tx: tx.id }).eq("id", reg.id).eq("pago_estado", "pendiente");
  }
  return NextResponse.json({ ok: true });
}
