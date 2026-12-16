import { NextResponse, type NextRequest } from "next/server";

// presentacion.estrategiaoriente.com muestra la presentación del proyecto
// (archivos en public/presentacion). El resto de hosts sigue con el sitio normal.
export function middleware(req: NextRequest) {
  const host = (req.headers.get("x-forwarded-host") ?? req.headers.get("host") ?? "").toLowerCase();
  if (!host.startsWith("presentacion.")) return NextResponse.next();

  const url = req.nextUrl.clone();
  const path = url.pathname;
  if (path.startsWith("/presentacion/") || path.startsWith("/_next/")) return NextResponse.next();
  url.pathname = path === "/" ? "/presentacion/index.html" : `/presentacion${path}`;
  return NextResponse.rewrite(url);
}

export const config = { matcher: ["/((?!_next/).*)"] };
