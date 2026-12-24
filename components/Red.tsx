"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { MAX_TEMAS, TEMAS } from "@/lib/temas";
import { MARCA_BIENVENIDA, type Marca } from "@/lib/marca";

export async function pedir<T = Record<string, unknown>>(url: string, method = "GET", body?: unknown): Promise<{ status: number; ok: boolean; j: T & { error?: string } }> {
  try {
    const r = await fetch(url, { method, cache: "no-store", headers: body ? { "content-type": "application/json" } : undefined, body: body ? JSON.stringify(body) : undefined });
    return { status: r.status, ok: r.ok, j: await r.json() };
  } catch {
    return { status: 0, ok: false, j: { error: "Sin conexión. Intenta de nuevo." } as T & { error?: string } };
  }
}

export function Marco({ children }: { children: ReactNode }) {
  return (
    <div className="wrap red">
      <a href="/" aria-label="Ir al inicio"><img className="red-logo" src="/logo.png" alt="estrateg.ia Oriente" /></a>
      {children}
    </div>
  );
}

export function LogoMarca({ marca, texto }: { marca: Marca | null; texto: string }) {
  if (!marca) return null;
  return <a className="red-marca" href={marca.url} target="_blank" rel="noreferrer"><span>{texto}</span><img src={marca.logo} alt={marca.nombre} /></a>;
}

export function Entrar({ code = "", alEntrar }: { code?: string; alEntrar: () => void }) {
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    const r = await pedir("/api/red/sesion", "POST", { code: f.get("code"), documento: f.get("documento") });
    setBusy(false);
    if (r.ok) alEntrar(); else setErr(r.j.error || "No pudimos entrar.");
  }
  return (
    <form className="card" onSubmit={enviar}>
      <h2 className="red-h">Entra con tu pase</h2>
      <p className="red-p">Solo se hace una vez en este celular. El código está en el correo donde recibiste tu QR.</p>
      <div className="field"><label htmlFor="red-code">Código de tu pase</label><input id="red-code" name="code" defaultValue={code} placeholder="EIA-XXXX-XXXX" autoCapitalize="characters" autoComplete="off" spellCheck={false} required /></div>
      <div className="field"><label htmlFor="red-doc">Últimos 4 dígitos de tu documento</label><input id="red-doc" name="documento" maxLength={4} autoComplete="off" required /></div>
      <p className="err" role="alert">{err}</p>
      <button className="btn btn-primary" disabled={busy}>{busy ? "Entrando…" : "Entrar"}</button>
    </form>
  );
}

export type DatosPerfil = { activo: boolean; busca: string[]; ofrece: string[]; presentacion: string | null; comparte_telefono: boolean };
export type Persona = { nombre: string; apellido: string; organizacion: string | null; cargo: string | null; eje: string; email: string; telefono: string };

export function PerfilForm({ persona, perfil, alGuardar }: { persona: Persona; perfil: DatosPerfil | null; alGuardar: () => void }) {
  const [busca, setBusca] = useState<string[]>(perfil?.busca ?? []);
  const [ofrece, setOfrece] = useState<string[]>(perfil?.ofrece ?? []);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setErr("");
    const r = await pedir("/api/red/perfil", "PUT", {
      busca, ofrece, presentacion: f.get("presentacion"), comparte_telefono: f.get("tel") === "on",
      activo: perfil ? f.get("activo") === "on" : true, consent: f.get("consent") === "on",
    });
    setBusy(false);
    if (r.ok) alGuardar(); else setErr(r.j.error || "No pudimos guardar tu perfil.");
  }
  const grupo = (titulo: string, lado: "busca" | "ofrece", val: string[], set: (v: string[]) => void) => (
    <fieldset className="field">
      <legend>{titulo} (hasta {MAX_TEMAS})</legend>
      <div className="pick">
        {TEMAS.map((t) => {
          const id = `${lado}-${t.id}`, on = val.includes(t.id);
          return <span key={id}><input type="checkbox" id={id} checked={on} disabled={!on && val.length >= MAX_TEMAS} onChange={() => set(on ? val.filter((x) => x !== t.id) : [...val, t.id])} /><label htmlFor={id}>{t[lado]}</label></span>;
        })}
      </div>
    </fieldset>
  );
  return (
    <form className="card" onSubmit={enviar}>
      {!perfil && <LogoMarca marca={MARCA_BIENVENIDA} texto="Con el apoyo de" />}
      <h2 className="red-h">{perfil ? "Tu perfil" : `Hola, ${persona.nombre}`}</h2>
      <p className="red-p">{perfil ? "Los cambios se ven de inmediato." : "Cuéntanos qué buscas y qué ofreces. Con eso te sugerimos a quién conocer."}</p>
      {grupo("Busco", "busca", busca, setBusca)}
      {grupo("Ofrezco", "ofrece", ofrece, setOfrece)}
      <div className="field"><label htmlFor="red-pres">Preséntate en una frase (opcional)</label><input id="red-pres" name="presentacion" maxLength={160} defaultValue={perfil?.presentacion ?? ""} /></div>
      <label className="consent" htmlFor="red-tel"><input type="checkbox" id="red-tel" name="tel" defaultChecked={perfil?.comparte_telefono ?? false} /><span>Compartir también mi celular ({persona.telefono}) con mis contactos. El correo siempre se comparte.</span></label>
      {perfil
        ? <label className="consent" htmlFor="red-act"><input type="checkbox" id="red-act" name="activo" defaultChecked={perfil.activo} /><span>Mostrar mi perfil a otros asistentes. Si lo apagas, nadie nuevo podrá verte.</span></label>
        : <label className="consent" htmlFor="red-ok"><input type="checkbox" id="red-ok" name="consent" required /><span>Autorizo que otros asistentes con perfil vean mi nombre, organización, cargo, eje, lo que busco y lo que ofrezco; que mi correo se entregue a quienes acepte como contacto; y que se registren mis toques en escarapelas y stands para dar cifras del evento. Es voluntario, no afecta mi entrada, y puedo borrar mi perfil cuando quiera (Ley 1581 de 2012).</span></label>}
      <p className="err" role="alert">{err}</p>
      <button className="btn btn-primary" disabled={busy}>{busy ? "Guardando…" : perfil ? "Guardar cambios" : "Crear mi perfil"}</button>
    </form>
  );
}

export function Motivos({ motivos }: { motivos: string[] }) {
  return motivos.length ? <ul className="red-mot">{motivos.map((m) => <li key={m}>{m}</li>)}</ul> : null;
}
export const sub = (x: { cargo: string | null; organizacion: string | null }) => [x.cargo, x.organizacion].filter(Boolean).join(", ") || "Independiente";
