import { json, perfilDe, seguro, sesion, sinSesion } from "@/lib/red";
import { contactosDe } from "@/lib/panel";
import { EVENT } from "@/lib/event";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const v = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, " ").replace(/([,;])/g, "\\$1");

// Tarjetas para guardar en la agenda del celular: todas, o una con ?id=
export const GET = (req: Request) => seguro(async () => {
  const yo = await sesion();
  if (!yo) return sinSesion();
  const p = await perfilDe(yo.id);
  const id = new URL(req.url).searchParams.get("id");
  const cs = p ? (await contactosDe(yo, p)).filter((c) => !id || c.id === id) : [];
  if (!cs.length) return json({ error: "Aún no tienes contactos." }, 404);
  const vcf = cs.map((c) => [
    "BEGIN:VCARD", "VERSION:3.0", `N:;${v(c.nombre)};;;`, `FN:${v(c.nombre)}`,
    c.organizacion && `ORG:${v(c.organizacion)}`, c.cargo && `TITLE:${v(c.cargo)}`, `EMAIL:${v(c.email)}`,
    c.telefono && `TEL;TYPE=CELL:${v(c.telefono)}`, `NOTE:${v(`Nos conocimos en ${EVENT.name}. ${c.motivos.join(" ")}`.trim())}`, "END:VCARD",
  ].filter(Boolean).join("\r\n")).join("\r\n") + "\r\n";
  return new Response(vcf, { headers: { "content-type": "text/vcard; charset=utf-8", "content-disposition": 'attachment; filename="contactos-estrategia-oriente.vcf"', "cache-control": "no-store" } });
});
