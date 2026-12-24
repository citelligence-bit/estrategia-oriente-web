// Espacios de marca de la red de contactos. Los logos van en /public y se activan aquí
// cuando el patrocinador esté confirmado. Vacío = no se muestra nada.
export type Marca = { nombre: string; logo: string; url: string };

export const MARCA_CONTACTOS: Marca | null = null;  // pantallas de contactos
export const MARCA_BIENVENIDA: Marca | null = null; // creación del perfil
export const ALIADOS_CORREO: Marca[] = [];          // correo final con la lista de contactos
// Patrocinador Oficial en la escarapela impresa, junto al logo del evento. El Principal va en el cordón.
export const MARCA_ESCARAPELA: Marca | null = null;
