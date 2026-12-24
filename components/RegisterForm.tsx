"use client";

import { useEffect, useState, type FormEvent } from "react";
import { EVENT, fmtCOP, priceFor } from "@/lib/event";
import type { PublicPass } from "@/lib/supabase";
import Ticket from "./Ticket";

type Pass = PublicPass;
type Modo = "general" | "vip" | "cortesia";

const EJE_LABEL: Record<string, string> = {
  "Turismo inteligente": "Turismo",
  "Aeropuerto y zona franca": "Aeropuerto y zona franca",
  "Salud y bienestar": "Salud y bienestar",
  "Educación y talento": "Educación y talento",
};
const MUNICIPIOS = ["Rionegro", "Marinilla", "El Carmen de Viboral", "La Ceja", "El Retiro", "Guarne", "El Santuario", "La Unión", "Medellín"];

// Red o campaña del enlace con el que llegó la persona (?utm_source=instagram&utm_campaign=preventa).
const ORIGEN_KEY = "eia-origen";
function saveOrigen() {
  const q = new URLSearchParams(window.location.search);
  const origen = [q.get("utm_source"), q.get("utm_campaign")].filter(Boolean).join(" / ").toLowerCase();
  if (!origen) return;
  try { sessionStorage.setItem(ORIGEN_KEY, origen); } catch { /* navegador sin almacenamiento */ }
}
function readOrigen() {
  try { return sessionStorage.getItem(ORIGEN_KEY) || ""; } catch { return ""; }
}

