import { normalizeCode } from "@/lib/code";
import { qrPng } from "@/lib/email";

export const runtime = "nodejs";

// PNG del QR para mostrar o descargar el pase desde el sitio.
export async function GET(_req: Request, ctx: { params: Promise<{ code: string }> }) {
  const code = normalizeCode((await ctx.params).code);
  if (!code) return new Response("Código no válido", { status: 400 });
  const png = await qrPng(code);
  return new Response(new Uint8Array(png), {
    headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" },
  });
}
