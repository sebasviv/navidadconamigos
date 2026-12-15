# RSVP con Google Apps Script

## Alcance

`Code.gs` implementa el endpoint público de registro para la hoja `Registrations`.
La hoja debe conservar sus seis columnas existentes:

1. `id`
2. `FirstName`
3. `LastName`
4. `DocumentNumber`
5. `EventId`
6. `EventName`

No se necesitan hojas ni columnas nuevas. Los eventos se resuelven dentro de Apps
Script: `1` corresponde a `Anderson Fest` y `2` a `Novena Bailable`.

El parámetro `para` es necesario para el registro y puede contener el nombre o
el nombre completo. Se compara exactamente, tras normalizar, con el nombre
introducido o con la combinación de nombre y apellido. El formulario siempre
solicita y guarda ambos campos.

## Actualizar la implementación

1. Abre el proyecto existente de Google Apps Script asociado al deployment actual.
2. Conserva las propiedades de script `GOOGLE_SHEETS_ID` y
   `REGISTRATIONS_SHEET`. No las elimines ni vuelvas a solicitar sus valores.
3. Reemplaza el contenido del archivo del editor con `Code.gs`.
4. Guarda el proyecto y ejecuta `testConnection()`.
5. Autoriza el acceso únicamente si Apps Script lo solicita. El resultado debe
   indicar `success: true` y el nombre de la hoja configurada.
6. En **Implementar > Administrar implementaciones**, edita la implementación web
   existente y selecciona **Nueva versión**.
7. Conserva el mismo endpoint y despliega. De esta forma
   `VITE_RSVP_API_URL` puede seguir apuntando a la URL actual.

No crees una segunda implementación con una URL distinta a menos que esa sea la
intención. La aplicación obtiene la URL exclusivamente desde
`VITE_RSVP_API_URL`.

## Configuración del frontend

Define la variable en `.env.local` para desarrollo y en el sistema de variables
de Firebase/CI usado al compilar:

```text
VITE_RSVP_API_URL=https://script.google.com/macros/s/...
```

El repositorio no incluye el valor real. Vite incrusta esta variable pública en
el build; nunca coloques credenciales privadas en una variable `VITE_`.

## Pruebas

Para validar una escritura sin afectar producción, usa una copia privada del
Google Sheet y un proyecto de Apps Script de prueba. Actualiza las propiedades de
ese entorno de prueba y verifica:

- primer registro con ID 1;
- incremento después de ordenar, agregar espacios o eliminar una fila;
- duplicados con la misma cédula dentro del mismo evento;
- duplicados con la misma cédula entre los dos eventos;
- nombre y apellido correctos, con tildes, ñ, mayúsculas y nombres compuestos;
- nombres distintos, cédulas con letras, documentos de longitud inválida y
  eventos inválidos;
- solicitudes simultáneas.

La suite de frontend usa mocks y no escribe en Google Sheets. No envíes registros
de prueba al documento de producción sin autorización.

La implementación conserva el contador `LAST_REGISTRATION_ID` en las propiedades
del script para no reutilizar IDs eliminados. El contador y el máximo ID de la
hoja se comparan dentro del bloqueo.

## Limitaciones de seguridad

- El endpoint web es público.
- La validación entre los datos ingresados y los query params no autentica al
  invitado. Los parámetros pueden modificarse y alguien puede hacer solicitudes
  directas al endpoint.
- La hoja y el spreadsheet deben permanecer privados.
- No se debe compartir ni registrar el endpoint junto con documentos de prueba.
- No se almacenan consentimientos ni evidencia persistente de consentimiento en
  Google Sheets; la aceptación se solicita en la interfaz antes del envío.
- La validación del formato de la cédula no demuestra que el documento exista ni
  que pertenezca legalmente a la persona invitada.
