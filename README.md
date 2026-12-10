# Christmas Rooftop Experience 2026

Invitación digital estática para dos celebraciones navideñas, con una experiencia mobile-first y contenido centralizado por variante. Incluye información del evento, galería, marcas, navegación, line-up, estado musical en tiempo real, música ambiental y enlaces de WhatsApp y Google Calendar.

## Stack

- React 19, TypeScript (strict), Vite 8
- Sass / SCSS Modules, Framer Motion
- Vitest, React Testing Library, jsdom
- ESLint, Prettier

## Requisitos

- Node.js `^20.19.0`, `^22.12.0` o `>=24.0.0`
- npm

## Instalación y desarrollo

```bash
npm install
npm run dev
```

## Comandos

| Comando                | Uso                                    |
| ---------------------- | -------------------------------------- |
| `npm run dev`          | Servidor de desarrollo                 |
| `npm run build`        | Type-check y build estático en `dist/` |
| `npm run preview`      | Previsualizar el build                 |
| `npm run lint`         | Ejecutar ESLint                        |
| `npm run typecheck`    | Ejecutar el type-check de TypeScript   |
| `npm run test`         | Ejecutar pruebas una vez               |
| `npm run test:watch`   | Ejecutar pruebas en modo watch         |
| `npm run format`       | Formatear archivos con Prettier        |
| `npm run format:check` | Comprobar el formato                   |

## Arquitectura actual

La aplicación resuelve la variante de URL y monta las secciones disponibles para ese evento. Los estilos globales y design tokens viven en `src/presentation/styles/`; los componentes de presentación se agrupan por funcionalidad y usan SCSS Modules. No se usa Atomic Design.

Consulta [`docs/PROJECT_BRIEF.md`](./docs/PROJECT_BRIEF.md) para el alcance aprobado y [`.github/copilot-instructions.md`](./.github/copilot-instructions.md) para convenciones permanentes.

## Dirección visual actual

Se aprobó la paleta propuesta y se verificaron las combinaciones iniciales de contraste. No hay referencia de Figma. Se usan fallbacks tipográficos del sistema hasta recibir fuentes WOFF2 locales; no se cargan fuentes externas.

Los títulos de Anderson y de la novena conservan su tipografía original y usan el brillo CSS Chromia, desactivado si se prefiere movimiento reducido. Sus tokens `--ink`, `--ink-2` y `--ink-3` se pueden sobrescribir; el degradado suministrado utiliza únicamente `--ink`.

Los párrafos descriptivos usan `WordReveal`: las palabras aparecen una sola vez al entrar en pantalla, con un escalonado adaptado a textos largos. Con movimiento reducido, el texto se muestra completo inmediatamente.

## Eventos y query parameters

La configuración compartida y las variantes viven en `src/data/event-catalog.ts`. La resolución de evento/invitado y el countdown alimentan el Hero. La sección de información utiliza los enlaces de WhatsApp y Google Calendar de la variante seleccionada.

- Las tarjetas de acceso y el valor del acompañante se configuran en `shared.entry`; el precio se formatea según su moneda.
- `evento=1`: Anderson's 30th Birthday.
- `evento=2`: Novena Navideña Bailable.
- `para` tiene prioridad sobre `nombre`; si `para` está vacío, se usa `nombre`.
- Se normalizan espacios y tildes. Si el nombre seleccionado supera 80 caracteres, se muestra sin personalización.
- Un evento ausente o inválido produce una resolución genérica.
- La invitación genérica muestra condiciones generales, sin QR ni enlaces específicos de evento.
- La navegación inferior muestra Inicio, El plan, Line-up y Cómo asistir; la invitación genérica muestra solo las secciones disponibles.
- La instrucción de llevar comida navideña existe únicamente en la variante 2.

Estos parámetros personalizan contenido, pero no autentican ni controlan el acceso.

## Event logic

`src/domain/usecases/calculate-countdown.ts` calcula los estados `before`, `during` y `after` sin devolver tiempo negativo. `src/domain/usecases/build-google-calendar-url.ts` genera el enlace de Calendar con el horario, zona `America/Bogota`, dirección y descripción de la variante seleccionada. El QR de WhatsApp se genera localmente a partir del enlace de la variante. Unirse al grupo no registra ni confirma asistencia.

