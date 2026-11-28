# Casos de prueba — seguimiento (SPEC-006 v1.4)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila); pendientes de su aprobación.
Alcance: requisitos «Debe» del incremento 1 (docs/mvp.md) y los AC agregados en la revisión S1 que verifican esos RF.
Política de oráculos: todos los resultados salen de una SPEC aprobada (APROBADO) o del contexto (CONFIRMADO), así que ninguno queda como `@supuesto`.
Datos: sintéticos; ningún dato personal real.

## TC-111. SPEC-006/AC-050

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

## TC-112. SPEC-006/AC-051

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

## TC-113. SPEC-006/AC-052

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

## TC-114. SPEC-006/AC-053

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

## TC-115. SPEC-006/AC-054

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

## TC-116. SPEC-006/AC-055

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

## TC-117. SPEC-006/AC-056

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

## TC-118. SPEC-006/AC-066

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

## TC-119. SPEC-006/AC-067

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

## TC-120. SPEC-006: ningún mensaje ni log expone datos sensibles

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

---

# Incremento 3 (seguimiento visual y en los chats)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila) el 2026-11-28; aprobados por Camila el 2026-11-28.
Alcance: SPEC-006/REQ-011 (AC-059 a AC-063, AC-068 y el enlace al mapa de AC-051, DEC-E101) y SPEC-006/REQ-012 (AC-057, AC-058, AC-069 a AC-073). Decisiones: DEC-E73, DEC-E93, DEC-E95, DEC-E116.
Datos sintéticos: negocio N1 con administrador A1 (900000002), empleado E1 (900000021), domiciliarios D1 (900000011) y D2 (900000012); clientes C1 (900000031, +57 300 000 0031) y C2 (900000032) de N1; negocio N2 con administrador A2 (900000003). Punto de entrega 5.0700,-75.5100; ubicación sintética del domiciliario 5.0680,-75.5170. Reloj: 2026-12-01 10:00 (Colombia).
Los pedidos registrados por el negocio (AC-071, AC-072) se crean directamente en la base con origen «REGISTRADO_NEGOCIO» y un teléfono de contacto: el registro por el negocio es del incremento 4 (SPEC-009).

## TC-148. SPEC-006/AC-051 (enlace al mapa en el aviso «en camino»)

Origen: SPEC-006/AC-051
REQ del MVP: SPEC-006/REQ-011
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-053) y CONFIRMADO (DEC-E101)
@supuesto: no

### Precondiciones
- Pedido P1 de C1 por el bot, recogido por D1 con ubicación en vivo y consentimiento vigente.

### Pasos
1. D1 pasa P1 a «en camino».

### Resultado esperado
- C1 recibe el aviso «en camino» con un botón que abre el mapa de su pedido en la Mini App.

---

## TC-149. SPEC-006/AC-059 (mapa del cliente)

Origen: SPEC-006/AC-059
REQ del MVP: SPEC-006/REQ-011
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-057, BR-023)
@supuesto: no

### Precondiciones
- P1 de C1 «en camino» con D1; D2 también tiene otro pedido en camino de C2.

### Pasos
1. C1 consulta el seguimiento de P1.

### Resultado esperado
- Recibe solo: el estado «en camino», la posición de D1 con su hora y el punto de entrega de P1.
- No recibe la posición de D2 ni datos de otros pedidos o clientes.

---

## TC-150. SPEC-006/AC-060 (mapa inhabilitado fuera de «en camino»)

Origen: SPEC-006/AC-060
REQ del MVP: SPEC-006/REQ-011
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 BR-023)
@supuesto: no

### Precondiciones
- P1 de C1 en «recogido», luego «entregado»; P2 de C1 «con novedad».

### Pasos
1. C1 consulta el seguimiento de cada pedido en cada estado.

### Resultado esperado
- Antes de «en camino» la respuesta no trae la posición del domiciliario.
- En «entregado» o «con novedad» la respuesta indica servicio finalizado y no trae la posición.

---

## TC-151. SPEC-006/AC-061 (pedido ajeno)

Origen: SPEC-006/AC-061
REQ del MVP: SPEC-006/REQ-011
Técnica: partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RNF-010, BR-024)
@supuesto: no

