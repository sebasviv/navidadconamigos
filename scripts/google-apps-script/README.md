# Registro y accesos con Google Apps Script

## Alcance

`Code.gs` implementa el endpoint público del RSVP y la verificación de entradas
para la hoja `Registrations`. No crea hojas adicionales.

La hoja debe conservar sus nueve columnas:

1. `id`
2. `FirstName`
3. `LastName`
4. `DocumentNumber`
5. `EventId`
6. `EventName`
7. `AccessToken`
8. `CheckedIn`
9. `CheckedInAt`

`DocumentNumber` y `AccessToken` deben conservar formato de texto. `CheckedIn`
almacena un booleano y `CheckedInAt` una fecha real. No se deben agregar
columnas o modificar registros existentes manualmente, salvo las operaciones
administrativas descritas aquí.

Los eventos se resuelven dentro de Apps Script: `1` corresponde a
`Anderson Fest` y `2` a `Novena Bailable`.

## Propiedades del script

El proyecto conserva estas propiedades:

- `GOOGLE_SHEETS_ID`: ID del spreadsheet privado.
- `REGISTRATIONS_SHEET`: nombre de la hoja.
- `LAST_REGISTRATION_ID`: consecutivo de registros.
- `VERIFICATION_ENABLED`: `true` habilita `verify` y `checkIn`.

Si `VERIFICATION_ENABLED` no existe o es diferente de `true`, las operaciones
de verificación permanecen deshabilitadas. RSVP continúa funcionando.

## Actualizar la implementación

1. Abre el proyecto existente de Google Apps Script asociado al deployment
   actual.
2. Conserva las propiedades existentes y confirma que la hoja ya tiene las
   nueve columnas indicadas.
3. Reemplaza el contenido del editor con `Code.gs`.
4. Guarda y ejecuta `testConnection()`. Autoriza el acceso únicamente si Apps
   Script lo solicita.
5. En **Implementar > Administrar implementaciones**, edita la implementación
   web existente y selecciona **Nueva versión**.
6. Despliega conservando el mismo endpoint. No crees una implementación nueva
   salvo que se quiera cambiar deliberadamente la URL.

`VITE_RSVP_API_URL` debe seguir apuntando a ese endpoint. Para desarrollo local
se define en `.env.local`; para producción se define en el sistema de variables
de build de Firebase/CI. Vite expone esta variable en el cliente, por lo que
no debe contener secretos.

Los workflows de Firebase leen primero la variable de repositorio
`VITE_RSVP_API_URL` y, como alternativa, un secreto de GitHub Actions con el
mismo nombre. Si ninguno existe, el build falla explícitamente en lugar de
publicar una aplicación que muestre:
“El formulario de confirmación no está disponible”.

Configúrala en **GitHub > Settings > Secrets and variables > Actions**:

- preferentemente como **Repository variable** porque la URL del Apps Script
  ya es pública al estar incluida en el bundle;
- o como **Repository secret** si se prefiere mantenerla fuera del panel de
  variables.

Después de crear o cambiar el valor, vuelve a ejecutar el workflow de
`main`; una GitHub Action ya concluida no reconstruye el bundle con variables
agregadas posteriormente.

## Contrato HTTP

El frontend continúa enviando un `POST` con
`Content-Type: text/plain;charset=UTF-8`, permitiendo seguir la redirección de
Apps Script. No se usa `no-cors`.

`doGet()` se mantiene exclusivamente como health check. No consulta ni lista
invitados.

## Interfaz de verificación

La SPA carga el módulo de verificación de forma diferida en `/verification`.
Firebase Hosting conserva su rewrite existente hacia `index.html`. Esta ruta:

- no recibe parámetros;
- no muestra Hero, countdown, música, line-up ni partículas;
- no aparece como enlace en las invitaciones;
- añade `noindex, nofollow` únicamente mientras está abierta y Firebase envía
  `X-Robots-Tag: noindex, nofollow` solo para `/verification`;
- solicita cámara después de una interacción explícita;
- puede procesar una imagen QR local sin subirla a un servidor;
- valida únicamente valores con formato `ROOFTOP:AccessToken`;
- no confirma un ingreso hasta que el organizador pulsa **Confirmar ingreso**.

