# Estrateg.IA Oriente · Sitio web e inscripciones

Sitio de la conferencia (miércoles 26 de mayo de 2027, Auditorio CCO, Rionegro) con venta de entradas General y VIP por Wompi, cortesías con código, correo con QR y control de ingreso para el staff.

## Qué hace

| Parte | Ruta | Detalle |
|---|---|---|
| Sitio público | `/` | Hero, propósito, 4 ejes, IA responsable, experiencia, aliados e inscripción. |
| Compra / inscripción | `POST /api/register` | Valida datos y consentimiento (Ley 1581 de 2012), revisa cupos (300 en total, 40 VIP), crea el código `EIA-XXXX-XXXX` y abre el checkout de Wompi. Con código de cortesía no cobra y envía el pase de una vez. Si el correo ya tenía pase, lo reenvía. |
| Confirmación de pago | `POST /api/pagos/wompi` | Webhook de Wompi. Verifica la firma y el monto, marca el pago como aprobado y envía el correo con el QR. |
| Regreso del pago | `/pase/EIA-XXXX-XXXX` | Espera la confirmación y muestra el pase. |
| QR | `GET /api/qr/EIA-XXXX-XXXX` | PNG del QR. Contenido: `ESTRATEGIA-ORIENTE:EIA-XXXX-XXXX`. |
| Control de ingreso | `/checkin` | Protegido con PIN. Escanea con la cámara del celular o escribe el código. Verde = ingreso registrado (avisa si es VIP), amarillo = ya había ingresado (muestra la hora), rojo = no existe o pago pendiente. Lista con búsqueda y exportación a CSV. |

El ingreso se marca de forma atómica: si dos personas del staff escanean el mismo QR a la vez, solo una lo registra y la otra ve "Ya ingresó".

## Stack

- **Next.js 15** (React 19), desplegado en **Vercel** (plan gratuito alcanza) o en **Hostinger** con plan Business/Cloud (ver abajo).
- **Supabase** (Postgres) para las inscripciones (plan gratuito alcanza para miles de registros).
- **Wompi** para los pagos (tarjeta, PSE, Nequi). Sin mensualidad: cobra comisión por transacción.
- **Resend** para el correo (gratis hasta 3.000 correos/mes y 100/día; el plan Pro de 20 USD/mes quita el límite diario, recomendable la semana del evento).

## Puesta en marcha (≈30 minutos)

1. **Supabase**: crea un proyecto, abre *SQL Editor* y ejecuta `supabase/schema.sql`. Copia la *Project URL* y la *service_role key* (Project Settings > API).
2. **Wompi**: crea la cuenta del organizador en comercios.wompi.co. En *Desarrolladores* copia la llave pública, el secreto de integridad y el secreto de eventos, y pon como URL de eventos `https://TU-DOMINIO/api/pagos/wompi`. Prueba primero con las llaves de pruebas.
3. **Resend**: crea la cuenta, agrega y verifica el dominio desde el que saldrán los correos (registros DNS SPF/DKIM que te muestra Resend) y crea una API key.
4. **Repositorio**: sube esta carpeta a un repositorio de GitHub.
5. **Vercel**: importa el repositorio, agrega las variables de `.env.example` y despliega.
6. **Dominio**: conecta el dominio del evento en Vercel y actualiza `NEXT_PUBLIC_SITE_URL`.
7. **Prueba**: con llaves de pruebas de Wompi compra una General y una VIP, revisa que llegue el QR y valídalo en `/checkin` desde un celular. Luego cambia a llaves de producción.

## Publicar en Hostinger (alternativa a Vercel)

Plan: **Business / Unlimited** o superior (Cloud), con "Node.js web apps". Incluye dominio gratis el primer año.

1. hPanel > *Websites* > *Create site* > *Web App*.
2. Dominio: elige el comprado, o "Continue with temporary domain" para probar.
3. Código: *Import your Git repository* (GitHub, se redespliega con cada push) o *Upload your files* con `estrategia-web.zip`.
4. Ajustes: Framework *Next.js*, Node **22.x**, gestor *npm*, build `npm run build`.
5. *Environment Variables* > *Add*: todas las de `.env.example`, con `NEXT_PUBLIC_SITE_URL=https://TU-DOMINIO`.
6. *Deploy*. Si cambias una variable `NEXT_PUBLIC_*`, vuelve a desplegar; las demás aplican con *Restart*.
7. En Wompi pon como URL de eventos `https://TU-DOMINIO/api/pagos/wompi`, y en Resend verifica el dominio (los registros DNS se agregan en hPanel > *Domains* > *DNS*).

## Variables de entorno

Ver `.env.example`. Ninguna clave va al navegador: la base de datos solo se consulta desde el servidor y la tabla tiene RLS activo sin políticas públicas.

## Desarrollo local

