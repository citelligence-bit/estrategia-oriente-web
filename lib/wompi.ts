import { createHash } from "crypto";
import type { Registration } from "./supabase";

const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** URL del Web Checkout de Wompi para pagar una reserva. */
export function checkoutUrl(r: Registration, reference: string): string {
  const pub = process.env.WOMPI_PUBLIC_KEY;
  const integrity = process.env.WOMPI_INTEGRITY_SECRET;
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  if (!pub || !integrity) throw new Error("Faltan WOMPI_PUBLIC_KEY o WOMPI_INTEGRITY_SECRET");
  const cents = r.precio * 100;
  const signature = sha256(`${reference}${cents}COP${integrity}`);
  const q = new URLSearchParams({
    "public-key": pub,
    currency: "COP",
    "amount-in-cents": String(cents),
    reference,
    "signature:integrity": signature,
    "redirect-url": `${site}/pase/${r.code}`,
    "customer-data:email": r.email,
    "customer-data:full-name": `${r.nombre} ${r.apellido}`.slice(0, 80),
    "customer-data:phone-number": r.telefono.replace(/\D/g, "").slice(-10),
    "customer-data:legal-id": r.documento.replace(/\D/g, ""),
    "customer-data:legal-id-type": "CC",
  });
  return `https://checkout.wompi.co/p/?${q.toString()}`;
}

/** Referencia única por intento de pago: el código del pase + un sufijo. */
export const newReference = (code: string) => `${code}-${Date.now().toString(36).toUpperCase()}`;
export const codeFromReference = (ref: string) => ref.slice(0, 13);

type WompiEvent = {
  event: string;
  data: { transaction: Record<string, unknown> };
  signature: { properties: string[]; checksum: string };
  timestamp: number;
};

/** Verifica la firma del evento con el secreto de eventos de Wompi. */
export function verifyEvent(ev: WompiEvent): boolean {
  const secret = process.env.WOMPI_EVENTS_SECRET;
  if (!secret || !ev?.signature?.properties || !ev.signature.checksum) return false;
  const values = ev.signature.properties.map((path) =>
    path.split(".").reduce<unknown>((o, k) => (o as Record<string, unknown> | undefined)?.[k], ev.data),
  );
  const expected = sha256(values.map(String).join("") + String(ev.timestamp) + secret);
  return expected.toLowerCase() === String(ev.signature.checksum).toLowerCase();
}
export type { WompiEvent };
