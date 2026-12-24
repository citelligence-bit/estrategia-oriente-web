"use client";

import { useCallback, useEffect, useState } from "react";
import { Entrar, LogoMarca, Marco, Motivos, pedir, PerfilForm, sub, type DatosPerfil, type Persona } from "@/components/Red";
import { MARCA_CONTACTOS } from "@/lib/marca";

type Tarjeta = { nombre: string; organizacion: string | null; cargo: string | null; puntos: number; motivos: string[] };
type Contacto = { id: string; nombre: string; organizacion: string | null; cargo: string | null; email: string; telefono: string | null; motivos: string[] };
type Datos = {
  persona: Persona; perfil: DatosPerfil | null; contactos: Contacto[]; sugerencias: Tarjeta[]; solicitudes: (Tarjeta & { id: string })[];
  materiales: { stand: string; titulo: string | null; url: string | null; comparte: boolean }[]; enEspera: number; escarapela: boolean;
};
type Vista = "conocer" | "contactos" | "perfil";

export default function RedPage() {
  const [d, setD] = useState<Datos | null>(null);
  const [estado, setEstado] = useState<"cargando" | "entrar" | "listo" | "error">("cargando");
  const [msg, setMsg] = useState("");
  const [vista, setVista] = useState<Vista>("conocer");
  const [code, setCode] = useState("");

  const cargar = useCallback(async () => {
    const r = await pedir<Datos>("/api/red/perfil");
    if (r.status === 401) return setEstado("entrar");
    if (!r.ok) { setMsg(r.j.error || ""); setEstado((e) => (e === "listo" ? e : "error")); return; }
    setMsg(""); setD(r.j); setEstado("listo");
  }, []);

  useEffect(() => {
    setCode(new URLSearchParams(location.search).get("pase") || "");
    cargar();
    // Trae solicitudes nuevas mientras la pantalla está abierta.
    const t = setInterval(() => { if (document.visibilityState === "visible") cargar(); }, 15000);
    return () => clearInterval(t);
  }, [cargar]);

  async function responder(id: string, aceptar: boolean) {
    const r = await pedir("/api/red/conexiones", "POST", { id, aceptar });
    setMsg(r.ok ? "" : r.j.error || "");
    await cargar();
    if (r.ok && aceptar) setVista("contactos");
  }
  async function correo() {
    setMsg("Enviando…");
    const r = await pedir<{ email: string }>("/api/red/resumen", "POST");
    setMsg(r.ok ? `Enviamos la lista a ${r.j.email}.` : r.j.error || "");
  }

  if (estado === "cargando") return <Marco><p className="lead">Cargando…</p></Marco>;
  if (estado === "error") return <Marco><div className="card"><p role="alert">{msg}</p></div></Marco>;
  if (estado === "entrar" || !d) return <Marco><Entrar key={code} code={code} alEntrar={cargar} /></Marco>;
  if (!d.perfil) return <Marco><PerfilForm persona={d.persona} perfil={null} alGuardar={() => {
    const m = /^\/m\/[A-Z0-9]+$/i.exec(new URLSearchParams(location.search).get("volver") || "");
    if (m) location.href = m[0]; else cargar();
  }} /></Marco>;

  return (
    <Marco>
      <nav className="red-tabs" aria-label="Secciones">
        {([["conocer", "Para conocer"], ["contactos", `Contactos (${d.contactos.length})`], ["perfil", "Mi perfil"]] as [Vista, string][]).map(([v, t]) => (
          <button key={v} aria-current={vista === v ? "page" : undefined} onClick={() => { setVista(v); setMsg(""); }}>{t}</button>
        ))}
      </nav>
      <p className="red-msg" role="status">{msg}</p>

      {d.solicitudes.map((s) => (
        <section className="card red-sol" key={s.id}>
          <h2 className="red-h">{s.nombre} quiere intercambiar contacto</h2>
          <p className="red-p">{sub(s)}</p>
          <Motivos motivos={s.motivos} />
          <div className="after"><button className="btn btn-primary" onClick={() => responder(s.id, true)}>Aceptar</button><button className="btn btn-ghost" onClick={() => responder(s.id, false)}>Ahora no</button></div>
        </section>
      ))}

      {vista === "conocer" && (
        <section className="card">
          <LogoMarca marca={MARCA_CONTACTOS} texto="Conexiones con el apoyo de" />
          <h2 className="red-h">Para conocer</h2>
          <p className="red-p">{d.perfil.activo ? "Búscalas en el evento y acerca tu celular a su escarapela." : "Tu perfil está en pausa: nadie nuevo puede verte."}</p>
          {!d.sugerencias.length && <p>Aún no hay personas afines a tu perfil. Vuelve más tarde: la lista cambia a medida que otros se suman.</p>}
          <ul className="red-lista">{d.sugerencias.map((s, i) => (
            <li key={i}><h3>{s.nombre}</h3><p className="red-p">{sub(s)}</p><Motivos motivos={s.motivos} /></li>
          ))}</ul>
        </section>
      )}

      {vista === "contactos" && (
        <section className="card">
          <LogoMarca marca={MARCA_CONTACTOS} texto="Conexiones con el apoyo de" />
          <h2 className="red-h">Tus contactos</h2>
          {d.enEspera > 0 && <p className="red-p">{d.enEspera === 1 ? "1 solicitud espera respuesta." : `${d.enEspera} solicitudes esperan respuesta.`}</p>}
          {!d.contactos.length && <p>Aún no tienes contactos. Acerca tu celular a la escarapela de alguien para empezar.</p>}
          <ul className="red-lista">{d.contactos.map((c) => (
            <li key={c.id}>
              <h3>{c.nombre}</h3><p className="red-p">{sub(c)}</p>
              <p><a href={`mailto:${c.email}`}>{c.email}</a>{c.telefono && <><br /><a href={`tel:${c.telefono.replace(/[^\d+]/g, "")}`}>{c.telefono}</a></>}</p>
              <Motivos motivos={c.motivos} />
              <div className="after">
                <a className="mini-btn" href={`/api/red/contactos.vcf?id=${c.id}`}>Guardar en mi celular</a>
                <button className="mini-btn" onClick={async () => { if (confirm(`¿Quitar a ${c.nombre}? También dejará de ver tus datos.`)) { await pedir(`/api/red/conexiones?id=${c.id}`, "DELETE"); cargar(); } }}>Quitar</button>
              </div>
            </li>
          ))}</ul>
          {d.materiales.length > 0 && <><h2 className="red-h red-sep">Materiales</h2><ul className="red-lista">{d.materiales.map((m) => (
            <li key={m.stand}><h3>{m.stand}</h3>{m.url ? <p><a href={m.url} target="_blank" rel="noreferrer">{m.titulo || "Abrir material"}</a></p> : <p className="red-p">{m.titulo || "Sin material todavía"}</p>}
              <p className="red-p">{m.comparte ? "Compartes tu contacto con esta marca." : "Esta marca no recibe tus datos."}</p></li>
          ))}</ul></>}
          {(d.contactos.length > 0 || d.materiales.length > 0) && <div className="after"><button className="btn btn-primary" onClick={correo}>Enviarme la lista por correo</button></div>}
        </section>
      )}

      {vista === "perfil" && <>
        <PerfilForm persona={d.persona} perfil={d.perfil} alGuardar={() => { setMsg("Perfil guardado."); cargar(); }} />
        <div className="after">
          <button className="mini-btn" onClick={async () => { await pedir("/api/red/sesion", "DELETE"); location.reload(); }}>Salir en este celular</button>
          <button className="mini-btn" onClick={async () => {
            if (!confirm("Se borrarán tu perfil, tus contactos y tus materiales. Tu entrada sigue siendo válida. ¿Continuar?")) return;
            const r = await pedir("/api/red/perfil", "DELETE");
            if (r.ok) location.reload(); else setMsg(r.j.error || "");
          }}>Borrar mi perfil y mis datos</button>
        </div>
      </>}
    </Marco>
  );
}