export default function RegisterForm() {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [pass, setPass] = useState<Pass | null>(null);
  const [note, setNote] = useState("");
  const [modo, setModo] = useState<Modo>("general");
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    saveOrigen();
    const pick = (e: Event) => {
      const t = (e.target as HTMLElement).closest("[data-pick]") as HTMLElement | null;
      if (t) setModo(t.dataset.pick === "vip" ? "vip" : "general");
    };
    document.addEventListener("click", pick);
    return () => document.removeEventListener("click", pick);
  }, []);
  const price = modo === "cortesia" ? null : priceFor(modo, now ?? undefined);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setErr("");
    const f = new FormData(e.currentTarget);
    const body = Object.fromEntries(
      ["nombre", "apellido", "email", "telefono", "documento", "municipio", "organizacion", "cargo", "perfil", "eje", "website", "tipo", "cortesia"].map((k) => [k, String(f.get(k) || "")]),
    ) as Record<string, unknown>;
    body.consent = f.get("consent") === "on";
    body.origen = readOrigen();
    if (!body.consent) return setErr("Para inscribirte debes autorizar el tratamiento de datos.");
    setBusy(true);
    try {
      const res = await fetch("/api/register", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
      const j = await res.json();
      if (!res.ok) return setErr(j.error || "No pudimos completar la inscripción.");
      if (j.checkout) { window.location.href = j.checkout; return; }
      if (!j.registration) return;
      setPass(j.registration);
      setNote(
        j.existing
          ? `Este correo ya estaba inscrito. Te reenviamos el pase a ${j.registration.email}.`
          : j.emailSent === false
            ? `Tu inscripción quedó registrada. Si el correo no llega a ${j.registration.email} en unos minutos, guarda este pase: también sirve para ingresar.`
            : `Te enviamos este pase a ${j.registration.email}. Revisa también la carpeta de spam o promociones.`,
      );
      document.getElementById("reg-card")?.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch {
      setErr("Sin conexión. Intenta de nuevo en un momento.");
    } finally {
      setBusy(false);
    }
  }

  if (pass) {
    return (
      <div className="card" id="reg-card">
        <div className="success-head">
          <span className="wide">● Inscripción confirmada</span>
          <h3>Tu pase está listo</h3>
          <p className="lead" style={{ fontSize: ".95rem" }}>{note}</p>
        </div>
        <Ticket pass={pass} />
        <div className="after">
          <a className="btn btn-ghost" href={`/api/qr/${pass.code}`} download={`pase-${pass.code}.png`}>Descargar QR</a>
          <button className="btn btn-ghost" type="button" onClick={() => setPass(null)}>Inscribir a otra persona</button>
        </div>
      </div>
    );
  }

  return (
    <div className="card" id="reg-card">
      <form onSubmit={onSubmit} noValidate>
        <fieldset className="field">
          <legend>Tipo de entrada</legend>
          <div className="tpick">
            <input type="radio" name="tipo" id="t-gen" value="general" checked={modo === "general"} onChange={() => setModo("general")} />
            <label htmlFor="t-gen">General<small>{fmtCOP(priceFor("general", now ?? undefined).amount)}{now && priceFor("general", now).label.includes("preventa") ? " preventa" : ""}</small></label>
            <input type="radio" name="tipo" id="t-vip" value="vip" checked={modo === "vip"} onChange={() => setModo("vip")} />
            <label htmlFor="t-vip">VIP<small>$260.000 · 40 cupos</small></label>
            <input type="radio" name="tipo" id="t-cor" value="cortesia" checked={modo === "cortesia"} onChange={() => setModo("cortesia")} />
            <label htmlFor="t-cor">Cortesía<small>Con código de invitación</small></label>
          </div>
        </fieldset>
        {modo === "cortesia" && (
          <div className="field"><label htmlFor="f-cort">Código de cortesía</label><input id="f-cort" name="cortesia" placeholder="CÓDIGO DE INVITACIÓN" spellCheck={false} autoComplete="off" /></div>
        )}
        <div className="row">
          <div className="field"><label htmlFor="f-nombre">Nombres</label><input id="f-nombre" name="nombre" autoComplete="given-name" required placeholder="María Camila" /></div>
          <div className="field"><label htmlFor="f-apellido">Apellidos</label><input id="f-apellido" name="apellido" autoComplete="family-name" required placeholder="Gómez Ríos" /></div>
        </div>
        <div className="row">
          <div className="field"><label htmlFor="f-email">Correo electrónico</label><input id="f-email" name="email" type="email" autoComplete="email" required placeholder="nombre@empresa.co" /></div>
          <div className="field"><label htmlFor="f-tel">Celular</label><input id="f-tel" name="telefono" type="tel" autoComplete="tel" required placeholder="300 123 4567" inputMode="tel" /></div>
        </div>
        <div className="row">
          <div className="field"><label htmlFor="f-doc">Documento de identidad</label><input id="f-doc" name="documento" required placeholder="C.C. 1036…" inputMode="numeric" /></div>
          <div className="field"><label htmlFor="f-mun">Municipio</label><input id="f-mun" name="municipio" list="municipios" required placeholder="Rionegro" /></div>
        </div>
        <datalist id="municipios">{MUNICIPIOS.map((m) => <option key={m} value={m} />)}</datalist>
        <div className="row">
          <div className="field"><label htmlFor="f-org">Organización</label><input id="f-org" name="organizacion" autoComplete="organization" placeholder="Empresa, universidad o entidad" /></div>
          <div className="field"><label htmlFor="f-cargo">Cargo</label><input id="f-cargo" name="cargo" autoComplete="organization-title" placeholder="Gerente, docente, fundador…" /></div>
        </div>
        <div className="field">
          <label htmlFor="f-perfil">Perfil</label>
          <select id="f-perfil" name="perfil" required defaultValue="">
            <option value="">Selecciona tu perfil</option>
            {EVENT.perfiles.map((p) => <option key={p}>{p}</option>)}
          </select>
        </div>
        <fieldset className="field">
          <legend>Eje de mayor interés</legend>
          <div className="pick">
            {EVENT.ejes.map((e, i) => (
              <span key={e}>
                <input type="radio" name="eje" id={`e${i}`} value={e} defaultChecked={i === 0} />
                <label htmlFor={`e${i}`}>{EJE_LABEL[e]}</label>
              </span>
            ))}
          </div>
        </fieldset>
        {/* Campo trampa anti-bots */}
        <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" style={{ position: "absolute", left: "-9999px" }} />
        <label className="consent" htmlFor="f-ok">
          <input type="checkbox" id="f-ok" name="consent" required />
          <span>Autorizo el tratamiento de mis datos personales conforme a la Ley 1581 de 2012 para la gestión de mi inscripción y comunicaciones del evento.</span>
        </label>
        <div className="pay-sum">
          <span>{price ? `Total a pagar · ${price.label}` : "Entrada de cortesía"}</span>
          <b>{price ? fmtCOP(price.amount) : "$0"}</b>
        </div>
        <p className="err" role="alert">{err}</p>
        <div className="form-foot">
          <small>Cupos limitados · Entrada personal e intransferible</small>
          <button className="btn btn-primary" type="submit" disabled={busy}>
            {busy ? "Procesando…" : modo === "cortesia" ? "Generar mi pase" : "Continuar al pago"}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>
          </button>
        </div>
      </form>
    </div>
  );
}