## Line-up y Live Now

La programación oficial vive una sola vez en `src/data/music-schedule.ts` y se comparte entre el timetable, el cierre de WAYNE y Live Now. Cada presentación usa timestamps ISO 8601 completos con offset explícito; la zona de presentación es `America/Bogota`.

- El evento y la programación musical comienzan el 19 de diciembre de 2026 a las 09:00 y terminan el 20 de diciembre a las 00:40.
- El line-up se deriva dinámicamente en 13 sets y 16 artistas, incluidos los tres B2B.
- `src/domain/usecases/live-schedule.ts` contiene lógica pura para estado del evento, set actual/siguiente, progreso, tiempo restante, sets completados y próximos, e intervalos inválidos o superpuestos.
- `useLiveSchedule` obtiene un timestamp nuevo cada segundo, recalcula al recuperar la visibilidad de la pestaña y limpia sus intervalos/listeners.
- El timetable actualiza resaltados únicamente cuando cambia el estado de un set; la barra de Live Now puede actualizarse cada segundo sin reiniciar la transición del artista.
- Live Now representa la programación oficial, no una transmisión ni una verificación del artista físicamente presente.
- El CTA del Hero revela contenido musical pendiente antes de desplazarse a Live Now. Tras el evento cambia a “Revive el line-up”.
- El cierre de WAYNE no usa fotografías ni logotipos externos; sus fuegos son decoraciones CSS ligeras y respetan movimiento reducido.

## Gestión de assets

Los assets suministrados están registrados en [`docs/ASSETS.md`](./docs/ASSETS.md); todos los originales permanecen intactos. La foto de Anderson se muestra con recorte visual CSS 4:5. La galería incluye cuatro fotos y un video vertical con controles, sin reproducción automática ni precarga. Las cinco marcas aparecen en el orden suministrado. El video original ocupa aproximadamente 19.7 MB; el audio WAV original ocupa aproximadamente 10.6 MB. No se han proporcionado fuentes personalizadas.

Las marcas se configuran en `src/data/experience-content.ts`: cada una puede incluir `url`, `lightBackground` y `width` (anchos `mobile` y `desktop` en píxeles). El carrusel respeta la preferencia de movimiento reducido. Sus valores predeterminados de velocidad, dirección y separación se encuentran en `BrandMarquee.tsx`.

En ambas variantes y en la invitación genérica, la música intenta reproducirse una vez al desplazarse hacia abajo. El botón flotante permite reproducirla o pausarla; si el navegador bloquea el inicio, muestra un aviso y el invitado puede usar el botón. Después de una pausa manual, no se reinicia al desplazarse. El audio y el video pueden sonar simultáneamente. La galería se abre de forma voluntaria y el video usa una foto local como vista previa.

## Testing

Las pruebas usan Vitest con React Testing Library y jsdom. Cubren cambios exactos de set, medianoche, progreso, huecos, timestamps inválidos, superposiciones, estados de Live Now, transición de navegación, reduced motion, intervalos y visibilidad de la pestaña.

En la revisión de calidad se comprueban 320, 360, 390, 430, 768, 1024 y 1440 px, junto con navegación por teclado, movimiento reducido, carga de imágenes y destinos internos. Las URL de WhatsApp y Calendar se verifican contra los datos configurados; su disponibilidad externa depende de sus proveedores.

## Build y deployment

El proyecto produce un sitio estático en `dist/`. El proveedor de hosting está pendiente; no hay configuración de deployment y no se desplegará sin autorización explícita.

## Limitaciones actuales

- No hay registro de asistencia ni backend de RSVP.
- Live Now depende de la programación configurada y del reloj del dispositivo. No transmite audio/video ni confirma qué DJ está tocando.
- La reproducción automática con sonido depende de las políticas del navegador; desplazarse no garantiza permiso para iniciar audio.
- La música WAV y el video MP4 son archivos grandes; su descarga puede afectar a conexiones lentas. No se ha realizado una auditoría de rendimiento en dispositivos o redes reales.
- La página es indexable, según lo aprobado. No hay autenticación, backend ni sistema de RSVP.
- No se ha configurado favicon ni imagen Open Graph; no se han proporcionado archivos de fuentes personalizadas.
