"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import jsQR from "jsqr";
import EntregarEscarapela, { esEscarapela } from "@/components/EntregarEscarapela";

type Row = {
  code: string; nombre: string; apellido: string; email: string; documento: string;
  organizacion: string | null; eje: string; created_at: string; checked_in_at: string | null;
  tipo: "general" | "vip"; pago_estado: "pendiente" | "aprobado" | "cortesia" | "rechazado";
};
type Result =
  | { s: "idle" }
  | { s: "ok" | "dup" | "unpaid"; r: Row }
  | { s: "bad"; msg: string };

const PIN_KEY = "eia-staff-pin";
const fmt = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" });

export default function CheckinPage() {
  const [pin, setPin] = useState<string | null>(null);
  const [pinErr, setPinErr] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQ] = useState("");
  const [code, setCode] = useState("");
  const [result, setResult] = useState<Result>({ s: "idle" });
  const [red, setRed] = useState(false);
  const [tag, setTag] = useState<{ v: string; n: number }>({ v: "", n: 0 });
  const [cam, setCam] = useState(false);
  const [camErr, setCamErr] = useState("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const lastScan = useRef<{ v: string; t: number }>({ v: "", t: 0 });
  const busy = useRef(false);

  useEffect(() => {
    try { const p = sessionStorage.getItem(PIN_KEY); if (p) setPin(p); } catch {}
  }, []);

  const load = useCallback(async (p: string) => {
    const res = await fetch("/api/attendees", { headers: { "x-staff-pin": p }, cache: "no-store" });
    if (res.status === 401) { setPin(null); setPinErr("PIN incorrecto."); try { sessionStorage.removeItem(PIN_KEY); } catch {} return false; }
    if (res.ok) { const j = await res.json(); setRows(j.rows); setRed(!!j.red); }
    else setPinErr("No se pudo cargar la lista de inscritos. Revisa la configuración del servidor.");
    return res.ok;
  }, []);

  useEffect(() => {
    if (!pin) return;
    load(pin);
    const t = setInterval(() => load(pin), 15000);
    return () => clearInterval(t);
  }, [pin, load]);

  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const p = String(new FormData(e.currentTarget).get("pin") || "");
    setPinErr("");
    if (await load(p)) { setPin(p); try { sessionStorage.setItem(PIN_KEY, p); } catch {} }
  }

  const validate = useCallback(async (raw: string) => {
    if (!pin || busy.current || !raw.trim()) return;
    busy.current = true;
    try {
      const res = await fetch("/api/checkin", {
        method: "POST",
        headers: { "content-type": "application/json", "x-staff-pin": pin },
        body: JSON.stringify({ code: raw, station: "entrada" }),
      });
      const j = await res.json();
      if (j.status === "ok") { setResult({ s: "ok", r: j.registration }); feedback(true); load(pin); }
      else if (j.status === "duplicate") { setResult({ s: "dup", r: j.registration }); feedback(false); }
      else if (j.status === "unpaid") { setResult({ s: "unpaid", r: j.registration }); feedback(false); }
      else setResult({ s: "bad", msg: j.message || j.error || "Este código no existe. Verifica el documento del asistente en la lista." });
      if (!["ok", "duplicate", "unpaid"].includes(j.status)) feedback(false);
    } catch {
      setResult({ s: "bad", msg: "Sin conexión. Intenta de nuevo." });
    } finally {
      busy.current = false;
    }
  }, [pin, load]);

  // Cámara + lectura continua de QR
  useEffect(() => {
    if (!cam) return;
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play();
        const tick = () => {
          if (stopped) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA && ctx) {
            const w = 640, h = Math.round((v.videoHeight / v.videoWidth) * 640) || 480;
            canvas.width = w; canvas.height = h;
            ctx.drawImage(v, 0, 0, w, h);
            const hit = jsQR(ctx.getImageData(0, 0, w, h).data, w, h, { inversionAttempts: "dontInvert" });
            const now = Date.now();
            if (hit && (hit.data !== lastScan.current.v || now - lastScan.current.t > 4000)) {
              lastScan.current = { v: hit.data, t: now };
              // El QR de una escarapela se entrega al último pase validado; no se valida como pase.
              if (esEscarapela(hit.data)) setTag((t) => ({ v: hit.data, n: t.n + 1 }));
              else {
                setCode(hit.data.replace(/^ESTRATEGIA-ORIENTE:/, ""));
                validate(hit.data);
              }
            }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setCamErr("No se pudo abrir la cámara. Revisa los permisos del navegador o escribe el código.");
        setCam(false);
      }
    })();
    return () => { stopped = true; cancelAnimationFrame(raf); stream?.getTracks().forEach((t) => t.stop()); };
  }, [cam, validate]);

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? rows.filter((r) => [r.code, r.nombre, r.apellido, r.email, r.documento, r.organizacion].join(" ").toLowerCase().includes(s)) : rows;
  }, [rows, q]);
  const valid = rows.filter((r) => r.pago_estado === "aprobado" || r.pago_estado === "cortesia");
  const inn = valid.filter((r) => r.checked_in_at).length;
  const vipCount = valid.filter((r) => r.tipo === "vip").length;

  async function exportCsv() {
    if (!pin) return;
    const res = await fetch("/api/attendees?format=csv", { headers: { "x-staff-pin": pin } });
    const url = URL.createObjectURL(await res.blob());
    const a = document.createElement("a");
    a.href = url; a.download = "inscritos-estrategia-oriente.csv"; a.click();
    URL.revokeObjectURL(url);
  }

  if (!pin) {
    return (
      <div className="wrap">
        <form className="card pin-card" onSubmit={login}>
          <img src="/logo.png" alt="estrateg.ia Oriente" style={{ width: 200, marginBottom: "1.4rem" }} />
          <h3 style={{ marginBottom: ".4rem" }}>Control de ingreso</h3>
          <p style={{ color: "var(--muted)", fontSize: ".9rem", marginBottom: "1rem" }}>Acceso solo para el personal del evento.</p>
          <div className="field"><label htmlFor="pin">PIN del staff</label><input id="pin" name="pin" type="password" autoComplete="current-password" required /></div>
          <p className="err" role="alert">{pinErr}</p>
          <button className="btn btn-primary" type="submit">Entrar</button>
        </form>
      </div>
    );
  }

  return (
    <div>
      <div className="staff-head">
        <div className="wrap">
          <img src="/logo.png" alt="estrateg.ia Oriente" />
          <div style={{ display: "flex", gap: ".6rem", alignItems: "center" }}>
            <span className="wide">Control de ingreso</span>
            {red && <a className="mini-btn" href="/checkin/red" style={{ textDecoration: "none" }}>Escarapelas y contactos</a>}
            <button className="mini-btn" onClick={exportCsv}>Exportar CSV</button>
            <button className="mini-btn" onClick={() => { setPin(null); try { sessionStorage.removeItem(PIN_KEY); } catch {} }}>Salir</button>
          </div>
        </div>
      </div>
      <div className="wrap staff-main">
        <div>
          <div className="stats">
            <div><b>{valid.length}</b><span>Pases válidos · {vipCount} VIP</span></div>
            <div><b>{inn}</b><span>Ingresaron</span></div>
            <div><b>{valid.length - inn}</b><span>Por llegar</span></div>
          </div>
          <div className="card">
            <h3 style={{ marginBottom: ".4rem" }}>Validar pase</h3>
            <p style={{ color: "var(--muted)", fontSize: ".9rem", marginBottom: "1rem" }}>Escanea el QR del asistente o escribe su código.</p>
            <form className="scan-row" autoComplete="off" onSubmit={(e) => { e.preventDefault(); validate(code); }}>
              <div className="field" style={{ flex: 1, margin: 0 }}>
                <label htmlFor="chk-code" className="sr">Código</label>
                <input id="chk-code" value={code} onChange={(e) => setCode(e.target.value)} placeholder="EIA-XXXX-XXXX" spellCheck={false} />
              </div>
              <button className="btn btn-primary" type="submit">Validar</button>
            </form>
            <button type="button" className="upload" style={{ width: "100%", background: "none" }} onClick={() => { setCamErr(""); setCam((c) => !c); }}>
              {cam ? "Apagar cámara" : "Escanear con la cámara"}
            </button>
            {camErr && <p className="err">{camErr}</p>}
            {cam && <div className="scanner"><video ref={videoRef} playsInline muted /></div>}
            <ResultCard result={result} />
            {red && (result.s === "ok" || result.s === "dup") && <EntregarEscarapela key={result.r.code} pin={pin} code={result.r.code} nombre={result.r.nombre} leida={tag} />}
          </div>
        </div>
        <div>
          <div className="list-tools">
            <div className="field" style={{ flex: 1, margin: 0 }}>
              <label htmlFor="chk-search" className="sr">Buscar</label>
              <input id="chk-search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar por nombre, correo, documento o código" />
            </div>
          </div>
          <div className="tbl-wrap">
            <table className="att">
              <thead><tr><th>Código</th><th>Asistente</th><th>Entrada</th><th>Eje</th><th>Estado</th><th></th></tr></thead>
              <tbody>
                {list.length === 0 && (
                  <tr><td colSpan={6} className="empty">{rows.length ? "Sin resultados para esa búsqueda." : "Aún no hay inscritos."}</td></tr>
                )}
                {list.map((r) => (
                  <tr key={r.code}>
                    <td className="c">{r.code}</td>
                    <td>{r.nombre} {r.apellido}<br /><span style={{ color: "var(--muted)", fontSize: ".78rem" }}>{r.email}</span></td>
                    <td>{r.tipo === "vip" ? <span className="pill vip">VIP</span> : <span className="pill out">General</span>}{r.pago_estado === "cortesia" && <> <span className="pill cort">Cortesía</span></>}</td>
                    <td>{r.eje}</td>
                    <td>{r.pago_estado === "pendiente" || r.pago_estado === "rechazado" ? <span className="pill pend">{r.pago_estado === "rechazado" ? "Pago rechazado" : "Pago pendiente"}</span> : r.checked_in_at ? <span className="pill in">Ingresó {fmt(r.checked_in_at)}</span> : <span className="pill out">Pendiente</span>}</td>
                    <td>{!r.checked_in_at && (r.pago_estado === "aprobado" || r.pago_estado === "cortesia") && <button className="mini-btn" onClick={() => { setCode(r.code); validate(r.code); }}>Marcar ingreso</button>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

function ResultCard({ result }: { result: Result }) {
  if (result.s === "idle")
    return (
      <div className="result" aria-live="polite"><span className="dot">·</span>
        <div><h3>Listo para escanear</h3><p>Verde si el pase es válido, amarillo si ya ingresó, rojo si no existe.</p></div></div>
    );
  if (result.s === "bad")
    return (
      <div className="result" data-s="bad" aria-live="polite"><span className="dot">✕</span>
        <div><h3>Pase no válido</h3><p>{result.msg}</p></div></div>
    );
  const r = result.r;
  if (result.s === "unpaid")
    return (
      <div className="result" data-s="bad" aria-live="polite"><span className="dot">✕</span>
        <div><h3>Pago pendiente</h3><p><b>{r.nombre} {r.apellido}</b> · Doc. {r.documento}<br />Esta reserva {r.tipo === "vip" ? "VIP" : "General"} no tiene pago aprobado. Envíala a taquilla.</p></div></div>
    );
  return (
    <div className="result" data-s={result.s} aria-live="polite">
      <span className="dot">{result.s === "ok" ? "✓" : "!"}</span>
      <div>
        <h3>{result.s === "ok" ? (r.tipo === "vip" ? "Bienvenido · VIP" : "Bienvenido, ingreso registrado") : "Ya ingresó"}</h3>
        <p><b>{r.nombre} {r.apellido}</b> · {r.organizacion || "Independiente"} · Doc. {r.documento}<br />
          {result.s === "dup" && r.checked_in_at ? `Registró ingreso el ${fmt(r.checked_in_at)}.` : `Entrada ${r.tipo === "vip" ? "VIP" : "General"}${r.pago_estado === "cortesia" ? " (cortesía)" : ""} · Eje: ${r.eje}`}
          {result.s === "ok" && r.tipo === "vip" && <><br /><b>Entregar escarapela VIP y guiar a la sala VIP.</b></>}</p>
      </div>
    </div>
  );
}

function feedback(ok: boolean) {
  try { navigator.vibrate?.(ok ? 80 : [60, 60, 60]); } catch {}
  try {
    const ac = new AudioContext();
    const o = ac.createOscillator(); const g = ac.createGain();
    o.frequency.value = ok ? 880 : 220; g.gain.value = 0.08;
    o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + (ok ? 0.12 : 0.3));
  } catch {}
}
