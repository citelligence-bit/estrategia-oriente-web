"use client";

import { useEffect, useState } from "react";
import { EVENT } from "@/lib/event";

export default function Countdown() {
  const [ms, setMs] = useState<number | null>(null);
  useEffect(() => {
    const t0 = new Date(EVENT.startsAt).getTime();
    const tick = () => setMs(Math.max(0, t0 - Date.now()));
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, []);
  const d = ms == null ? "--" : String(Math.floor(ms / 864e5));
  const h = ms == null ? "--" : String(Math.floor((ms % 864e5) / 36e5)).padStart(2, "0");
  const m = ms == null ? "--" : String(Math.floor((ms % 36e5) / 6e4)).padStart(2, "0");
  return (
    <div className="count" aria-label="Cuenta regresiva al evento">
      <div><b>{d}</b><span>Días</span></div>
      <div><b>{h}</b><span>Horas</span></div>
      <div><b>{m}</b><span>Min</span></div>
    </div>
  );
}
