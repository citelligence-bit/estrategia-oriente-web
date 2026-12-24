"use client";

import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { usePin } from "@/components/usePin";
import { grabarEtiqueta, hayNfc } from "@/lib/nfc";

type Stand = { id: string; nombre: string; url: string | null; toques: number; interesados: number; autorizaron: number };
type Informe = { perfiles: number; escarapelas: { libres: number; entregadas: number }; contactos: number; pendientes: number; cruces: { ejes: string; n: number }[]; stands: Stand[]; sinResumen: number };
type Fila = { token: string; url: string; nombre: string; apellido: string };

export default function RedStaffPage() {
  const { pin, staff } = usePin();
  const [inf, setInf] = useState<Informe | null>(null);
  const [msg, setMsg] = useState("");
  const [cola, setCola] = useState<Fila[]>([]);
  const [i, setI] = useState(0);
  const [nfc, setNfc] = useState(false);
  const [grabando, setGrabando] = useState(false);
  const parar = useRef<AbortController | null>(null);

  const cargar = useCallback(async () => {
    const r = await staff("/api/red-staff/informe");
    if (r.ok) setInf(r.j); else setMsg(r.j?.error || "No se pudo cargar.");
  }, [staff]);
  useEffect(() => { setNfc(hayNfc()); return () => parar.current?.abort(); }, []);
  useEffect(() => { if (pin) cargar(); }, [pin, cargar]);

  async function abrirCola(libres: boolean) {
    const r = await staff(`/api/red-staff/etiquetas${libres ? "?libres=1" : ""}`);
    if (!r.ok) return setMsg(r.j?.error || "");
    setCola(r.j.filas); setI(0);
    setMsg(r.j.filas.length ? "" : "No hay escarapelas en esa lista.");
  }
  async function crear(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const r = await staff("/api/red-staff/etiquetas", "POST", { cantidad: f.get("cantidad"), lote: f.get("lote") });
    if (!r.ok) return setMsg(r.j?.error || "");
    await cargar(); await abrirCola(true);
    setMsg(`Se crearon ${r.j.escarapelas.length} escarapelas en blanco.`);
  }
  async function preparar() {
    const r = await staff("/api/red-staff/etiquetas", "PATCH");
    setMsg(r.ok ? (r.j.nuevas ? `Se asignaron ${r.j.nuevas} escarapelas nuevas.` : "Todos los pases válidos ya tienen escarapela.") : r.j?.error || "");
    if (r.ok) cargar();
  }
  // Graba una tras otra: cada etiqueta que se acerca recibe la siguiente dirección.
  async function grabar() {
    const ac = new AbortController(); parar.current = ac;
    setGrabando(true); setMsg("");
    try {
      for (let k = i; k < cola.length; k++) {
        await grabarEtiqueta(cola[k].url, ac.signal);
        try { navigator.vibrate?.(80); } catch {}
        setI(k + 1);
        await new Promise((r) => setTimeout(r, 1500)); // tiempo para retirar la etiqueta
        if (ac.signal.aborted) break;
      }
    } catch (e) {
      if (!ac.signal.aborted) setMsg(`No se pudo grabar: ${e instanceof Error ? e.message : "error"}. Intenta de nuevo con la misma etiqueta.`);
    }
    setGrabando(false);
  }
  async function crearStand(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    const r = await staff("/api/red-staff/stands", "POST", Object.fromEntries(new FormData(form)));
    if (!r.ok) return setMsg(r.j?.error || "");
    form.reset(); setMsg("Stand creado. Graba su enlace en una etiqueta y ponla en la mesa."); cargar();
  }
  async function lista(s: Stand) {
    const r = await staff(`/api/red-staff/stands?id=${s.id}`);
    if (!r.ok || !r.r) return setMsg(r.j?.error || "");
    const u = URL.createObjectURL(await r.r.blob()), a = document.createElement("a");
    a.href = u; a.download = `interesados-${s.nombre.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.csv`; a.click(); URL.revokeObjectURL(u);
  }
  async function resumenes() {
    if (!inf || !confirm(`Se enviará un correo a cada asistente con contactos o materiales (hasta ${inf.sinResumen}). No se puede deshacer. ¿Continuar?`)) return;
    let desde = "", env = 0, mal = 0;
    do {
      setMsg(`Enviando… ${env} enviados.`);
      const r = await staff(`/api/red-staff/resumen${desde ? `?desde=${desde}` : ""}`, "POST");
      if (!r.ok) return setMsg(`${r.j?.error || "Se detuvo."} Alcanzaron a salir ${env}.`);
      env += r.j.enviados; mal += r.j.fallidos; desde = r.j.siguiente || "";
      // Resend sin plan pago permite 100 correos al día: si una tanda falla, no se insiste.
      if (r.j.fallidos) break;
    } while (desde);
    setMsg(mal ? `${env} enviados. Fallaron ${mal} y el envío se detuvo: revisa el límite diario de Resend y vuelve a intentar.` : `${env} correos enviados.`);
    cargar();
  }

  if (pin === undefined) return null;
  if (!pin) return <div className="wrap red"><div className="card"><h1 className="red-h1">Acceso del equipo</h1><p className="red-p">Entra primero con el PIN en el control de ingreso.</p><a className="btn btn-primary" href="/checkin">Ir al control de ingreso</a></div></div>;
  const f = cola[i];
  return (
    <div className="wrap red red-ancho">
      <a href="/checkin">Volver al control de ingreso</a>
      <h1 className="red-h1">Escarapelas y contactos</h1>
      <p className="red-msg" role="status">{msg}</p>
      {inf && <div className="stats"><div><b>{inf.perfiles}</b><span>Perfiles</span></div><div><b>{inf.contactos}</b><span>Contactos</span></div><div><b>{inf.escarapelas.entregadas}</b><span>Asignadas</span></div></div>}

      <section className="card">
        <h2 className="red-h">Preparar escarapelas</h2>
        <p className="red-p">Asigna una a cada pase válido, imprímelas con nombre y graba su etiqueta. Deja además algunas en blanco para quien llegue sin impresa.</p>
        <div className="after"><button className="btn btn-primary" onClick={preparar}>Asignar a los inscritos</button><a className="btn btn-ghost" href="/checkin/escarapelas">Imprimir</a></div>
        <form onSubmit={crear} style={{ marginTop: "1.4rem" }}>
          <div className="row"><div className="field"><label htmlFor="n">Escarapelas en blanco</label><input id="n" name="cantidad" type="number" min={1} max={500} defaultValue={25} required /></div><div className="field"><label htmlFor="l">Nombre del lote</label><input id="l" name="lote" defaultValue="prueba" /></div></div>
          <button className="btn btn-ghost">Crear en blanco</button>{inf && <span className="red-p"> Disponibles: {inf.escarapelas.libres}</span>}
        </form>
      </section>

      <section className="card">
        <h2 className="red-h">Grabar etiquetas</h2>
        <p className="red-p">{nfc ? "Elige la lista y acerca las etiquetas una por una, en el orden que muestra la pantalla." : "Este navegador no graba etiquetas. Abre esta página en Chrome para Android, o copia cada enlace y grábalo con una aplicación como NFC Tools."}</p>
        <div className="after"><button className="btn btn-ghost" onClick={() => abrirCola(false)}>Con nombre</button><button className="btn btn-ghost" onClick={() => abrirCola(true)}>En blanco</button></div>
        {cola.length > 0 && <div style={{ marginTop: "1.2rem" }}>
          {f ? <><p>Etiqueta {i + 1} de {cola.length}</p><h3 className="red-h">{f.nombre ? `${f.nombre} ${f.apellido}` : `En blanco · ${f.token}`}</h3><p className="red-p" style={{ overflowWrap: "anywhere" }}>{f.url}</p></> : <h3 className="red-h">Lista terminada</h3>}
          <div className="after">
            {f && nfc && (grabando ? <button className="btn btn-primary" onClick={() => { parar.current?.abort(); setGrabando(false); }}>Detener</button> : <button className="btn btn-primary" onClick={grabar}>Empezar a grabar</button>)}
            {f && <button className="mini-btn" onClick={() => navigator.clipboard.writeText(f.url).then(() => setMsg("Enlace copiado."), () => setMsg("No se pudo copiar."))}>Copiar enlace</button>}
            <button className="mini-btn" disabled={grabando || i === 0} onClick={() => setI(i - 1)}>Anterior</button>
            <button className="mini-btn" disabled={grabando || !f} onClick={() => setI(i + 1)}>Siguiente</button>
          </div>
        </div>}
      </section>

      <section className="card">
        <h2 className="red-h">Stands</h2>
        <p className="red-p">La lista descargable incluye solo a quienes autorizaron que esa marca los contacte.</p>
        <ul className="red-lista">{inf?.stands.map((s) => (
          <li key={s.id}><h3>{s.nombre}</h3><p className="red-p">{s.toques} toques · {s.interesados} guardaron el material · {s.autorizaron} autorizaron contacto</p>
            <div className="after"><button className="mini-btn" onClick={() => lista(s)}>Descargar interesados</button>{s.url && <button className="mini-btn" onClick={() => { setCola([{ token: "stand", url: s.url!, nombre: s.nombre, apellido: "" }]); setI(0); setMsg("El enlace del stand está listo en Grabar etiquetas."); }}>Grabar punto de toque</button>}{s.url && <a className="mini-btn" href={`/api/red-qr?u=${encodeURIComponent(s.url.split("/m/")[1])}`} download={`qr-${s.nombre}.png`}>Descargar QR</a>}</div></li>
        ))}</ul>
        <form onSubmit={crearStand} style={{ marginTop: "1rem" }}>
          {([["nombre", "Marca"], ["descripcion", "Descripción corta"], ["material_titulo", "Nombre del material"], ["material_url", "Enlace del material (https://)"], ["logo_url", "Enlace del logo (https://)"]] as const).map(([k, t]) => <div className="field" key={k}><label htmlFor={`s-${k}`}>{t}</label><input id={`s-${k}`} name={k} type={k.endsWith("url") ? "url" : "text"} required={k === "nombre"} /></div>)}
          <button className="btn btn-ghost">Agregar stand</button>
        </form>
      </section>

      <section className="card">
        <h2 className="red-h">Conexiones por eje</h2>
        {inf && !inf.cruces.length && <p className="red-p">Aún no hay contactos aceptados.</p>}
        <ul className="red-lista">{inf?.cruces.map((c) => <li key={c.ejes}><h3>{c.ejes}</h3><p className="red-p">{c.n} {c.n === 1 ? "contacto" : "contactos"}</p></li>)}</ul>
        <h2 className="red-h red-sep">Al terminar el evento</h2>
        <p className="red-p">Envía a cada asistente su lista de contactos y materiales. Faltan por revisar {inf?.sinResumen ?? 0}.</p>
        <button className="btn btn-ghost" onClick={resumenes}>Enviar listas por correo</button>
      </section>
    </div>
  );
}
