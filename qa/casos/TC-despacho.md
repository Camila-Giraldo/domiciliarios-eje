# Casos de prueba — despacho (SPEC-005 v2.2)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila); pendientes de su aprobación.
Alcance: requisitos «Debe» del incremento 1 (docs/mvp.md) y los AC agregados en la revisión S1 que verifican esos RF.
Política de oráculos: todos los resultados salen de una SPEC aprobada (APROBADO) o del contexto (CONFIRMADO), así que ninguno queda como `@supuesto`.
Datos: sintéticos; ningún dato personal real.

## TC-094. SPEC-005/AC-001

Origen: SPEC-005/AC-001
REQ del MVP: SPEC-005/REQ-008
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en el negocio N1 en estado «en preparación».
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando un empleado o administrador del negocio N1 envía la orden de marcar «listo para recoger».

### Resultado esperado
- Entonces el sistema actualiza el estado del pedido a «listo para recoger», registra fecha, hora y el identificador del usuario responsable, y la consola de despacho refleja el nuevo estado.

---

## TC-095. SPEC-005/AC-002

Origen: SPEC-005/AC-002
REQ del MVP: SPEC-005/REQ-008
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «en preparación».
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando un cliente o un domiciliario intenta ejecutar la acción de marcar «listo para recoger».

### Resultado esperado
- Entonces el sistema rechaza la solicitud por falta de permisos y el estado del pedido permanece sin cambios.

---

## TC-096. SPEC-005/AC-003

Origen: SPEC-005/AC-003
REQ del MVP: SPEC-005/REQ-008
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El negocio N1 con pedidos en preparación sin repartidor (tanto originados por clientes como registrados a domicilio por el negocio) y domiciliarios vinculados.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando un administrador de N1 consulta la consola de despacho.

### Resultado esperado
- Entonces el sistema retorna únicamente los pedidos sin repartidor y los repartidores vinculados activamente a N1 con sus respectivos conteos de carga (pendientes, aceptados, recogidos, en camino) y su disponibilidad actual, excluyendo datos de cualquier otro negocio.

---

## TC-097. SPEC-005/AC-004

Origen: SPEC-005/AC-004
REQ del MVP: SPEC-005/REQ-008
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un domiciliario D1 del negocio N1 con tope de carga de 3 pedidos y que cuenta actualmente con 1 pedido aceptado, 1 pedido en estado recogido y 1 asignación pendiente de respuesta (total carga = 3).
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando un empleado de N1 intenta asignarle un nuevo pedido P1.

### Resultado esperado
- Entonces el sistema impide la asignación y muestra un mensaje indicando que el domiciliario alcanzó el cupo máximo permitido.

---

## TC-098. SPEC-005/AC-005

Origen: SPEC-005/AC-005
REQ del MVP: SPEC-005/REQ-008
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 (sea de cliente o registrado a domicilio por el negocio) en estado «listo para recoger» sin repartidor y un domiciliario D1 disponible con carga por debajo de su tope.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando el empleado confirma la asignación a D1.

### Resultado esperado
- Entonces el sistema vincula a D1 de forma atómica en estado pendiente de respuesta, incrementa la carga de D1 y envía una notificación de asignación al Telegram de D1 con botones de aceptar y rechazar.

---

## TC-099. SPEC-005/AC-006

Origen: SPEC-005/AC-006
REQ del MVP: SPEC-005/REQ-008
Técnica: concurrencia (tabla de decisión)
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 sin repartidor.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando el usuario U1 y el usuario U2 intentan asignar a P1 simultáneamente a repartidores distintos.

### Resultado esperado
- Entonces el sistema procesa únicamente la primera solicitud que se procesa primero, asigna el pedido a esa solicitud y responde al otro usuario que el pedido ya fue asignado previamente.

---

## TC-100. SPEC-005/AC-007

Origen: SPEC-005/AC-007
REQ del MVP: SPEC-005/REQ-008
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 asignado en estado pendiente de respuesta al domiciliario D1.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando D1 presiona el botón Aceptar en Telegram dentro del tiempo límite de 3 minutos.

### Resultado esperado
- Entonces el sistema cambia el estado de la asignación a aceptada, confirma a D1 y habilita el pedido en sus servicios asignados.

