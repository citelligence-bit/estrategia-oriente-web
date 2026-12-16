import { timingSafeEqual } from "crypto";

/** Valida el PIN del personal de ingreso (variable STAFF_PIN). */
export function isStaff(req: Request): boolean {
  const pin = process.env.STAFF_PIN;
  const given = req.headers.get("x-staff-pin") || "";
  if (!pin || pin.length < 6) return false;
  const a = Buffer.from(pin);
  const b = Buffer.from(given);
  return a.length === b.length && timingSafeEqual(a, b);
}