Las cámaras se detienen y liberan cuando el componente se desmonta. Si
`verify` responde exitosamente, la interfaz mantiene ese resultado temporal en
memoria para confirmar. Cancelar no ejecuta `checkIn`.

Las fechas se presentan en `America/Bogota`. Si falla una solicitud de
`checkIn`, la interfaz no afirma que se registró el ingreso y permite reintentar;
un reintento después de una escritura incierta puede responder
`ALREADY_CHECKED_IN`, lo cual evita afirmar dos ingresos.

`noindex` y ocultar el enlace no son controles de autorización. La ruta y el
endpoint pueden ser descubiertos y, por la decisión actual del proyecto, no hay
login, contraseña, sesión ni rol administrativo.

### register

Es compatible con los payloads anteriores que no incluyen `action`. Un payload
nuevo usa:

```json
{
  "action": "register",
  "firstName": "Sebastian",
  "lastName": "Viveros",
  "documentNumber": "12345678",
  "eventId": 2,
  "invitedName": "Sebastian"
}
```

La validación conserva el comportamiento actual para nombres, cédulas,
duplicados e IDs. `invitedName` debe coincidir exactamente, después de
normalizar, con el nombre o con el nombre completo del formulario.

Tras registrar, el backend genera un UUID impredecible y guarda:

```text
[id, firstName, lastName, documentNumber, eventId, eventName, accessToken, false, ""]
```

La respuesta incluye `accessToken` y nunca incluye `documentNumber`:

```json
{
  "success": true,
  "code": "REGISTRATION_SUCCESS",
  "id": 28,
  "accessToken": "TOKEN_GENERADO",
  "firstName": "Sebastian",
  "lastName": "Viveros",
  "eventId": 2,
  "eventName": "Novena Bailable",
  "message": "Tu asistencia ha sido confirmada correctamente"
}
```

Cuando la cédula ya existe, el backend también exige coincidencia normalizada
exacta de `FirstName` y `LastName`. Si coinciden y `CheckedIn=false`, devuelve
`REGISTRATION_ALREADY_EXISTS` con el mismo `id`, evento y `accessToken`:

```json
{
  "success": true,
  "code": "REGISTRATION_ALREADY_EXISTS",
  "message": "Ya has registrado tus datos",
  "id": 28,
  "firstName": "Sebastian",
  "lastName": "Viveros",
  "eventId": 2,
  "eventName": "Novena Bailable",
  "accessToken": "TOKEN_EXISTENTE",
  "checkedIn": false
}
```

Esta operación no crea filas, no incrementa el ID y no cambia `CheckedIn` ni
`CheckedInAt`. Si una fila antigua no tiene token, se genera una sola vez dentro
del `LockService`. Una fila que ya tiene token conserva exactamente el mismo
valor.

Si `CheckedIn=true`, se devuelve `GUEST_ALREADY_CHECKED_IN` con la fecha del
ingreso y sin `accessToken`:

```json
{
  "success": true,
  "code": "GUEST_ALREADY_CHECKED_IN",
  "message": "Tu entrada ya fue utilizada",
  "id": 28,
  "firstName": "Sebastian",
  "lastName": "Viveros",
  "eventId": 2,
  "eventName": "Novena Bailable",
  "checkedIn": true,
  "checkedInAt": "FECHA_ISO"
}
```

Si la cédula existe pero nombre o apellido no coinciden, la respuesta es
`REGISTRATION_MISMATCH` con un mensaje genérico. No incluye datos almacenados,
token, estado ni fecha.

Los intentos sobre una cédula ya registrada se limitan temporalmente mediante
`CacheService`. El límite es auxiliar; no autentica al solicitante.

## Recuperación y persistencia local

El frontend guarda únicamente `id`, nombre, apellido, evento, nombre del evento
y token. Nunca guarda la cédula. Ese almacenamiento es una comodidad local, no
autorización.

Al cargar la invitación, cualquier token guardado se consulta mediante `verify`:

- válido: muestra el Digital Access Pass;
- ya utilizado: muestra el estado de ingreso, sin QR ni descarga;
- inválido: elimina el valor local y vuelve a mostrar el formulario;
- error de conexión: conserva el valor local, no muestra el QR y permite
  reintentar;
- verificación deshabilitada: conserva el valor local y muestra servicio no
  disponible.

