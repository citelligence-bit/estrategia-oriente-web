// Lo que un asistente puede buscar y ofrecer. El mismo id une a quien busca con quien ofrece.
export const TEMAS = [
  { id: "soluciones", busca: "Soluciones de IA", ofrece: "Soluciones de IA" },
  { id: "clientes", busca: "Clientes", ofrece: "Compro o contrato soluciones" },
  { id: "alianzas", busca: "Alianzas", ofrece: "Alianzas" },
  { id: "inversion", busca: "Inversión", ofrece: "Inversión" },
  { id: "talento", busca: "Talento para mi equipo", ofrece: "Mi talento: busco oportunidades" },
  { id: "formacion", busca: "Formación en IA", ofrece: "Formación en IA" },
  { id: "mentoria", busca: "Mentoría", ofrece: "Mentoría" },
  { id: "difusion", busca: "Difusión y medios", ofrece: "Difusión y medios" },
] as const;

export const MAX_TEMAS = 3;
const IDS = new Set<string>(TEMAS.map((t) => t.id));

export const limpiarTemas = (v: unknown): string[] =>
  Array.isArray(v) ? [...new Set(v.map(String))].filter((x) => IDS.has(x)).slice(0, MAX_TEMAS) : [];
export const etiquetas = (ids: string[], lado: "busca" | "ofrece") =>
  TEMAS.filter((t) => ids.includes(t.id)).map((t) => t[lado]);

export type Intereses = { busca: string[]; ofrece: string[]; eje: string };

/** Afinidad de 0 a 100 entre dos perfiles, con los motivos en palabras. */
export function afinidad(yo: Intereses, otro: Intereses): { puntos: number; motivos: string[] } {
  const meSirve = TEMAS.filter((t) => yo.busca.includes(t.id) && otro.ofrece.includes(t.id));
  const leSirvo = TEMAS.filter((t) => yo.ofrece.includes(t.id) && otro.busca.includes(t.id));
  const mismoEje = !!yo.eje && yo.eje === otro.eje;
  const puntos =
    (meSirve.length ? 40 : 0) + (meSirve.length > 1 ? 10 : 0) +
    (leSirvo.length ? 25 : 0) + (leSirvo.length > 1 ? 5 : 0) + (mismoEje ? 20 : 0);
  const motivos: string[] = [];
  if (meSirve.length) motivos.push(`Ofrece lo que buscas: ${meSirve.map((t) => t.ofrece).join(", ")}.`);
  if (leSirvo.length) motivos.push(`Busca lo que ofreces: ${leSirvo.map((t) => t.busca).join(", ")}.`);
  if (mismoEje) motivos.push(`Comparten el eje ${otro.eje}.`);
  return { puntos, motivos };
}