---

## TC-101. SPEC-005/AC-008

Origen: SPEC-005/AC-008
REQ del MVP: SPEC-005/REQ-008
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 asignado en estado pendiente de respuesta al domiciliario D1.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando D1 presiona el botón Rechazar en Telegram dentro de los 3 minutos.

### Resultado esperado
- Entonces el sistema elimina la asignación, descuenta la carga de D1, deja el pedido P1 en la consola de despacho como sin repartidor y notifica al usuario que realizó la asignación informando del rechazo.

---

## TC-102. SPEC-005/AC-009

Origen: SPEC-005/AC-009
REQ del MVP: SPEC-005/REQ-008
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 asignado al domiciliario D1 en estado pendiente de respuesta a las 10:00:00.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando transcurren más de 3 minutos sin respuesta de D1.

### Resultado esperado
- Entonces el sistema evalúa y expira la asignación a más tardar a las 10:04:00 (máximo 1 minuto de retraso en la detección), remueve a D1 del pedido, restablece la orden sin repartidor en la consola y notifica al usuario asignador sobre la caducidad.

---

## TC-103. SPEC-005/AC-010

Origen: SPEC-005/AC-010
REQ del MVP: SPEC-005/REQ-009
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un domiciliario D1 con el pedido P1 en estado «listo para recoger» (asignado pero no recogido) y el pedido P2 en estado «recogido».
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando D1 cambia su disponibilidad a no disponible y confirma la operación.

### Resultado esperado
- Entonces el sistema actualiza el estado de D1 a no disponible, libera el pedido P1 dejándolo sin repartidor en la consola y notificando al asignador, mientras mantiene el pedido P2 asignado a D1 para su entrega.

---

## TC-104. SPEC-005/AC-011

Origen: SPEC-005/AC-011
REQ del MVP: SPEC-005/REQ-009
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El domiciliario D1 con el pedido P1 asignado activamente.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando D1 consulta el detalle de P1 en el bot.

### Resultado esperado
- Entonces el sistema retorna los productos, nombre, dirección, referencias y teléfono del cliente; cuando el pedido P1 pasa a estado entregado o cancelado y D1 intenta consultar nuevamente el detalle de P1, el sistema deniega el acceso a los datos personales del cliente.

---

## TC-105. SPEC-005/AC-012

Origen: SPEC-005/AC-012
REQ del MVP: SPEC-005/REQ-009
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 asignado al domiciliario D1 en estado «listo para recoger».
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando el cliente o el negocio cancela el pedido P1.

### Resultado esperado
- Entonces el sistema actualiza P1 a cancelado, remueve el pedido de los servicios activos de D1, descuenta la orden de su carga ocupada y envía una notificación automática al Telegram de D1 informando la cancelación del servicio.

---

## TC-106. SPEC-005/AC-013

Origen: SPEC-005/AC-013
REQ del MVP: SPEC-005/REQ-009
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 en estado «listo para recoger» asignado al domiciliario D1.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando D1 selecciona la opción de marcar «recogido» y confirma.

### Resultado esperado
- Entonces el sistema actualiza el estado de P1 a «recogido», registra la fecha, hora y el responsable D1 sin requerir ni solicitar transmisión de ubicación en tiempo real.

---

## TC-107. SPEC-005/AC-014

Origen: SPEC-005/AC-014
REQ del MVP: SPEC-005/REQ-009
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 en estado «recogido» asignado al domiciliario D1.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando el cliente o el negocio intenta cancelar el pedido P1.

### Resultado esperado
- Entonces el sistema rechaza la operación e informa que el pedido ya fue recogido y no se puede cancelar.

---

## TC-108. SPEC-005/AC-017

Origen: SPEC-005/AC-017
REQ del MVP: SPEC-005/REQ-009
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 en estado «listo para recoger» con una asignación pendiente de respuesta del domiciliario D1.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando D1 intenta marcarlo «recogido».

### Resultado esperado
- Entonces el sistema lo rechaza e informa que primero debe aceptar la asignación.

---

## TC-109. SPEC-005/AC-018

