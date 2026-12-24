// Datos del evento en un solo lugar. Cambia aquí fechas, precios y agenda.
export const EVENT = {
  name: "Estrateg.IA Oriente",
  longName: "Conferencia de Inteligencia Artificial, Innovación y Transformación Territorial",
  city: "Rionegro, Antioquia",
  venue: "Auditorio de la CCO, Rionegro",
  startsAt: "2027-05-26T07:30:00-05:00",
  dateLong: "miércoles 26 de mayo de 2027",
  dateShort: "Mié 26 may 2027 · 7:30 a. m.",
  sponsorEmail: "patrocinios@estrategia-oriente.co", // TODO: correo real
  capacity: { total: 300, vip: 40 },
  ejes: [
    "Turismo inteligente",
    "Aeropuerto y zona franca",
    "Salud y bienestar",
    "Educación y talento",
  ],
  perfiles: [
    "Empresario",
    "Emprendedor",
    "Docente o directivo educativo",
    "Academia / investigación",
    "Sector público",
    "Estudiante",
    "Profesional independiente",
    "Otro",
  ],
  agenda: [
    { t: "7:30", title: "Registro y acreditación", sub: "Ingreso con QR y entrega de escarapela." },
    { t: "8:30", title: "Apertura institucional" },
    { t: "9:00", title: "Conferencia magistral internacional" },
    { t: "10:00", title: "Eje 01 · Turismo inteligente", sub: "Charla y casos aplicados." },
    { t: "11:00", title: "Eje 02 · Aeropuerto y zona franca", sub: "Charla y casos aplicados." },
    { t: "12:00", title: "Estaciones de catering y networking", sub: "Exposiciones tecnológicas y emprendimientos.", brk: true },
    { t: "13:30", title: "Eje 03 · Salud y bienestar", sub: "Charla y casos aplicados." },
    { t: "14:30", title: "Eje 04 · Educación y talento", sub: "Charla y casos aplicados." },
    { t: "15:30", title: "Conferencia magistral internacional" },
    { t: "16:30", title: "Panel · IA responsable", sub: "Cierre con conclusiones a las 5:15 p. m." },
  ],
};

export type Tipo = "general" | "vip";

// Preventa hasta el 31 de marzo de 2027 (hora Colombia).
export const PRESALE_END = new Date("2027-04-01T00:00:00-05:00");

export function priceFor(tipo: Tipo, now = new Date()): { amount: number; label: string } {
  if (tipo === "vip") return { amount: 260000, label: "VIP" };
  return now < PRESALE_END ? { amount: 120000, label: "General preventa" } : { amount: 150000, label: "General" };
}

export const fmtCOP = (n: number) => "$" + n.toLocaleString("es-CO");
export const tipoLabel = (t: string) => (t === "vip" ? "VIP" : "General");