### Precondiciones
- P2 de C2 en N1 y P3 de un cliente de N2, ambos «en camino».

### Pasos
1. C1 pide el seguimiento de P2 y de P3.

### Resultado esperado
- Ambos se rechazan con SIN_PERMISO, sin datos de ubicación.

---

## TC-152. SPEC-006/AC-062 (monitoreo del negocio)

Origen: SPEC-006/AC-062
REQ del MVP: SPEC-006/REQ-011
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-058, BR-024)
@supuesto: no

### Precondiciones
- D1 y D2 de N1 con un pedido «en camino» cada uno; un domiciliario de N2 también en camino.

### Pasos
1. A1 y E1 abren el monitoreo de N1.

### Resultado esperado
- Ven a D1 y D2 con su nombre, el número de su pedido, su última posición y la hora de esa posición; no ven al domiciliario de N2.

---

## TC-153. SPEC-006/AC-063 (monitoreo sin permiso)

Origen: SPEC-006/AC-063
REQ del MVP: SPEC-006/REQ-011
Técnica: partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 BR-024)
@supuesto: no

### Pasos
1. D1, C1 y A2 piden el monitoreo de N1.

### Resultado esperado
- Los tres reciben SIN_PERMISO.

---

## TC-154. SPEC-006/AC-068 (ruta del domiciliario) y aviso de rutas de Mapbox

Origen: SPEC-006/AC-068
REQ del MVP: SPEC-006/REQ-011
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-061) y CONFIRMADO (DEC-E116)
@supuesto: no

### Precondiciones
- P1 «en camino» con D1; D1 envió su ubicación en vivo.

### Pasos
1. D1 pide su vista de ruta de P1.
2. D1 abre la Mini App en esa vista.

### Resultado esperado
- Paso 1: recibe su propia posición como origen y el punto de entrega de P1 como destino.
- Paso 2: la Mini App pide a la API de rutas el camino entre esos dos puntos, lo dibuja en el mapa y muestra el aviso de que las indicaciones no reemplazan la información de la vía y se deben cumplir las normas de tránsito.

---

## TC-155. SPEC-006/AC-057 y AC-073 (señal interrumpida)

Origen: SPEC-006/AC-057
REQ del MVP: SPEC-006/REQ-012
Técnica: valores límite
Oráculo: definitivo para el umbral; supuesto para avisar una sola vez y pedir la reactivación al domiciliario
Origen del oráculo: APROBADO (SPEC-006 RF-056, BR-030, AC-073, CL-010); interpretación de S2: una alerta por interrupción
@supuesto: sí

### Precondiciones
- P1 «en camino» con D1; última ubicación recibida a las 10:00:00.

### Pasos
1. La revisión de cada minuto corre a las 10:01:59.
2. Corre a las 10:02:00.
3. Corre de nuevo a las 10:03:00 sin ubicación nueva.
4. D1 marca P1 como entregado.

### Resultado esperado
- Paso 1: no hay alerta.
- Paso 2: P1 sigue «en camino»; queda registrada la interrupción con la última posición y su hora (10:00:00); A1 y E1 reciben la alerta de señal perdida con el número del pedido y esa hora; D1 recibe el aviso de que reactive su ubicación en tiempo real.
- Paso 3: no se repite la alerta.
- Paso 4: se permite.

---

## TC-156. SPEC-006/AC-058 (reactivación)

Origen: SPEC-006/AC-058
REQ del MVP: SPEC-006/REQ-012
Técnica: transición de estados
Oráculo: definitivo para la reanudación; supuesto para el aviso al personal
Origen del oráculo: APROBADO (SPEC-006 RF-056); interpretación de S2: se avisa al personal que la señal volvió
@supuesto: sí

### Precondiciones
- P1 con la señal registrada como interrumpida.

### Pasos
1. D1 vuelve a enviar su ubicación en vivo.

### Resultado esperado
- Se borra la marca de interrupción, P1 sigue «en camino» sin reiniciarse, los mensajes de ubicación de los chats se actualizan con la nueva posición, el seguimiento de la Mini App la muestra y A1 y E1 reciben el aviso de señal recuperada.

