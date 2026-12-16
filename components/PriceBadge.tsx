"use client";

import { useEffect, useState } from "react";
import { PRESALE_END } from "@/lib/event";

/** Marca la tarjeta de precio vigente según la fecha del visitante. */
export default function PriceBadge({ phase }: { phase: "pre" | "gen" }) {
  const [on, setOn] = useState(false);
  useEffect(() => { setOn((new Date() < PRESALE_END) === (phase === "pre")); }, [phase]);
  return on ? <span className="badge-now">Precio actual</span> : null;
}
