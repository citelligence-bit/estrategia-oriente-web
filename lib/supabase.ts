import { createClient, SupabaseClient } from "@supabase/supabase-js";

let client: SupabaseClient | null = null;

/** Cliente con service role: solo se usa en el servidor. */
export function db(): SupabaseClient {
  if (client) return client;
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Faltan SUPABASE_URL o SUPABASE_SERVICE_ROLE_KEY");
  client = createClient(url, key, { auth: { persistSession: false } });
  return client;
}

export type PagoEstado = "pendiente" | "aprobado" | "cortesia" | "rechazado";

export type Registration = {
  id: string;
  code: string;
  nombre: string;
  apellido: string;
  email: string;
  telefono: string;
  documento: string;
  municipio: string;
  organizacion: string | null;
  cargo: string | null;
  perfil: string;
  eje: string;
  tipo: "general" | "vip";
  tarifa: string | null;
  precio: number;
  pago_estado: PagoEstado;
  pago_ref: string | null;
  cortesia_code: string | null;
  created_at: string;
  email_sent_at: string | null;
  checked_in_at: string | null;
};

/** Datos que se pueden mostrar al asistente (sin documento ni teléfono). */
export const publicView = (r: Registration) => ({
  code: r.code, nombre: r.nombre, apellido: r.apellido, email: r.email,
  organizacion: r.organizacion, perfil: r.perfil, eje: r.eje,
  tipo: r.tipo, tarifa: r.tarifa, precio: r.precio, pago_estado: r.pago_estado,
});
export type PublicPass = ReturnType<typeof publicView>;
