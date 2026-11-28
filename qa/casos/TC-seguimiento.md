# Casos de prueba — seguimiento (SPEC-006 v1.4)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila); pendientes de su aprobación.
Alcance: requisitos «Debe» del incremento 1 (docs/mvp.md) y los AC agregados en la revisión S1 que verifican esos RF.
Política de oráculos: todos los resultados salen de una SPEC aprobada (APROBADO) o del contexto (CONFIRMADO), así que ninguno queda como `@supuesto`.
Datos: sintéticos; ningún dato personal real.

## TC-113. SPEC-006/AC-050

Origen: SPEC-006/AC-050
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «recogido» asignado al domiciliario D1 del negocio N1.
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando D1 no posee ningún otro pedido en estado «en camino», transmite su ubicación en tiempo real en Telegram y cuenta con el consentimiento de ubicación firmado (el cual incluye la cláusula de difusión en chats y servicio de mapas), si inicia el cambio a «en camino».

### Resultado esperado
- Entonces el sistema le solicita confirmación previa antes de ejecutar la operación (Verifica RF-050, BR-020, BR-021, BR-028, HU-026, HU-046).

---

## TC-114. SPEC-006/AC-051

Origen: SPEC-006/AC-051
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El domiciliario D1 confirma pasar el pedido a «en camino».
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando el sistema procesa la solicitud.

### Resultado esperado
- Entonces actualiza el estado a «en camino», registra fecha, hora y responsable, envía la notificación al cliente con el enlace a la Mini App e inicia el envío del mensaje de ubicación en tiempo real en los chats de Telegram autorizados (Verifica RF-051, RF-052, RF-053, RF-062, HU-026, HU-045).

---

## TC-115. SPEC-006/AC-052

Origen: SPEC-006/AC-052
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «recogido» asignado a D1.
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando D1 intenta cambiar el estado a «en camino» sin transmitir su ubicación en vivo.

### Resultado esperado
- Entonces el sistema rechaza la operación, mantiene el pedido en «recogido» e informa el requisito faltante (Verifica BR-020, HU-026).

---

## TC-116. SPEC-006/AC-053

Origen: SPEC-006/AC-053
REQ del MVP: SPEC-006/REQ-010
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido del negocio N1 asignado al domiciliario D1.
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando un usuario con rol de cliente o un domiciliario D2 intenta cambiar el estado a «en camino».

### Resultado esperado
- Entonces el sistema rechaza la solicitud y no modifica los datos del pedido (Verifica BR-021, HU-026).

---

## TC-117. SPEC-006/AC-054

Origen: SPEC-006/AC-054
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «en camino» asignado a D1 con forma de pago de tipo transferencia.
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando D1 marca el pedido como «entregado» y confirma la acción.

### Resultado esperado
- Entonces el sistema pasa el pedido al estado final «entregado», registra fecha, hora y responsable, suspende la ubicación para el cliente en chats y mapa, libera 1 cupo de carga de D1 y notifica la entrega al cliente (Verifica RF-054, BR-022, BR-026, HU-027).

---

## TC-118. SPEC-006/AC-055

Origen: SPEC-006/AC-055
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «en camino» asignado a D1.
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando D1 selecciona registrar novedad, elige una opción del catálogo («cliente ausente», «dirección no encontrada», «cliente rechaza el pedido» u «otro motivo» con texto breve) y confirma.

### Resultado esperado
- Entonces el sistema actualiza el pedido a «con novedad», detiene el seguimiento para el cliente, libera la carga de D1 y notifica con detalles al administrador y empleado (Verifica RF-055, BR-022, BR-026, HU-028).

---

## TC-119. SPEC-006/AC-056

Origen: SPEC-006/AC-056
REQ del MVP: SPEC-006/REQ-010
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido que ya se encuentra en estado final («entregado», «con novedad», «rechazado» o «cancelado»).
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando un usuario intenta modificar su estado o registrar una novedad.

### Resultado esperado
- Entonces el sistema rechaza la acción informando que el servicio finalizó (Verifica BR-022, HU-028).

---

## TC-120. SPEC-006/AC-059

Origen: SPEC-006/AC-059
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente C1 con un pedido propio en estado «en camino».
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando abre la Mini App.

### Resultado esperado
- Entonces el sistema muestra el mapa interactivo presentando únicamente la posición del domiciliario asignado y el punto de entrega (Verifica RF-057, BR-023, HU-030).

---

## TC-121. SPEC-006/AC-066

Origen: SPEC-006/AC-066
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «en camino» asignado a D1 cuya forma de pago es cobrada al entregar (efectivo o datáfono).
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando D1 marca como «entregado».

### Resultado esperado
- Entonces el sistema exige confirmar «cobrado», y al confirmar, registra el estado final «entregado» con la marca de cobro, libera la carga de D1 y notifica al cliente (Verifica RF-054, BR-027, HU-027).

---

## TC-122. SPEC-006/AC-067

Origen: SPEC-006/AC-067
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El domiciliario D1 que ya posee un pedido P1 en estado «en camino».
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando intenta pasar un pedido P2 (en estado «recogido») al estado «en camino».

### Resultado esperado
- Entonces el sistema rechaza el cambio, mantiene P2 en «recogido» e informa que debe finalizar P1 antes de iniciar un nuevo recorrido (Verifica BR-028, RNF-011, HU-046).

---

## TC-123. SPEC-006/AC-070

Origen: SPEC-006/AC-070
REQ del MVP: SPEC-006/REQ-010
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 v1.4, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un domiciliario D1 que no ha aceptado la versión del consentimiento de ubicación que incluye la cláusula de difusión de su posición en chats de Telegram y envío de coordenadas al servicio de mapas.
- Datos de la base: Pedido P1 «recogido» de N1 asignado a D1; ubicación sintética 5.0680,-75.5170; cliente C1 por el bot.

### Pasos
1. Cuando intenta pasar un pedido a «en camino».

### Resultado esperado
- Entonces el sistema le despliega el texto de autorización y le impide iniciar ruta hasta que presione el botón de aceptación (Verifica RF-050, BR-020, HU-026).

---

## TC-124. SPEC-006: ningún mensaje ni log expone datos sensibles

Origen: SPEC-006/RNF de seguridad y contexto, reglas críticas del proyecto (datos sensibles)
REQ del MVP: SPEC-006/REQ-010
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: CONFIRMADO (proyecto.json, datos sensibles; contexto 3.3)
@supuesto: no

### Precondiciones
- Se ejecutaron los flujos de los casos anteriores de este módulo con los datos sintéticos.

### Pasos
1. Revisar todos los mensajes enviados por el bot y las líneas de log generadas durante esos flujos.

### Resultado esperado
- Ningún mensaje dirigido a un usuario no autorizado ni ninguna línea de log contiene el teléfono, la dirección exacta, el Telegram ID del cliente ni coordenadas del domiciliario (se buscan los valores sintéticos +57 300 000 00xx, 900000xxx y las coordenadas de prueba).
