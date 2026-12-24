"use client";

import { use, useEffect, useState } from "react";
import Ticket from "@/components/Ticket";
import type { PublicPass } from "@/lib/supabase";
import { fmtCOP } from "@/lib/event";

// Página de regreso desde Wompi: espera la confirmación del pago y muestra el pase.
export default function PasePage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = use(params);
  const [pass, setPass] = useState<PublicPass | null>(null);
  const [error, setError] = useState("");
  const [tries, setTries] = useState(0);
  const [red, setRed] = useState(false);

  useEffect(() => {
    let stop = false;
    let n = 0;
    const load = async () => {
      try {
        const res = await fetch(`/api/pase/${encodeURIComponent(code)}`, { cache: "no-store" });
        if (res.status === 404) { setError("No encontramos este pase. Revisa el enlace o escríbenos."); return; }
        const j = await res.json();
        if (stop) return;
        setPass(j.registration);
        setRed(!!j.red);
        n++; setTries(n);
        if (j.registration?.pago_estado === "pendiente" && n < 40) setTimeout(load, 3000);
      } catch {
        if (!stop) setTimeout(load, 5000);
      }
    };
    load();
    return () => { stop = true; };
  }, [code]);

  const st = pass?.pago_estado;
  return (
    <div className="wrap" style={{ paddingBlock: "3rem 5rem", maxWidth: 760 }}>
      <a href="/" aria-label="Volver al inicio"><img src="/logo.png" alt="estrateg.ia Oriente" style={{ width: 200, marginBottom: "2rem" }} /></a>
      <div className="card">
        {error && <p className="err">{error}</p>}
        {!pass && !error && <p className="lead">Consultando tu pase…</p>}
        {pass && (
          <>
            <div className="success-head">
              <span className="wide" style={{ color: st === "aprobado" || st === "cortesia" ? "var(--ok)" : st === "rechazado" ? "var(--bad)" : "var(--warn)" }}>
                ● {st === "aprobado" ? "Pago aprobado" : st === "cortesia" ? "Cortesía confirmada" : st === "rechazado" ? "Pago no aprobado" : "Esperando confirmación del pago"}
              </span>
              <h3>{st === "aprobado" || st === "cortesia" ? "Tu pase está listo" : st === "rechazado" ? "El pago no se completó" : "Estamos confirmando tu pago"}</h3>
              <p className="lead" style={{ fontSize: ".95rem" }}>
                {st === "aprobado" || st === "cortesia"
                  ? `Te enviamos el pase con tu QR a ${pass.email}. Revisa también spam o promociones.`
                  : st === "rechazado"
                    ? `Tu banco o el medio de pago no aprobó la transacción de ${fmtCOP(pass.precio)}. Puedes intentarlo de nuevo con el mismo correo.`
                    : tries >= 40
                      ? "El pago sigue en proceso (por ejemplo, PSE puede tardar). Te llegará un correo cuando se apruebe."
                      : "Esto suele tardar unos segundos. No cierres esta página."}
              </p>
            </div>
            <Ticket pass={pass} />
            <div className="after">
              {red && (st === "aprobado" || st === "cortesia") && <a className="btn btn-primary" href={`/red?pase=${pass.code}`}>Crear mi perfil de contactos</a>}
              {(st === "aprobado" || st === "cortesia") && <a className="btn btn-ghost" href={`/api/qr/${pass.code}`} download={`pase-${pass.code}.png`}>Descargar QR</a>}
              {st === "rechazado" && <a className="btn btn-primary" href="/#registro">Intentar de nuevo</a>}
              <a className="btn btn-ghost" href="/">Volver al sitio</a>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
