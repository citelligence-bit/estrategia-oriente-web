import QRCode from "qrcode";
import { Resend } from "resend";
import { EVENT, fmtCOP, tipoLabel } from "./event";
import { QR_PREFIX } from "./code";
import type { Registration } from "./supabase";

const redActiva = () => (process.env.RED_SECRET || "").length >= 32;

export const esc = (s: unknown) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);

export async function qrPng(code: string): Promise<Buffer> {
  return QRCode.toBuffer(QR_PREFIX + code, {
    errorCorrectionLevel: "M",
    margin: 2,
    width: 520,
    color: { dark: "#0712B0", light: "#FFFFFF" },
  });
}

function html(r: Registration, site: string) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#eef1fb;font-family:Arial,Helvetica,sans-serif;color:#0b1030">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#eef1fb;padding:24px 12px"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:18px;overflow:hidden">
<tr><td align="center" style="background:#02050F;background-image:linear-gradient(135deg,#02050F,#0712B0 70%,#1E3BFF);padding:28px">
<img src="${site}/logo.png" width="220" alt="estrateg.ia Oriente" style="display:block;width:220px;height:auto;border:0"></td></tr>
<tr><td style="padding:28px 28px 8px;font-size:15px;line-height:1.6">
<p style="margin:0 0 12px">Hola <b>${esc(r.nombre)}</b>,</p>
<p style="margin:0 0 20px">Tu inscripción a <b>${EVENT.name}</b>, la ${EVENT.longName}, quedó confirmada.</p></td></tr>
<tr><td align="center" style="padding:0 28px">
<table role="presentation" cellpadding="0" cellspacing="0" style="border:1px solid #dfe4f5;border-radius:14px;width:100%"><tr><td align="center" style="padding:20px">
<img src="cid:qr-pase" width="200" height="200" alt="Código QR ${esc(r.code)}" style="display:block;width:200px;height:200px;border:0">
<p style="margin:12px 0 4px;font-family:'Courier New',monospace;font-size:20px;font-weight:bold;letter-spacing:2px;color:#0712B0">${esc(r.code)}</p>
<p style="margin:0;font-size:12px;color:#6b7399">Presenta este QR en la entrada. Es personal e intransferible.</p>
</td></tr></table></td></tr>
<tr><td style="padding:20px 28px 28px;font-size:14px;line-height:1.7">
<b>Asistente:</b> ${esc(r.nombre)} ${esc(r.apellido)}<br>
<b>Entrada:</b> ${tipoLabel(r.tipo)}${r.pago_estado === "cortesia" ? " (cortesía)" : ` · ${fmtCOP(r.precio)}`}<br>
<b>Fecha:</b> ${EVENT.dateLong}. Registro desde las 7:30 a. m.<br>
<b>Lugar:</b> ${EVENT.venue}, Antioquia<br>
<b>Eje de interés:</b> ${esc(r.eje)}${redActiva() ? `
<p style="margin:20px 0 0"><b>Conoce a las personas indicadas.</b> Crea tu perfil y en el evento intercambia contactos acercando tu celular a otras escarapelas.</p>
<p style="margin:12px 0 0"><a href="${site}/red?pase=${esc(r.code)}" style="display:inline-block;background:#1E3BFF;color:#ffffff;text-decoration:none;font-weight:bold;padding:12px 20px;border-radius:24px">Crear mi perfil de contactos</a></p>` : ""}</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #eef1fb;font-size:11px;color:#6b7399">
Recibes este correo porque te inscribiste en ${esc(site.replace(/^https?:\/\//, ""))}. Tus datos se tratan conforme a la Ley 1581 de 2012.</td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendTicket(r: Registration) {
  const key = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM; // ej: "Estrateg.IA Oriente <inscripciones@tudominio.co>"
  const site = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/$/, "");
  if (!key || !from) throw new Error("Faltan RESEND_API_KEY o EMAIL_FROM");
  const png = await qrPng(r.code);
  const resend = new Resend(key);
  const { error } = await resend.emails.send({
    from,
    to: r.email,
    replyTo: process.env.EMAIL_REPLY_TO || undefined,
    subject: `Tu pase ${tipoLabel(r.tipo)} para ${EVENT.name} · ${r.code}`,
    html: html(r, site),
    text: `Hola ${r.nombre}, tu inscripción a ${EVENT.name} quedó confirmada. Tu código de ingreso es ${r.code}. Entrada: ${tipoLabel(r.tipo)}. Fecha: ${EVENT.dateLong}, desde las 7:30 a. m. Lugar: ${EVENT.venue}.${redActiva() ? ` Crea tu perfil de contactos: ${site}/red?pase=${r.code}` : ""}`,
    attachments: [
      { filename: `pase-${r.code}.png`, content: png, contentId: "qr-pase" },
    ],
  });
  if (error) throw new Error(error.message);
}
