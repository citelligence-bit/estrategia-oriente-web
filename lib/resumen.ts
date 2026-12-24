import { Resend } from "resend";
import { esc } from "./email";
import { EVENT } from "./event";
import { ALIADOS_CORREO } from "./marca";
import { contactosDe, materialesDe } from "./panel";
import { perfilDe, sitio } from "./red";
import { db, type Registration } from "./supabase";

const http = (u: string | null) => (u && /^https?:\/\//i.test(u) ? u : null);

/** Envía al asistente su lista de contactos y materiales. Devuelve false si no hay nada que enviar. */
export async function enviarResumen(r: Registration): Promise<boolean> {
  const p = await perfilDe(r.id);
  if (!p) return false;
  const [cs, ms] = await Promise.all([contactosDe(r, p), materialesDe(r.id)]);
  if (!cs.length && !ms.length) return false;
  const key = process.env.RESEND_API_KEY, from = process.env.EMAIL_FROM;
  if (!key || !from) throw new Error("Faltan RESEND_API_KEY o EMAIL_FROM");
  const site = sitio();

  const contactos = cs.map((c) => `<tr><td style="padding:14px 0;border-top:1px solid #dfe4f5"><b>${esc(c.nombre)}</b><br>
${esc([c.cargo, c.organizacion].filter(Boolean).join(", "))}${c.cargo || c.organizacion ? "<br>" : ""}
<a href="mailto:${esc(c.email)}" style="color:#1E3BFF">${esc(c.email)}</a>${c.telefono ? ` · ${esc(c.telefono)}` : ""}
${c.motivos.length ? `<br><span style="color:#6b7399;font-size:13px">${esc(c.motivos.join(" "))}</span>` : ""}</td></tr>`).join("");
  const materiales = ms.map((m) => {
    const u = http(m.url), t = esc(m.titulo || "Material");
    return `<li style="margin:0 0 6px">${esc(m.stand)}: ${u ? `<a href="${esc(u)}" style="color:#1E3BFF">${t}</a>` : t}</li>`;
  }).join("");
  const aliados = ALIADOS_CORREO.map((a) => `<a href="${esc(a.url)}"><img src="${esc(site + a.logo)}" alt="${esc(a.nombre)}" height="32" style="height:32px;border:0;margin:0 14px 10px 0"></a>`).join("");

  const { error } = await new Resend(key).emails.send({
    from, to: r.email, replyTo: process.env.EMAIL_REPLY_TO || undefined,
    subject: `Tus contactos de ${EVENT.name}`,
    html: `<!doctype html><html lang="es"><body style="margin:0;background:#eef1fb;font-family:Arial,Helvetica,sans-serif;color:#0b1030">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#fff;border-radius:18px;overflow:hidden">
<tr><td align="center" style="background:#02050F;padding:28px"><img src="${site}/logo.png" width="220" alt="estrateg.ia Oriente" style="width:220px;border:0"></td></tr>
<tr><td style="padding:28px;font-size:15px;line-height:1.6"><p style="margin:0 0 16px">Hola <b>${esc(r.nombre)}</b>, estas son las personas con las que intercambiaste contacto${ms.length ? " y los materiales que guardaste" : ""}.</p>
${cs.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${contactos}</table>` : ""}
${ms.length ? `<p style="margin:20px 0 8px"><b>Materiales</b></p><ul style="margin:0;padding-left:20px">${materiales}</ul>` : ""}
${aliados ? `<p style="margin:24px 0 10px;color:#6b7399;font-size:13px">Con el apoyo de</p>${aliados}` : ""}</td></tr>
<tr><td style="padding:16px 28px;border-top:1px solid #eef1fb;font-size:11px;color:#6b7399">Puedes editar o borrar tu perfil en ${esc(site)}/red. Usa estos datos solo para el propósito con el que se compartieron (Ley 1581 de 2012).</td></tr>
</table></td></tr></table></body></html>`,
    text: `Hola ${r.nombre}, estos son tus contactos de ${EVENT.name}:\n\n${cs.map((c) => [c.nombre, c.cargo, c.organizacion, c.email, c.telefono].filter(Boolean).join(" · ")).join("\n")}\n\n${ms.map((m) => `${m.stand}: ${m.url || m.titulo || ""}`).join("\n")}`,
  });
  if (error) throw new Error(error.message);
  await db().from("red_perfiles").update({ resumen_enviado_at: new Date().toISOString() }).eq("registration_id", r.id);
  return true;
}
