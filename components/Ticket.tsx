import { EVENT, tipoLabel } from "@/lib/event";
import type { PublicPass } from "@/lib/supabase";

export default function Ticket({ pass }: { pass: PublicPass }) {
  const pending = pass.pago_estado === "pendiente" || pass.pago_estado === "rechazado";
  return (
    <div className={`ticket${pass.tipo === "vip" ? " vip" : ""}`}>
      <div className="t-main">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap" }}>
          <img className="logo" src="/logo.png" alt="estrateg.ia Oriente" />
          <span className="tier">{tipoLabel(pass.tipo)}{pass.pago_estado === "cortesia" ? " · Cortesía" : ""}</span>
        </div>
        <div>
          <dl className="t-grid" style={{ margin: "0 0 .9rem" }}>
            <div style={{ gridColumn: "1/-1" }}><dt>Asistente</dt><dd className="t-name">{pass.nombre} {pass.apellido}</dd></div>
          </dl>
          <dl className="t-grid" style={{ margin: 0 }}>
            <div><dt>Organización</dt><dd>{pass.organizacion || "Independiente"}</dd></div>
            <div><dt>Perfil</dt><dd>{pass.perfil}</dd></div>
            <div><dt>Eje</dt><dd>{pass.eje}</dd></div>
            <div><dt>Sede</dt><dd>Auditorio CCO, Rionegro</dd></div>
            <div><dt>Fecha</dt><dd>{EVENT.dateShort}</dd></div>
            <div><dt>Acceso</dt><dd>{tipoLabel(pass.tipo)} · 1 persona</dd></div>
          </dl>
        </div>
      </div>
      {pending ? (
        <div className="t-stub" style={{ color: "#5a6699", textAlign: "center" }}>
          <svg viewBox="0 0 24 24" width="80" height="80" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden="true"><rect x="4" y="10" width="16" height="11" rx="2" /><path d="M8 10V7a4 4 0 018 0v3" /></svg>
          <span style={{ fontSize: ".8rem", maxWidth: "14ch" }}>El QR se activa al confirmar el pago</span>
          <span className="code">{pass.code}</span>
        </div>
      ) : (
        <div className="t-stub">
          <img src={`/api/qr/${pass.code}`} alt={`Código QR ${pass.code}`} width={150} height={150} />
          <span className="code">{pass.code}</span>
        </div>
      )}
    </div>
  );
}
