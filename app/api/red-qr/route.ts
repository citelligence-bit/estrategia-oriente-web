import QRCode from "qrcode";
import { enlaceEtiqueta, leerToken } from "@/lib/red";

export const runtime = "nodejs";

// QR de respaldo impreso en la escarapela: abre la misma dirección que la etiqueta NFC.
export async function GET(req: Request) {
  const token = leerToken(new URL(req.url).searchParams.get("u"));
  if (!token) return new Response("Código no válido", { status: 400 });
  const png = await QRCode.toBuffer(enlaceEtiqueta(token), { errorCorrectionLevel: "M", margin: 2, width: 420 });
  return new Response(new Uint8Array(png), { headers: { "content-type": "image/png", "cache-control": "public, max-age=86400" } });
}
