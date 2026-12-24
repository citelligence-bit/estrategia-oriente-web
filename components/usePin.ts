"use client";
import { useCallback, useEffect, useState } from "react";

/** PIN del staff, guardado por /checkin en esta pestaña. */
export function usePin() {
  const [pin, setPin] = useState<string | null | undefined>(undefined);
  useEffect(() => { try { setPin(sessionStorage.getItem("eia-staff-pin")); } catch { setPin(null); } }, []);
  const staff = useCallback(async (url: string, method = "GET", body?: unknown) => {
    try {
      const r = await fetch(url, { method, cache: "no-store", headers: { "x-staff-pin": pin || "", ...(body ? { "content-type": "application/json" } : {}) }, body: body ? JSON.stringify(body) : undefined });
      return { ok: r.ok, r, j: r.headers.get("content-type")?.includes("json") ? await r.json() : null };
    } catch {
      return { ok: false, r: null, j: { error: "Sin conexión. Intenta de nuevo." } };
    }
  }, [pin]);
  return { pin, staff };
}
