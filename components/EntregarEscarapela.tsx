"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { hayNfc, leerEtiqueta } from "@/lib/nfc";

export const esEscarapela = (s: string) => /\/m\/[A-Za-z0-9]{10}\b/.test(s);

/** Une una escarapela en blanco con el pase recién validado: por NFC, con la cámara o escribiendo su código. */
export default function EntregarEscarapela({ pin, code, nombre, leida }: { pin: string; code: string; nombre: string; leida: { v: string; n: number } }) {
  const [tiene, setTiene] = useState<boolean | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  const [leyendo, setLeyendo] = useState(false);
  const [nfc, setNfc] = useState(false);
  const desde = useRef(leida.n); // ignora lecturas anteriores a este pase
  const abort = useRef<AbortController | null>(null);

  useEffect(() => {
    setNfc(hayNfc());
    fetch(`/api/red-staff/etiquetas?code=${code}`, { headers: { "x-staff-pin": pin }, cache: "no-store" })
      .then((r) => r.json()).then((j) => setTiene(!!j.tiene)).catch(() => {});
    return () => abort.current?.abort();
  }, [code, pin]);

  const asignar = useCallback(async (etiqueta: string) => {
    try {
      const r = await fetch("/api/red-staff/etiquetas", { method: "PUT", headers: { "content-type": "application/json", "x-staff-pin": pin }, body: JSON.stringify({ etiqueta, code }) });
      const j = await r.json();
      if (r.ok) setTiene(true);
      setMsg(r.ok ? { ok: true, t: j.reemplazo ? "Lista. La escarapela anterior quedó anulada." : "Escarapela lista para entregar." } : { ok: false, t: j.error });
    } catch {
      setMsg({ ok: false, t: "Sin conexión. Intenta de nuevo." });
    }
  }, [code, pin]);

  useEffect(() => {
    if (leida.n > desde.current) { desde.current = leida.n; asignar(leida.v); }
  }, [leida, asignar]);

  async function leer() {
    abort.current = new AbortController();
    setLeyendo(true); setMsg(null);
    try { await asignar(await leerEtiqueta(abort.current.signal)); }
    catch (e) { setMsg({ ok: false, t: e instanceof Error ? e.message : "No se pudo leer." }); }
    abort.current.abort();
    setLeyendo(false);
  }

  return (
    <section style={{ borderTop: "1px solid var(--line-strong)", marginTop: "1.2rem", paddingTop: "1.2rem" }}>
      <h3>Escarapela de {nombre}</h3>
      <p style={{ color: "var(--muted)", margin: ".3rem 0 .8rem" }}>
        {tiene ? "Ya tiene una asignada. Entrégasela; usa una en blanco solo si se perdió o está dañada." : "Aún no tiene. Toma una en blanco y léela con NFC, con la cámara o escribe su código."}
      </p>
      {nfc && <button type="button" className="btn btn-ghost" onClick={leer} disabled={leyendo} style={{ marginBottom: ".8rem" }}>{leyendo ? "Acerca la escarapela al celular…" : "Leer escarapela en blanco"}</button>}
      <form className="scan-row" autoComplete="off" onSubmit={(e) => { e.preventDefault(); asignar(String(new FormData(e.currentTarget).get("tag") || "")); }}>
        <div className="field" style={{ flex: 1, margin: 0 }}><label htmlFor="tag-in" className="sr">Código de la escarapela en blanco</label><input id="tag-in" name="tag" placeholder="Código de la escarapela" spellCheck={false} /></div>
        <button className="btn btn-ghost" type="submit">Asignar</button>
      </form>
      {msg && <p role="status" style={{ marginTop: ".8rem", color: msg.ok ? "var(--ok)" : "var(--bad)" }}>{msg.t}</p>}
    </section>
  );
}