Origen: SPEC-005/AC-018
REQ del MVP: SPEC-005/REQ-008
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 v2.2, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido P1 asignado a D1 a las 10:00:00 y pendiente de respuesta.
- Datos de la base: Negocio N1 con tope 3; domiciliarios D1 y D2 disponibles; pedidos P1 y P2 en «listo para recoger».

### Pasos
1. Cuando D1 lo acepta a las 10:02:59.

### Resultado esperado
- Entonces el sistema registra la aceptación.

---

## TC-110. SPEC-005: ningún mensaje ni log expone datos sensibles

Origen: SPEC-005/RNF de seguridad y contexto, reglas críticas del proyecto (datos sensibles)
REQ del MVP: SPEC-005/REQ-008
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

# Incremento 4 (pedidos de un domiciliario suspendido o eliminado)

Diseñados por S2 (realizado por el asistente Claude Code) el 2026-11-28; pendientes de la aprobación de Camila.
Alcance: SPEC-005/REQ-017 (AC-015, AC-016; RF-013, BR-010, CL-006) y SPEC-001/REQ-016 (AC-023, AC-024; RF-023, RF-024, CL-007). Decisiones: DEC-E31, DEC-E70, DEC-E83.

Datos sintéticos: N1 con administrador A1, empleados E1 y E2 y domiciliario D1. Motivo «Ausencias sin aviso».

## TC-193. SPEC-005/AC-016 y SPEC-001/AC-023 (se liberan los pedidos no recogidos)

Origen: SPEC-005/AC-016; SPEC-001/AC-023
REQ del MVP: SPEC-005/REQ-017
Técnica: Tabla de decisión
Oráculo: supuesto (ofertas sin responder)
Origen del oráculo: APROBADO (SPEC-005 RF-013, BR-010; SPEC-001 RF-023, BR-015) y CONFIRMADO (DEC-E70, DEC-E31)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Precondiciones
- P1 «en preparación» asignado a D1 por E1 (aceptado); P2 «listo para recoger» asignado a D1 por E2 (aceptado); P3 «listo para recoger» ofrecido a D1 por E1 sin responder.

### Pasos
1. A1 suspende a D1 con motivo y confirma. (Variante: lo elimina.)

### Resultado esperado
- La suspensión (o eliminación) se aplica.
- P1, P2 y P3 quedan sin domiciliario, con la asignación «liberada» y su estado sin cambio («en preparación» o «listo para recoger»).
- E1 recibe un aviso de liberación por P1 y por P3; E2 por P2. D1 recibe el aviso con el motivo.

---

## TC-194. SPEC-005/AC-015 y SPEC-001/AC-024 (bloqueo con un pedido en sus manos)

Origen: SPEC-005/AC-015; SPEC-001/AC-024
REQ del MVP: SPEC-005/REQ-017
Técnica: Tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-005 RF-013, BR-010; SPEC-001 RF-024) y CONFIRMADO (DEC-E83)
@supuesto: no

### Pasos y resultado esperado
| Pedido de D1 | Acción de A1 | Resultado |
|---|---|---|
| P1 «recogido» | Suspender | rechazado: no se puede mientras tenga un pedido en curso |
| P1 «en camino» | Eliminar | rechazado: no se puede mientras tenga un pedido en curso |
| P1 «recogido» y P2 «listo para recoger» | Suspender | rechazado; P2 sigue asignado a D1 |
| P1 «entregado» | Suspender | aplicado |

- En los rechazos la vinculación de D1 no cambia y no se envían avisos de liberación.

---

## TC-195. SPEC-001/CL-007 (suspender justo cuando marca «recogido»)

Origen: SPEC-001/AC-024 (CL-007; RNF-003)
REQ del MVP: SPEC-005/REQ-017
Técnica: Concurrencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 CL-007; SPEC-005 BR-010)
@supuesto: no

### Pasos
1. Al mismo tiempo, A1 suspende a D1 y D1 marca «recogido» su pedido P2 «listo para recoger» (se repite 20 veces).

### Resultado esperado
- En cada repetición pasa una sola de las dos: o D1 queda suspendido y P2 liberado (y «recogido» se rechaza), o P2 queda «recogido» y la suspensión se rechaza. Nunca queda D1 suspendido con P2 «recogido».
