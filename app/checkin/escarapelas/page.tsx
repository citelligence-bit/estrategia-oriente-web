"use client";

import { useEffect, useState } from "react";
import { usePin } from "@/components/usePin";
import { MARCA_ESCARAPELA } from "@/lib/marca";
import "./print.css";

type Fila = { token: string; nombre: string; apellido: string; organizacion: string; cargo: string; vip: boolean };

// Hojas A4 con cuatro escarapelas de 10 × 14 cm para imprimir y recortar.
export default function ImprimirPage() {
  const { pin, staff } = usePin();
  const [libres, setLibres] = useState(false);
  const [filas, setFilas] = useState<Fila[] | null>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    if (!pin) return;
    setFilas(null);
    staff(`/api/red-staff/etiquetas${libres ? "?libres=1" : ""}`).then((r) => (r.ok ? setFilas(r.j.filas) : setErr(r.j?.error || "No se pudo cargar.")));
  }, [pin, libres, staff]);
  if (pin === undefined) return null;
  const hojas: Fila[][] = [];
  (filas ?? []).forEach((f, i) => { if (i % 4 === 0) hojas.push([]); hojas[hojas.length - 1].push(f); });
  return (
    <div className="imp">
      <div className="imp-bar">
        <a href="/checkin/red">Volver</a>
        <button className="mini-btn" aria-pressed={!libres} onClick={() => setLibres(false)}>Con nombre</button>
        <button className="mini-btn" aria-pressed={libres} onClick={() => setLibres(true)}>En blanco</button>
        <span>{!pin ? "Entra primero con el PIN en /checkin." : err || (filas ? `${filas.length} escarapelas en ${hojas.length} hojas A4` : "Cargando…")}</span>
        <button className="btn btn-primary" disabled={!filas?.length} onClick={() => window.print()}>Imprimir</button>
      </div>
      {hojas.map((h, i) => (
        <div className="hoja" key={i}>{h.map((f) => (
          <article className={`esc${f.vip ? " vip" : ""}`} key={f.token}>
            <header><img src="/logo.png" alt="estrateg.ia Oriente" />{MARCA_ESCARAPELA && <span className="oficial"><img src={MARCA_ESCARAPELA.logo} alt={MARCA_ESCARAPELA.nombre} /></span>}</header>
            <div className="quien">{f.vip && <b className="sello">VIP</b>}{f.nombre ? <><h2>{f.nombre}</h2><h3>{f.apellido}</h3><p>{[f.cargo, f.organizacion].filter(Boolean).join(", ")}</p></> : <div className="linea">Nombre</div>}</div>
            <footer><img src={`/api/red-qr?u=${f.token}`} alt={`QR de contacto ${f.token}`} /><p><strong>Acerca tu celular aquí</strong><br />o escanea el código para conectar.<small>{f.token}</small></p></footer>
          </article>
        ))}</div>
      ))}
    </div>
  );
}