```bash
npm install
cp .env.example .env.local   # completa los valores
npm run dev                  # http://localhost:3000
```

## Precios, cupos y cortesías

- Preventa General $120.000 hasta el 31 de marzo de 2027; desde el 1 de abril, $150.000. VIP $260.000. Se cambian en `lib/event.ts` (`priceFor`, `PRESALE_END`).
- Cupos: 300 en total y 40 VIP (`EVENT.capacity`). Una reserva sin pagar guarda su cupo 30 minutos.
- Cortesías: se crean como códigos en la tabla `courtesy_codes`, cada uno con tipo (general o VIP) y número de usos. Ejemplos al final de `supabase/schema.sql`. Así cada patrocinador recibe su propio código con las cortesías de su nivel.

## Red de contactos en la escarapela (NFC)

Cada escarapela lleva una etiqueta NFC y un QR impreso con el mismo enlace (`/m/<token>`). Quien acerca su celular ve el perfil de esa persona y, si ambos aceptan, intercambian contacto. No se instala ninguna aplicación. En un stand, el mismo gesto entrega el material de la marca.

**Está apagada mientras no exista `RED_SECRET`.** Sin esa variable, la inscripción, el pase y el ingreso funcionan igual que antes.

| Parte | Ruta |
|---|---|
| Perfil, sugerencias y contactos del asistente | `/red` (entra con su código de pase y los últimos 4 dígitos del documento) |
| Lo que se abre al tocar una escarapela o un stand | `/m/<token>` |
| Asignar escarapelas, grabar etiquetas, stands, cifras y correo final | `/checkin/red` (PIN del staff) |
| Hojas A4 para imprimir, 4 escarapelas de 10 × 14 cm | `/checkin/escarapelas` (PIN del staff) |

### Activarla en un sitio de prueba

1. Crea un proyecto de Supabase aparte. Ejecuta `supabase/schema.sql` y luego `supabase/red.sql`.
2. Publica esta rama como otra aplicación web, con su propio subdominio, y pon ese subdominio en `NEXT_PUBLIC_SITE_URL`. Las etiquetas guardan esa dirección: las de prueba no sirven en el sitio definitivo hasta volver a grabarlas.
3. Agrega las variables de `.env.example`. `RED_SECRET` es un texto aleatorio de 32 caracteres o más, por ejemplo el resultado de `openssl rand -hex 32`. No lo cambies durante el evento: cierra la sesión de todos.

Para el sitio definitivo se repite el paso 1 con `red.sql` en la base real y se agrega `RED_SECRET`.

### Preparar las escarapelas

1. En `/checkin/red`, *Asignar a los inscritos* y crea unas 30 en blanco para reemplazos.
2. Imprime desde `/checkin/escarapelas` al 100 % de tamaño.
3. Pega una etiqueta NTAG213 de 25 mm por detrás, centrada en el texto *Acerca tu celular aquí*. Aléjala de ganchos metálicos y no uses papel ni laminado metalizado. Papel, PVC y funda de acetato sirven.
4. Graba cada etiqueta desde `/checkin/red` en Chrome para Android. En iPhone, copia el enlace y grábalo como URL con una aplicación como NFC Tools.
5. Toca cada escarapela con un iPhone y un Android antes de empacarla. No bloquees las etiquetas hasta terminar las pruebas: el bloqueo no se puede deshacer.

### Día del evento

- El ingreso se valida igual en `/checkin`. Debajo aparece la escarapela asignada, o el campo para entregar una en blanco si no tiene o se dañó. La anterior queda anulada.
- La lista de cada stand solo incluye a quienes autorizaron que esa marca los contacte.
- El correo final se envía por tandas desde `/checkin/red`. El plan gratuito de Resend permite 100 correos al día.
- Los logos de patrocinadores en las pantallas y el correo se configuran en `lib/marca.ts`. `MARCA_ESCARAPELA` pone al Patrocinador Oficial en la tarjeta, junto al logo del evento; el Principal va en el cordón, que se pide impreso al proveedor.

## Personalizar

- Fecha, lugar, agenda, precios, ejes y perfiles: `lib/event.ts`.
- Correo de patrocinios (hoy es un ejemplo): `EVENT.sponsorEmail`.
- Portafolio enlazado: `public/portafolio-estrategia-oriente.pdf`.
- Textos y secciones: `app/page.tsx`.
- Colores y tipografías: tokens al inicio de `app/globals.css`.
- Diseño del correo: `lib/email.ts`.

## Día del evento

- Comparte con el staff la URL `/checkin` y el PIN (cámbialo en Vercel después del evento).
- Cada puesto de entrada usa su celular; la lista se actualiza cada 15 segundos.
- Si alguien no tiene el QR, búscalo por nombre o documento y usa "Marcar ingreso".
- Las reservas con pago pendiente no pasan: envíalas a taquilla.
- Exporta el CSV al final para el informe de asistencia.