---

## TC-157. SPEC-006/AC-069 (ubicación en vivo en los chats)

Origen: SPEC-006/AC-069
REQ del MVP: SPEC-006/REQ-012
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 RF-062, BR-024, BR-029) y CONFIRMADO (DEC-E73)
@supuesto: no

### Precondiciones
- P1 de C1 por el bot, recogido por D1; personal de N1: A1 y E1; personal de N2: A2.

### Pasos
1. D1 pasa P1 a «en camino».
2. D1 envía dos ubicaciones nuevas.
3. D1 marca P1 como entregado.

### Resultado esperado
- Paso 1: C1, A1 y E1 reciben cada uno un mensaje de ubicación en tiempo real con la posición de D1; D1 y A2 no.
- Paso 2: cada ubicación nueva actualiza esos tres mensajes.
- Paso 3: se detiene la transmisión en los tres mensajes y las ubicaciones posteriores ya no los actualizan.

---

## TC-158. SPEC-006/AC-070 (consentimiento de ubicación vigente)

Origen: SPEC-006/AC-070
REQ del MVP: SPEC-006/REQ-012
Técnica: tabla de decisión
Oráculo: definitivo para el bloqueo; supuesto para la versión mínima
Origen del oráculo: APROBADO (SPEC-006 RF-050, BR-020); interpretación de S2: la versión v1 del texto ya incluye la difusión en chats y el envío al servicio de mapas, así que se exige v1 o posterior
@supuesto: sí

### Precondiciones
- D1 con el consentimiento de ubicación en una versión anterior (v0); P1 recogido; ubicación en vivo enviada.

### Pasos
1. D1 intenta pasar P1 a «en camino».
2. D1 acepta el texto vigente de ubicación.
3. D1 intenta de nuevo.

### Resultado esperado
- Paso 1: se rechaza con CONSENTIMIENTO_REQUERIDO y la respuesta trae el texto completo vigente para aceptarlo.
- Paso 2: queda una autorización de ubicación v1 con fecha, hora y copia del texto.
- Paso 3: se permite.

---

## TC-159. SPEC-006/AC-071 (pedido del negocio sin cliente en Telegram)

Origen: SPEC-006/AC-071
REQ del MVP: SPEC-006/REQ-012
Técnica: partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 BR-029, CL-012)
@supuesto: no

### Precondiciones
- P4 de N1 con origen «registrado por el negocio» y teléfono de contacto +57 300 000 0099, que no es de ningún cliente de N1.

### Pasos
1. D1 pasa P4 a «en camino» y envía una ubicación.

### Resultado esperado
- Solo A1 y E1 reciben y ven actualizado el mensaje de ubicación; ningún cliente recibe mensajes.

---

## TC-160. SPEC-006/AC-072 (pedido del negocio con cliente en Telegram)

Origen: SPEC-006/AC-072
REQ del MVP: SPEC-006/REQ-012
Técnica: partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-006 BR-029) y CONFIRMADO (DEC-E93)
@supuesto: no

### Precondiciones
- P5 de N1 registrado por el negocio con el teléfono +57 300 000 0031, que es el de C1 en N1. Otra cuenta, C3 (900000033), tiene ese mismo número registrado como cliente de N2, no de N1.

### Pasos
1. D1 pasa P5 a «en camino».

### Resultado esperado
- C1 recibe el aviso «en camino» y el mensaje de ubicación en vivo igual que en un pedido del bot; C3 no recibe nada.

---

## TC-161. SPEC-006: los logs y los mensajes no exponen la ubicación fuera de quienes la pueden ver

Origen: SPEC-006 BR-024 y reglas críticas del proyecto (ubicación en tiempo real)
REQ del MVP: SPEC-006/REQ-012
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: CONFIRMADO (proyecto.json, datos sensibles; contexto 3.3)
@supuesto: no

### Pasos
1. Revisar los logs y los mensajes de los casos TC-155 a TC-160.

### Resultado esperado
- Ninguna línea de log contiene coordenadas del domiciliario ni el teléfono o el Telegram ID del cliente.
- Las alertas de señal al personal no contienen datos del cliente.
