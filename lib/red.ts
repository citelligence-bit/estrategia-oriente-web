import { createHmac, randomInt, timingSafeEqual } from "crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { db, type Registration } from "./supabase";

// Red de contactos con escarapela. Está apagada mientras no exista RED_SECRET (mínimo 32 caracteres).
const COOKIE = "eia_red";
const DAYS = 60;
export const CONSENT_VERSION = "2026-12-24";

const secret = () => {
  const s = process.env.RED_SECRET || "";
  return s.length >= 32 ? s : null;
};
export const redActiva = () => secret() !== null;

const firma = (v: string) => createHmac("sha256", secret()!).update(v).digest("base64url");

/** Deja la sesión del asistente en este celular. */
export async function abrirSesion(registrationId: string) {
  const v = `${registrationId}.${Date.now() + DAYS * 864e5}`;
  (await cookies()).set(COOKIE, `${v}.${firma(v)}`, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: DAYS * 86400,
  });
}
export async function cerrarSesion() {
  (await cookies()).delete(COOKIE);
}

/** Inscripción de quien tiene la sesión abierta, o null. */
export async function sesion(): Promise<Registration | null> {
  if (!redActiva()) return null;
  const [id, exp, sig] = ((await cookies()).get(COOKIE)?.value || "").split(".");
  if (!id || !exp || !sig || Number(exp) < Date.now()) return null;
  const a = Buffer.from(sig), b = Buffer.from(firma(`${id}.${exp}`));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  const { data } = await db().from("registrations").select("*").eq("id", id)
    .in("pago_estado", ["aprobado", "cortesia"]).maybeSingle<Registration>();
  return data;
}

export type Perfil = {
  registration_id: string; activo: boolean; busca: string[]; ofrece: string[]; presentacion: string | null;
  comparte_telefono: boolean; consent_at: string; resumen_enviado_at: string | null;
};
export async function perfilDe(id: string): Promise<Perfil | null> {
  const { data, error } = await db().from("red_perfiles").select("*").eq("registration_id", id).maybeSingle<Perfil>();
  if (error) throw error;
  return data;
}

// Tokens de escarapela: 10 caracteres sin 0/O ni 1/I/L.
const ALFABETO = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
export const nuevoToken = () => Array.from({ length: 10 }, () => ALFABETO[randomInt(ALFABETO.length)]).join("");
/** Acepta el token solo o la dirección completa que guarda la escarapela. */
export function leerToken(raw: unknown): string | null {
  const s = String(raw ?? "").trim();
  const t = (s.match(/\/m\/([A-Za-z0-9]+)/)?.[1] ?? s).toUpperCase();
  return /^[2-9A-HJKMNP-Z]{10}$/.test(t) ? t : null;
}
export const sitio = () => (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
export const enlaceEtiqueta = (token: string) => `${sitio()}/m/${token}`;

export const json = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { "cache-control": "no-store" } });
export const apagada = () => json({ error: "La red de contactos aún no está disponible." }, 404);
export const sinSesion = () => json({ error: "Abre tu pase en este celular para continuar." }, 401);

/** Ejecuta la ruta y convierte cualquier falla de base de datos en un mensaje claro. */
export async function seguro(fn: () => Promise<Response>): Promise<Response> {
  if (!redActiva()) return apagada();
  try {
    return await fn();
  } catch (e) {
    console.error(e);
    return json({ error: "Algo falló de nuestro lado. Intenta de nuevo." }, 500);
  }
}

export type Contacto = {
  id: string; nombre: string; organizacion: string | null; cargo: string | null; email: string; telefono: string | null; motivos: string[];
};
