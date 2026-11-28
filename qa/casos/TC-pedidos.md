# Casos de prueba — pedidos (SPEC-004 v1.3)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila); pendientes de su aprobación.
Alcance: requisitos «Debe» del incremento 1 (docs/mvp.md) y los AC agregados en la revisión S1 que verifican esos RF.
Política de oráculos: todos los resultados salen de una SPEC aprobada (APROBADO) o del contexto (CONFIRMADO), así que ninguno queda como `@supuesto`.
Datos: sintéticos; ningún dato personal real.

## TC-068. SPEC-004/AC-001

Origen: SPEC-004/AC-001
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Una persona no registrada accede mediante el enlace o QR de clientes del negocio.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando inicia la interacción.

### Resultado esperado
- Entonces el sistema le presenta la opción «Leer autorización» (para visualizar el texto legal completo en el bot o Mini App) y le exige la aceptación explícita declarando «soy mayor de 18 años» antes de permitir compartir datos (RF-001, RF-002; BR-001, BR-009).

---

## TC-069. SPEC-004/AC-002

Origen: SPEC-004/AC-002
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- La persona presiona el botón de aceptar la autorización con la declaración de ser mayor de 18 años.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el sistema guarda el registro.

### Resultado esperado
- Entonces almacena la fecha, hora exacta y versión del texto aceptado (RF-002; BR-009).

---

## TC-070. SPEC-004/AC-003

Origen: SPEC-004/AC-003
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- La persona intenta registrar su contacto enviando un texto manual en el chat de Telegram.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando se procesa el mensaje.

### Resultado esperado
- Entonces el sistema rechaza el texto y exige presionar el botón nativo de Telegram (RF-003).

---

## TC-071. SPEC-004/AC-004

Origen: SPEC-004/AC-004
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- La persona presiona el botón nativo de Telegram para compartir contacto.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el sistema lo recibe.

### Resultado esperado
- Entonces registra el número telefónico verificado y vincula a la persona como cliente exclusivo de ese negocio (RF-003; BR-001).

---

## TC-072. SPEC-004/AC-005

Origen: SPEC-004/AC-005
REQ del MVP: SPEC-004/REQ-006
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente registrado en el negocio A entra por el enlace del negocio B.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando inicia interacción en B.

### Resultado esperado
- Entonces el sistema le solicita aceptar la autorización de privacidad (con lectura completa y mayoría de edad) y compartir su contacto nuevamente para el negocio B (RF-001, RF-003; BR-001, BR-009; CL-004).

---

## TC-073. SPEC-004/AC-006

Origen: SPEC-004/AC-006
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente inicia un pedido en un negocio con suscripción vencida.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando ingresa al flujo de compra.

### Resultado esperado
- Entonces el sistema le impide continuar e informa que el negocio no está recibiendo pedidos temporalmente (RF-006).

---

## TC-074. SPEC-004/AC-007

Origen: SPEC-004/AC-007
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente intenta hacer un pedido fuera del horario de atención o en un día festivo no laboral del negocio.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando inicia la solicitud.

### Resultado esperado
- Entonces el sistema le informa que el negocio está cerrado, le muestra sus horarios y no permite continuar (RF-007; CL-001).

---

## TC-075. SPEC-004/AC-008

Origen: SPEC-004/AC-008
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente selecciona un barrio que no está en la lista de cobertura del negocio.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando intenta avanzar en el pedido.

### Resultado esperado
- Entonces el sistema rechaza la solicitud e informa que no hay entregas en esa ubicación (RF-008).

---

## TC-076. SPEC-004/AC-009

Origen: SPEC-004/AC-009
REQ del MVP: SPEC-004/REQ-006
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente navega por categorías de productos activos y selecciona una zona con tarifa de $5.000 COP.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando avanza al resumen.

### Resultado esperado
- Entonces el sistema calcula el valor total sumando el monto de los productos seleccionados más los $5.000 COP de domicilio (RF-004, RF-005; BR-002).

---

## TC-077. SPEC-004/AC-010

Origen: SPEC-004/AC-010
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente completa la selección de productos, barrio, dirección escrita, pin de ubicación nativo de Telegram y forma de pago configurada por el negocio.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando presiona enviar pedido.

### Resultado esperado
- Entonces el sistema le muestra el resumen total y le exige confirmación antes de formalizar la solicitud (RF-004; BR-003).

---

## TC-078. SPEC-004/AC-011

Origen: SPEC-004/AC-011
REQ del MVP: SPEC-004/REQ-006
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El cliente confirma el resumen de su pedido y cumple todas las validaciones.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el sistema lo procesa.

### Resultado esperado
- Entonces crea el pedido en estado «recibido» vinculando las coordenadas del pin de ubicación como punto de entrega, registra fecha, hora y cliente como responsable, y notifica al administrador y a los empleados del negocio (RF-010, RF-018).

---

## TC-079. SPEC-004/AC-012

Origen: SPEC-004/AC-012
REQ del MVP: SPEC-004/REQ-006
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente que envía un pedido idéntico al anterior en el mismo negocio en un lapso menor o igual a 5 minutos.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el sistema procesa la orden.

### Resultado esperado
- Entonces detiene el registro y muestra un aviso de posible duplicidad exigiendo confirmación (RF-009; BR-004; CL-005).

---

## TC-080. SPEC-004/AC-013

Origen: SPEC-004/AC-013
REQ del MVP: SPEC-004/REQ-006
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un aviso de posible duplicado por ventana de 5 minutos.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el cliente elige cancelar la orden.

