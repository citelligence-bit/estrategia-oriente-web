import { NextResponse } from "next/server";
import { db } from "@/lib/supabase";
import { isStaff } from "@/lib/staff";
import { redActiva } from "@/lib/red";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const COLS = "code,nombre,apellido,email,telefono,documento,municipio,organizacion,cargo,perfil,eje,tipo,tarifa,precio,pago_estado,cortesia_code,created_at,paid_at,email_sent_at,checked_in_at";

export async function GET(req: Request) {
  if (!isStaff(req)) return NextResponse.json({ error: "PIN incorrecto." }, { status: 401 });
  const rows: Record<string, unknown>[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db().from("registrations").select(COLS)
      .order("created_at", { ascending: false }).range(from, from + 999);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    rows.push(...data);
    if (data.length < 1000) break;
  }
  if (new URL(req.url).searchParams.get("format") === "csv") {
    const head = COLS.split(",");
    const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const csv = "﻿" + [head.join(","), ...rows.map((r) => head.map((h) => cell(r[h])).join(","))].join("\n");
    return new NextResponse(csv, {
      headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": 'attachment; filename="inscritos-estrategia-oriente.csv"' },
    });
  }
  return NextResponse.json({ rows, red: redActiva() });
}