La información de Google Sheets prevalece sobre el navegador. Un pase recuperado
desde otro dispositivo requiere volver a ingresar nombre, apellido y cédula
correctos; no existe sincronización automática entre dispositivos.

### verify

```json
{
  "action": "verify",
  "accessToken": "TOKEN_ESCANEADO"
}
```

Busca coincidencias exactas y no modifica la hoja. La respuesta válida contiene
solo los datos requeridos por la interfaz. Si el invitado ya ingresó, devuelve
`ALREADY_CHECKED_IN` con la fecha ISO. Un token inexistente devuelve
`INVALID_ACCESS`. No se devuelve la cédula.

### checkIn

```json
{
  "action": "checkIn",
  "accessToken": "TOKEN_ESCANEADO"
}
```

La operación adquiere `LockService`, vuelve a buscar y verificar el registro,
actualiza conjuntamente `CheckedIn` y `CheckedInAt`, ejecuta
`SpreadsheetApp.flush()` y libera el bloqueo en `finally`. Una segunda
solicitud concurrente encuentra el estado ya confirmado y no produce otro
ingreso exitoso.

## Migrar invitados existentes

Los encabezados de columnas G-I deben existir antes de ejecutar la migración.
Desde el editor de Apps Script:

1. Selecciona la función `migrateExistingRegistrations`.
2. Usa **Ejecutar**.
3. Revisa el resumen final de registros procesados, tokens generados, omitidos
   y errores.
4. Ejecuta nuevamente si necesitas comprobar la idempotencia.

La migración:

- conserva IDs y datos personales;
- no sobrescribe tokens existentes;
- inicializa como `false` únicamente los estados vacíos;
- conserva fechas e ingresos previamente registrados;
- no agrega filas;
- usa `LockService`;
- no registra nombres, cédulas ni tokens en los logs.

## Recuperación manual de entradas

La recuperación se realiza por los organizadores directamente en Google Sheets,
en un equipo privado:

1. Localiza el registro en la hoja privada. No uses búsquedas públicas.
2. Copia temporalmente el `AccessToken`.
3. Genera localmente un QR cuyo contenido sea exactamente `ROOFTOP:<AccessToken>`.
   Usa únicamente una herramienta aprobada que funcione sin enviar datos a un
   servidor externo.
4. Verifica el QR antes de entregarlo, elimina archivos temporales y evita que
   el token quede en historial, chat o capturas innecesarias.

No se debe incluir nombre, cédula, ID o URL dentro del QR.

## Pruebas

Antes de escribir en producción, usa una copia privada de la hoja y un proyecto
de Apps Script de prueba. La suite automatizada valida el contrato con mocks y
no escribe en Google Sheets. Comprueba además manualmente:

- primer registro e incremento del ID;
- token persistido en la columna G;
- duplicados de cédula y nombre;
- migración ejecutada dos veces;
- `VERIFICATION_ENABLED=true`, `false` y ausente;
- `verify` válido, inválido y ya utilizado;
- cancelación sin ejecutar `checkIn`;
- confirmación manual e ingreso repetido;
- dos solicitudes de `checkIn` concurrentes;
- error de red durante la confirmación;
- cámara e imagen en Chrome Android y Safari iOS.

No generes registros ficticios ni marques ingresos reales sin autorización.

## Limitaciones de seguridad

- El endpoint de Apps Script es público.
- La ruta `/verification` puede ser descubierta.
- Ocultar la ruta o usar `noindex` no constituye autorización.
- Cualquier persona que posea un `AccessToken` válido puede intentar verificar
  o registrar su ingreso.
- El sistema actual no autentica la identidad del invitado ni del organizador.
- La recuperación mediante nombre, apellido y cédula es una validación básica
  y no garantiza que quien solicita la entrada sea realmente el invitado.
- La hoja y el spreadsheet deben permanecer privados.
- No hay búsquedas públicas por cédula o nombre, listados, logs personales ni
  consultas GET de invitados.
- No se debe compartir el endpoint junto con documentos de prueba.
- No existen secretos administrativos en variables `VITE_`.

Los organizadores usarán Google Sheets como respaldo. Al terminar el evento,
deben establecer `VERIFICATION_ENABLED=false` y conservar o eliminar los datos
según la política de privacidad informada a los invitados.
