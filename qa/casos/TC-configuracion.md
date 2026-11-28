# Casos de prueba — configuracion (SPEC-002 v1.6)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila); pendientes de su aprobación.
Alcance: requisitos «Debe» del incremento 1 (docs/mvp.md) y los AC agregados en la revisión S1 que verifican esos RF.
Política de oráculos: todos los resultados salen de una SPEC aprobada (APROBADO) o del contexto (CONFIRMADO), así que ninguno queda como `@supuesto`.
Datos: sintéticos; ningún dato personal real.

## TC-026. SPEC-002/AC-001

Origen: SPEC-002/AC-001
REQ del MVP: SPEC-002/REQ-003
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario autenticado con rol de Administrador del negocio A.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando actualiza el nombre comercial, la dirección física y el teléfono de contacto de su establecimiento ingresando valores válidos.

### Resultado esperado
- Entonces el sistema almacena los datos y confirma la operación.

---

## TC-027. SPEC-002/AC-002

Origen: SPEC-002/AC-002
REQ del MVP: SPEC-002/REQ-003
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario autenticado como Administrador del negocio A.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando intenta modificar la configuración comercial o de zonas del negocio B.

### Resultado esperado
- Entonces el sistema rechaza la petición y los datos de B no sufren modificaciones.

---

## TC-028. SPEC-002/AC-003

Origen: SPEC-002/AC-003
REQ del MVP: SPEC-002/REQ-003
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario con rol de Empleado o Domiciliario.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando intenta acceder o enviar cambios a la configuración operativa del negocio.

### Resultado esperado
- Entonces el sistema deniega el acceso informando que solo el administrador puede hacerlo.

---

## TC-029. SPEC-002/AC-004

Origen: SPEC-002/AC-004
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio en estado activo.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando su administrador consulta los medios de difusión en el bot.

### Resultado esperado
- Entonces el sistema retorna por separado el enlace, código y QR para clientes, y muestra el enlace, código y QR de personal únicamente al administrador.

---

## TC-030. SPEC-002/AC-005

Origen: SPEC-002/AC-005
REQ del MVP: SPEC-002/REQ-003
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando el tope operativo.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando ingresa un número entero entre 1 y 7.

### Resultado esperado
- Entonces el sistema actualiza el valor de capacidad máxima por domiciliario del negocio.

---

## TC-031. SPEC-002/AC-006

Origen: SPEC-002/AC-006
REQ del MVP: SPEC-002/REQ-003
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando el tope operativo.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando ingresa un valor menor a 1, mayor a 7 o texto.

### Resultado esperado
- Entonces el sistema rechaza la actualización y muestra un mensaje indicando que debe ser un entero entre 1 y 7.

---

## TC-032. SPEC-002/AC-007

Origen: SPEC-002/AC-007
REQ del MVP: SPEC-002/REQ-003
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando zonas.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando ingresa un barrio con nombre único en su negocio y una tarifa entre $0 y $50.000 COP.

### Resultado esperado
- Entonces el sistema guarda la zona como activa.

---

## TC-033. SPEC-002/AC-008

Origen: SPEC-002/AC-008
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio con un barrio registrado.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando el administrador intenta crear otro barrio con el mismo nombre.

### Resultado esperado
- Entonces el sistema rechaza el registro por duplicidad.

---

## TC-034. SPEC-002/AC-009

Origen: SPEC-002/AC-009
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un barrio previamente configurado en el negocio.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando el administrador actualiza su tarifa dentro del rango permitido.

### Resultado esperado
- Entonces los pedidos cotizados a partir de ese momento calculan la nueva tarifa y los anteriores no se modifican.

---

## TC-035. SPEC-002/AC-010

Origen: SPEC-002/AC-010
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un barrio activo en el negocio.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando el administrador cambia su estado a inactivo.

### Resultado esperado
- Entonces el sistema impide cotizar domicilios hacia ese barrio en nuevos pedidos y preserva el registro histórico.

---

## TC-036. SPEC-002/AC-011

Origen: SPEC-002/AC-011
REQ del MVP: SPEC-002/REQ-004
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El dueño de la plataforma autenticado en el bot.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando consulta el estado de los negocios.

### Resultado esperado
- Entonces el sistema muestra el listado con nombre de establecimiento y estado de suscripción sin exponer pedidos, clientes ni repartidores.

---

## TC-037. SPEC-002/AC-012

Origen: SPEC-002/AC-012
REQ del MVP: SPEC-002/REQ-004
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio con suscripción al día que posee pedidos en estado recibido, en preparación o listo para recoger.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando el dueño de la plataforma selecciona marcar como vencido.

### Resultado esperado
- Entonces el sistema presenta el número exacto de pedidos que serán cancelados y solicita confirmación.

---

## TC-038. SPEC-002/AC-013

Origen: SPEC-002/AC-013
REQ del MVP: SPEC-002/REQ-004
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El dueño de la plataforma confirma marcar como vencido un negocio.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando el sistema procesa el cambio.

### Resultado esperado
- Entonces la suscripción pasa a vencida, los pedidos en recibido, en preparación y listo para recoger quedan en estado cancelado con motivo «suscripción vencida» y responsable Dueño de la plataforma, el negocio no admite pedidos nuevos, y se notifica al administrador, clientes y domiciliarios asignados.

---

## TC-039. SPEC-002/AC-014

