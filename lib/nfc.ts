// Web NFC: solo existe en Chrome para Android y con https. En iPhone se usa el QR impreso.
type Registro = { recordType: string; data?: DataView };
type Lector = {
  scan(o?: { signal?: AbortSignal }): Promise<void>;
  write(m: { records: { recordType: string; data: string }[] }, o?: { signal?: AbortSignal; overwrite?: boolean }): Promise<void>;
  onreading: ((e: { message: { records: Registro[] } }) => void) | null;
  onreadingerror: (() => void) | null;
};
const Clase = () => (globalThis as unknown as { NDEFReader?: new () => Lector }).NDEFReader;
export const hayNfc = () => !!Clase();

/** Espera una etiqueta y devuelve la dirección que tiene grabada. */
export async function leerEtiqueta(signal: AbortSignal): Promise<string> {
  const n = new (Clase()!)();
  return new Promise((ok, mal) => {
    signal.addEventListener("abort", () => mal(new Error("Lectura cancelada.")));
    n.onreading = (e) => {
      const r = e.message.records.find((x) => x.recordType === "url" || x.recordType === "absolute-url");
      if (r?.data) ok(new TextDecoder().decode(r.data)); else mal(new Error("La etiqueta está vacía. Grábala primero."));
    };
    n.onreadingerror = () => mal(new Error("No se pudo leer. Acércala de nuevo."));
    n.scan({ signal }).catch(mal);
  });
}

/** Graba una dirección en la próxima etiqueta que se acerque. */
export const grabarEtiqueta = (url: string, signal: AbortSignal) =>
  new (Clase()!)().write({ records: [{ recordType: "url", data: url }] }, { signal });
