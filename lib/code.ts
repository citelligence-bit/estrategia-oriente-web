import { randomInt } from "crypto";

// Sin 0/O, 1/I/L para que se pueda dictar y leer sin errores.
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const QR_PREFIX = "ESTRATEGIA-ORIENTE:";

export function newCode(): string {
  let s = "";
  for (let i = 0; i < 8; i++) s += ALPHABET[randomInt(ALPHABET.length)];
  return `EIA-${s.slice(0, 4)}-${s.slice(4)}`;
}

/** Acepta el contenido del QR, el código con o sin guiones, en minúsculas. */
export function normalizeCode(raw: string): string | null {
  let s = String(raw || "").trim().toUpperCase();
  if (s.startsWith(QR_PREFIX)) s = s.slice(QR_PREFIX.length);
  const m = s.replace(/[^A-Z0-9]/g, "");
  if (!/^EIA[A-Z0-9]{8}$/.test(m)) return null;
  return `EIA-${m.slice(3, 7)}-${m.slice(7)}`;
}
