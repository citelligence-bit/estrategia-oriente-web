"use client";

import { use, useCallback, useEffect, useState } from "react";
import { Entrar, LogoMarca, Marco, Motivos, pedir, sub } from "@/components/Red";
import { MARCA_CONTACTOS } from "@/lib/marca";

type Vista =
  | { tipo: "desconocida" | "libre" | "entrar" | "propia" | "sin_perfil" | "pausa" }
  | { tipo: "stand"; nombre: string; descripcion: string | null; logo: string | null; material_titulo: string | null; material_url: string | null; comparte: boolean | null }
  | { tipo: "persona"; estado: "nueva" | "pendiente" | "te_pidio" | "aceptada"; nombre: string; organizacion: string | null; cargo: string | null; eje: string;
      presentacion: string | null; busca: string[]; ofrece: string[]; motivos: string[]; contacto: { id: string; email: string; telefono: string | null } | null };

const AVISO: Record<string, [string, string]> = {
  desconocida: ["Esta escarapela no está activa", "Puede que la hayan reemplazado. Pídele a la persona que te muestre la nueva."],
  libre: ["Escarapela sin asignar", "Entrégala en la mesa de registro para unirla a un pase."],
  pausa: ["Perfil no disponible", "Esta persona no está compartiendo su perfil en este momento."],
};

// Lo que se abre al acercar el celular a una escarapela o al punto de toque de un stand.
export default function TocarPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = use(params);
  const api = `/api/red/m/${encodeURIComponent(token)}`;
  const [v, setV] = useState<Vista | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const cargar = useCallback(async () => {
    const r = await pedir<Vista & { error?: string }>(api);
    if (r.j.tipo === "propia") return location.replace("/red");
    if (r.j.tipo === "sin_perfil") return location.replace(`/red?volver=${encodeURIComponent(`/m/${token}`)}`);
    const fallo = r.j.error;
    if (r.j.tipo) { setV(r.j); setErr(""); } else setErr(fallo || "No pudimos leer la escarapela.");
  }, [api, token]);
  useEffect(() => { cargar(); }, [cargar]);
  // Mientras espera respuesta, revisa si la otra persona ya aceptó.
  const espera = v?.tipo === "persona" && v.estado === "pendiente";
  useEffect(() => {
    if (!espera) return;
    const t = setInterval(cargar, 6000);
    return () => clearInterval(t);
  }, [espera, cargar]);

  async function enviar(body: unknown = {}) {
    setBusy(true); setErr("");
    const r = await pedir(api, "POST", body);
    if (r.ok) await cargar(); else setErr(r.j.error || "No se pudo completar.");
    setBusy(false);
  }

  if (!v) return <Marco>{err ? <div className="card"><p role="alert">{err}</p><div className="after"><button className="btn btn-ghost" onClick={cargar}>Reintentar</button></div></div> : <p className="lead">Leyendo…</p>}</Marco>;
  if (v.tipo === "entrar") return <Marco><Entrar alEntrar={cargar} /></Marco>;
  if (v.tipo === "stand")
    return (
      <Marco>
        <section className="card">
          {v.logo && <img className="red-slogo" src={v.logo} alt={v.nombre} />}
          <h1 className="red-h1">{v.nombre}</h1>
          {v.descripcion && <p className="red-p">{v.descripcion}</p>}
          {v.comparte === null ? <>
            <p>¿Quieres que {v.nombre} te contacte? Si aceptas, recibirá tu nombre, organización, cargo y correo. El material lo recibes en ambos casos.</p>
            <div className="after"><button className="btn btn-primary" disabled={busy} onClick={() => enviar({ comparte: true })}>Sí, que me contacten</button><button className="btn btn-ghost" disabled={busy} onClick={() => enviar({ comparte: false })}>Solo el material</button></div>
          </> : <>
            <p>{v.comparte ? `${v.nombre} recibirá tu contacto.` : `${v.nombre} no recibirá tus datos.`} El material quedó guardado en tu lista.</p>
            <div className="after">
              {v.material_url && <a className="btn btn-primary" href={v.material_url} target="_blank" rel="noreferrer">{v.material_titulo || "Abrir material"}</a>}
              <button className="btn btn-ghost" disabled={busy} onClick={() => enviar({ comparte: !v.comparte })}>{v.comparte ? "Dejar de compartir" : "Compartir mi contacto"}</button>
            </div>
          </>}
          <p className="err" role="alert">{err}</p>
        </section>
        <a className="red-link" href="/red">Ver mi lista</a>
      </Marco>
    );
  if (v.tipo === "persona")
    return (
      <Marco>
        <section className="card">
          <LogoMarca marca={MARCA_CONTACTOS} texto="Conexiones con el apoyo de" />
          <h1 className="red-h1">{v.nombre}</h1>
          <p className="red-p">{sub(v)} · {v.eje}</p>
          {v.presentacion && <p>{v.presentacion}</p>}
          <Motivos motivos={v.motivos} />
          <dl className="red-dl"><div><dt>Busca</dt><dd>{v.busca.join(", ")}</dd></div><div><dt>Ofrece</dt><dd>{v.ofrece.join(", ")}</dd></div></dl>
          {v.estado === "nueva" && <button className="btn btn-primary" disabled={busy} onClick={() => enviar()}>Intercambiar contacto</button>}
          {v.estado === "te_pidio" && <button className="btn btn-primary" disabled={busy} onClick={() => enviar()}>Aceptar intercambio</button>}
          {v.estado === "pendiente" && <p className="red-ok" role="status">Solicitud enviada. Pídele que abra sus contactos o que acerque su celular a tu escarapela para aceptar.</p>}
          {v.estado === "aceptada" && v.contacto && <>
            <p className="red-ok" role="status">Ya son contactos.</p>
            <p><a href={`mailto:${v.contacto.email}`}>{v.contacto.email}</a>{v.contacto.telefono && <><br /><a href={`tel:${v.contacto.telefono.replace(/[^\d+]/g, "")}`}>{v.contacto.telefono}</a></>}</p>
            <div className="after"><a className="btn btn-primary" href={`/api/red/contactos.vcf?id=${v.contacto.id}`}>Guardar en mi celular</a></div>
          </>}
          <p className="err" role="alert">{err}</p>
        </section>
        <a className="red-link" href="/red">Ver mis contactos</a>
      </Marco>
    );
  const [t, p] = AVISO[v.tipo] ?? AVISO.desconocida;
  return <Marco><div className="card"><h1 className="red-h1">{t}</h1><p className="red-p">{p}</p></div><a className="red-link" href="/red">Ver mis contactos</a></Marco>;
}
