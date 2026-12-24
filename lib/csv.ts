// Un valor que empieza por = + - @ se ejecuta como fórmula al abrir el archivo en Excel: se antepone un apóstrofo.
const cell = (v: unknown) => {
  const s = String(v ?? "");
  return `"${(/^[=+\-@\t\r]/.test(s) ? "'" + s : s).replace(/"/g, '""')}"`;
};
export const csv = (nombre: string, head: string[], filas: unknown[][]) =>
  new Response("\uFEFF" + [head, ...filas].map((f) => f.map(cell).join(",")).join("\n"), {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${nombre}"`, "cache-control": "no-store" },
  });