Origen: SPEC-002/AC-014
REQ del MVP: SPEC-002/REQ-004
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un pedido en estado «recogido» o «en camino» perteneciente a un negocio que pasa a suscripción vencida.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando se aplica el vencimiento.

### Resultado esperado
- Entonces el pedido permanece en estado «en camino» y permite al domiciliario finalizarlo como entregado o con novedad.

---

## TC-040. SPEC-002/AC-015

Origen: SPEC-002/AC-015
REQ del MVP: SPEC-002/REQ-004
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio en estado vencido.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando el dueño de la plataforma selecciona marcar al día y confirma.

### Resultado esperado
- Entonces el sistema actualiza el estado a al día y el bot vuelve a admitir pedidos en el horario de atención configurado.

---

## TC-041. SPEC-002/AC-016

Origen: SPEC-002/AC-016
REQ del MVP: SPEC-002/REQ-004
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario con rol de Administrador del negocio o Empleado.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando intenta ejecutar el comando de conmutación de suscripción.

### Resultado esperado
- Entonces el sistema rechaza la solicitud por falta de autorización.

---

## TC-042. SPEC-002/AC-017

Origen: SPEC-002/AC-017
REQ del MVP: SPEC-002/REQ-003
Técnica: concurrencia (tabla de decisión)
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio recientemente aprobado que no ha configurado su tope.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando se consulta su capacidad máxima de asignación.

### Resultado esperado
- Entonces el sistema aplica el valor por defecto de 3 pedidos simultáneos.

---

## TC-043. SPEC-002/AC-018

Origen: SPEC-002/AC-018
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un horario configurado por día o una regla de cierre en festivos.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando un cliente intenta iniciar un pedido fuera de la franja horaria establecida.

### Resultado esperado
- Entonces el bot le informa que el establecimiento se encuentra cerrado y no permite el registro.

---

## TC-044. SPEC-002/AC-019

Origen: SPEC-002/AC-019
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando su negocio.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando selecciona una forma de pago indicando uno de los tipos fijos de la plataforma (efectivo, transferencia o datáfono) y le asigna un nombre propio.

### Resultado esperado
- Entonces el sistema la registra en la configuración del negocio, la marca automáticamente para cobro al entregar si su tipo es efectivo o datáfono, y restringe la selección del cliente únicamente a las formas de pago configuradas y activas.

---

## TC-045. SPEC-002/AC-020

Origen: SPEC-002/AC-020
REQ del MVP: SPEC-002/REQ-003
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando el valor mínimo de compra.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando ingresa un entero mayor o igual a $0 COP.

### Resultado esperado
- Entonces el sistema actualiza la regla del monto mínimo para pedidos de ese negocio.

---

## TC-046. SPEC-002/AC-021

Origen: SPEC-002/AC-021
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando el valor mínimo de compra.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando ingresa un entero negativo o texto.

### Resultado esperado
- Entonces el sistema rechaza la solicitud y mantiene la configuración previa.

---

## TC-047. SPEC-002/AC-022

Origen: SPEC-002/AC-022
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando datos comerciales del negocio.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando intenta guardar omitiendo la dirección física o el teléfono de contacto.

### Resultado esperado
- Entonces el sistema rechaza la actualización e informa que ambos datos son obligatorios para la identificación del Responsable del tratamiento en los avisos de privacidad.

---

## TC-048. SPEC-002/AC-025

Origen: SPEC-002/AC-025
REQ del MVP: SPEC-002/REQ-003
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El dueño de la plataforma.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando agrega el festivo 2026-12-08 a la lista y confirma.

### Resultado esperado
- Entonces todos los negocios lo ven en su configuración de festivos; un administrador que intenta modificar la lista recibe un rechazo por permisos.

---

## TC-049. SPEC-002/AC-026

Origen: SPEC-002/AC-026
REQ del MVP: SPEC-002/REQ-003
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio que configuró el festivo 2026-12-08 con horario propio 10:00 a 14:00.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando un cliente intenta pedir ese día a las 15:00.

### Resultado esperado
- Entonces el sistema le informa que el negocio está cerrado y le muestra el horario del festivo.

---

## TC-050. SPEC-002/AC-027

Origen: SPEC-002/AC-027
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio que marcó el festivo 2026-12-08 como cerrado.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando un cliente intenta pedir ese día a cualquier hora.

### Resultado esperado
- Entonces el sistema le informa que el negocio está cerrado.

---

## TC-051. SPEC-002/AC-028

Origen: SPEC-002/AC-028
REQ del MVP: SPEC-002/REQ-003
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando zonas.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando ingresa una tarifa de $50.001 COP o una tarifa negativa.

### Resultado esperado
- Entonces el sistema rechaza el registro e indica el rango permitido; con $50.000 COP exactos, entonces la guarda.

---

## TC-052. SPEC-002/AC-029

Origen: SPEC-002/AC-029
REQ del MVP: SPEC-002/REQ-003
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-002 v1.6, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un administrador configurando el tope.
- Datos de la base: Negocio N1 aprobado; administrador A1 (900000002); barrio «Barrio Prueba 1»; festivo de prueba 2026-12-08.

### Pasos
1. Cuando ingresa 0 u 8.

### Resultado esperado
- Entonces el sistema rechaza el valor; cuando ingresa 1 o 7, entonces lo guarda.

---

## TC-053. SPEC-002: ningún mensaje ni log expone datos sensibles

Origen: SPEC-002/RNF de seguridad y contexto, reglas críticas del proyecto (datos sensibles)
REQ del MVP: SPEC-002/REQ-003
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