### Resultado esperado
- Entonces el sistema descarta la nueva solicitud sin alterar los pedidos ya registrados (RF-009; BR-004).

---

## TC-081. SPEC-004/AC-014

Origen: SPEC-004/AC-014
REQ del MVP: SPEC-004/REQ-007
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «recibido».
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el administrador o empleado selecciona confirmar el pedido y responde afirmativamente a la confirmación previa.

### Resultado esperado
- Entonces el sistema cambia el estado a «en preparación», guarda fecha, hora y responsable, y notifica al cliente con el total a pagar (RF-011; BR-005).

---

## TC-082. SPEC-004/AC-015

Origen: SPEC-004/AC-015
REQ del MVP: SPEC-004/REQ-007
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «recibido».
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el administrador o empleado selecciona rechazar el pedido y confirma la acción.

### Resultado esperado
- Entonces el sistema cambia el estado a «rechazado», guarda fecha, hora y responsable, y notifica al cliente el rechazo (RF-012; BR-005).

---

## TC-083. SPEC-004/AC-016

Origen: SPEC-004/AC-016
REQ del MVP: SPEC-004/REQ-007
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario con rol Domiciliario.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando intenta confirmar, rechazar o cancelar un pedido.

### Resultado esperado
- Entonces el sistema deniega la acción por falta de permisos (RNF-001; BR-005).

---

## TC-084. SPEC-004/AC-017

Origen: SPEC-004/AC-017
REQ del MVP: SPEC-004/REQ-007
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «recibido», «en preparación» o «listo para recoger».
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el cliente o un empleado/administrador solicita cancelar y confirma la acción antes de que pase al estado «recogido».

### Resultado esperado
- Entonces el sistema cambia el estado a «cancelado», registra fecha, hora y responsable, y notifica a la otra parte (RF-013, RF-014; BR-005).

---

## TC-085. SPEC-004/AC-018

Origen: SPEC-004/AC-018
REQ del MVP: SPEC-004/REQ-007
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido que pasó al estado «recogido» o «en camino».
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el cliente, administrador o empleado intenta cancelarlo.

### Resultado esperado
- Entonces el sistema deniega la acción e informa que debe tratarse directamente como novedad o entregarse normalmente (RF-015; BR-005; CL-002).

---

## TC-086. SPEC-004/AC-019

Origen: SPEC-004/AC-019
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente que envía un pedido cuyos productos seleccionados cambiaron a agotado o desactivado durante el armado.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando confirma el envío.

### Resultado esperado
- Entonces el sistema detiene el registro en «recibido» y notifica al cliente para que modifique el carrito (RF-016; BR-008).

---

## TC-087. SPEC-004/AC-020

Origen: SPEC-004/AC-020
REQ del MVP: SPEC-004/REQ-006
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente en un negocio con valor mínimo de compra de $10.000 COP.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando intenta enviar un pedido cuyos productos suman $9.999 COP.

### Resultado esperado
- Entonces el sistema bloquea el envío e informa que no se alcanza la compra mínima (RF-017; BR-007; CL-006).

---

## TC-088. SPEC-004/AC-021

Origen: SPEC-004/AC-021
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente en el proceso de armado del pedido.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando intenta enviar la solicitud sin adjuntar el pin de ubicación de Telegram.

### Resultado esperado
- Entonces el sistema detiene el registro e informa que el pin de ubicación es obligatorio (RF-018; CL-007).

---

## TC-089. SPEC-004/AC-024

Origen: SPEC-004/AC-024
REQ del MVP: SPEC-004/REQ-006
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido del negocio N1.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el sistema envía cualquier notificación de ese pedido a un usuario distinto del cliente y del domiciliario asignado (administrador, empleados u otro).

### Resultado esperado
- Entonces el mensaje no contiene el teléfono, la dirección exacta ni el nombre del cliente.

---

## TC-090. SPEC-004/AC-026

Origen: SPEC-004/AC-026
REQ del MVP: SPEC-004/REQ-006
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un cliente que envía un pedido idéntico a los 5 minutos y 1 segundo del anterior.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el sistema lo procesa.

### Resultado esperado
- Entonces no lo marca como posible duplicado y lo registra.

---

## TC-091. SPEC-004/AC-027

Origen: SPEC-004/AC-027
REQ del MVP: SPEC-004/REQ-006
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio con valor mínimo de $10.000 COP.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando el cliente envía un pedido cuyos productos suman exactamente $10.000 COP.

### Resultado esperado
- Entonces el sistema permite el envío.

---

## TC-092. SPEC-004/AC-028

Origen: SPEC-004/AC-028
REQ del MVP: SPEC-004/REQ-006
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-004 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio que abre a las 08:00.
- Datos de la base: Negocio N1 con zona «Barrio Prueba 1» ($5.000), mínimo $10.000, horario 08:00-20:00; cliente C1 (900000031, +57 300 000 0031); pin sintético 5.0700,-75.5100.

### Pasos
1. Cuando un cliente inicia un pedido a las 07:59.

### Resultado esperado
- Entonces el sistema le informa que está cerrado; cuando lo inicia a las 08:00, entonces le permite continuar.

---

## TC-093. SPEC-004: ningún mensaje ni log expone datos sensibles

Origen: SPEC-004/RNF de seguridad y contexto, reglas críticas del proyecto (datos sensibles)
REQ del MVP: SPEC-004/REQ-006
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
