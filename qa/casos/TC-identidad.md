# Casos de prueba — identidad (SPEC-001 v1.3)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila); pendientes de su aprobación.
Alcance: requisitos «Debe» del incremento 1 (docs/mvp.md) y los AC agregados en la revisión S1 que verifican esos RF.
Política de oráculos: todos los resultados salen de una SPEC aprobada (APROBADO) o del contexto (CONFIRMADO), así que ninguno queda como `@supuesto`.
Datos: sintéticos; ningún dato personal real.

## TC-001. SPEC-001/AC-001

Origen: SPEC-001/AC-001
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Una persona no tiene una solicitud activa ni pendiente en la plataforma.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando presiona registrar negocio, lee la autorización (opcional en bot o Mini App), confirma ser mayor de 18 años, acepta los términos y acuerdo de transmisión, ingresa nombre comercial, ciudad, dirección física, teléfono del establecimiento, correo de atención y comparte su contacto nativo.

### Resultado esperado
- Entonces el sistema registra la solicitud en estado pendiente, guarda la prueba de autorización con fecha, hora, versión e indicación de mayoría de edad, notifica al solicitante y no le concede acceso a funciones operativas.

---

## TC-002. SPEC-001/AC-002

Origen: SPEC-001/AC-002
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Una persona no confirma ser mayor de 18 años, rechaza el tratamiento de datos o envía el teléfono en texto libre.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando presiona enviar.

### Resultado esperado
- Entonces el sistema rechaza la operación e informa que la verificación nativa, las autorizaciones y la mayoría de edad son obligatorias.

---

## TC-003. SPEC-001/AC-003

Origen: SPEC-001/AC-003
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Existe un negocio activo o pendiente en la ciudad de Armenia llamado "Arepas del Eje".
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando otra persona intenta registrar un negocio con el nombre "Arepas del Eje" en Armenia.

### Resultado esperado
- Entonces el sistema rechaza la solicitud e informa la duplicidad de nombre comercial en la ciudad.

---

## TC-004. SPEC-001/AC-004

Origen: SPEC-001/AC-004
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Existen solicitudes de registro de negocio pendientes.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando el dueño de la plataforma consulta la lista.

### Resultado esperado
- Entonces el sistema presenta únicamente nombre comercial, ciudad o municipio y nombre de cuenta de Telegram del solicitante.

---

## TC-005. SPEC-001/AC-005

Origen: SPEC-001/AC-005
REQ del MVP: SPEC-001/REQ-001
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El dueño de la plataforma evalúa una solicitud de negocio pendiente.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando presiona aprobar y confirma la acción.

### Resultado esperado
- Entonces el sistema cambia el estado a aprobada, activa el negocio, asigna el rol de Administrador al solicitante, registra auditoría y envía un mensaje de bienvenida notificando los accesos exclusivos de personal de su establecimiento.

---

## TC-006. SPEC-001/AC-006

Origen: SPEC-001/AC-006
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El dueño de la plataforma evalúa una solicitud de negocio pendiente.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando presiona rechazar, ingresa un motivo obligatorio de texto y confirma la acción.

### Resultado esperado
- Entonces el sistema marca la solicitud como rechazada, registra auditoría con motivo y notifica la decisión al solicitante por el bot.

---

## TC-007. SPEC-001/AC-007

Origen: SPEC-001/AC-007
REQ del MVP: SPEC-001/REQ-002
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario accede al bot mediante el acceso exclusivo de personal de un negocio activo, no posee solicitudes ni vínculos de domiciliario en la plataforma.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando consulta la autorización completa (opcional), confirma ser mayor de 18 años, acepta el tratamiento general y el consentimiento específico de ubicación y recorrido, selecciona domiciliario y comparte su contacto nativo.

### Resultado esperado
- Entonces el sistema registra la solicitud de vinculación como pendiente en dicho negocio, guarda las autorizaciones y notifica al aspirante y al administrador.

---

## TC-008. SPEC-001/AC-008

Origen: SPEC-001/AC-008
REQ del MVP: SPEC-001/REQ-002
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario ya cuenta con una vinculación activa o una solicitud pendiente como domiciliario en algún negocio.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando intenta enviar una solicitud de domiciliario a otro negocio.

### Resultado esperado
- Entonces el sistema rechaza la solicitud e informa la restricción de exclusividad.

---

## TC-009. SPEC-001/AC-009

Origen: SPEC-001/AC-009
REQ del MVP: SPEC-001/REQ-002
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un aspirante a domiciliario rechaza el consentimiento de uso de ubicación en tiempo real y almacenamiento de recorrido por 30 días.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando intenta postularse.

### Resultado esperado
- Entonces el sistema rechaza el trámite e informa que dicho consentimiento es obligatorio.

---

## TC-010. SPEC-001/AC-010

Origen: SPEC-001/AC-010
REQ del MVP: SPEC-001/REQ-002
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario accede al bot por el acceso exclusivo de personal de un negocio activo, confirma ser mayor de 18 años, acepta el tratamiento de datos y elige empleado.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando no posee trámites vigentes en ese negocio y comparte su contacto nativo.

### Resultado esperado
- Entonces el sistema registra la solicitud en estado pendiente, guarda la autorización y notifica al administrador del negocio.

---

## TC-011. SPEC-001/AC-011

Origen: SPEC-001/AC-011
REQ del MVP: SPEC-001/REQ-002
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un empleado ya posee una solicitud pendiente o una vinculación activa en el negocio X.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando intenta enviar una nueva postulación como empleado al negocio X.

### Resultado esperado
- Entonces el sistema bloquea el registro informando que tiene un trámite vigente en el mismo establecimiento.

---

## TC-012. SPEC-001/AC-012

Origen: SPEC-001/AC-012
REQ del MVP: SPEC-001/REQ-002
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Existen solicitudes de vinculación pendientes para un negocio.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando su administrador consulta la lista de aspirantes.

### Resultado esperado
- Entonces el sistema muestra únicamente las solicitudes correspondientes a su propio establecimiento.

---

## TC-013. SPEC-001/AC-013

Origen: SPEC-001/AC-013
REQ del MVP: SPEC-001/REQ-002
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El administrador de un negocio evalúa una solicitud de personal pendiente.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando presiona aprobar y confirma la acción.

### Resultado esperado
- Entonces el sistema cambia el estado a aprobada, asigna el rol al aspirante en dicho negocio, registra auditoría y notifica la aprobación al usuario por el bot.

---

## TC-014. SPEC-001/AC-014

Origen: SPEC-001/AC-014
REQ del MVP: SPEC-001/REQ-002
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El administrador de un negocio evalúa una solicitud de personal pendiente.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando presiona rechazar, ingresa un motivo obligatorio de texto y confirma la acción.

### Resultado esperado
- Entonces el sistema marca la solicitud como rechazada registrando motivo y auditoría, notifica al aspirante por el bot y, si era domiciliario, lo libera de inmediato.

---

## TC-015. SPEC-001/AC-015

Origen: SPEC-001/AC-015
REQ del MVP: SPEC-001/REQ-002
Técnica: concurrencia (tabla de decisión)
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Dos solicitudes de vinculación como domiciliario para negocios distintos son enviadas simultáneamente por el mismo usuario.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando el sistema las procesa.

### Resultado esperado
- Entonces una sola solicitud se registra en estado pendiente y la otra es rechazada informando la existencia de un trámite previo.

---

## TC-016. SPEC-001/AC-016

Origen: SPEC-001/AC-016
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- El sistema almacena información de usuarios y solicitudes.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando se persiste un registro tras compartir el contacto verificado.

### Resultado esperado
- Entonces se guardan únicamente identificador numérico de Telegram, nombre de cuenta, teléfono verificado y el registro probatorio de las autorizaciones legales otorgadas.

---

## TC-017. SPEC-001/AC-017

Origen: SPEC-001/AC-017
REQ del MVP: SPEC-001/REQ-001
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Una solicitud de negocio o vinculación de personal cumple 7 días (168 horas) en estado pendiente.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando el sistema evalúa los trámites.

### Resultado esperado
- Entonces actualiza automáticamente el estado a expirada, registra marca de tiempo y envía una notificación al solicitante.

---

## TC-018. SPEC-001/AC-018

Origen: SPEC-001/AC-018
REQ del MVP: SPEC-001/REQ-001
Técnica: transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Una persona posee una solicitud de negocio o de vinculación en estado pendiente.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando selecciona la opción de cancelar trámite en el bot y confirma la acción.

### Resultado esperado
- Entonces el sistema cambia el estado a cancelada.

---

## TC-019. SPEC-001/AC-019

Origen: SPEC-001/AC-019
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario intenta iniciar la vinculación de personal utilizando el enlace, código QR o código de clientes de un negocio.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando el sistema evalúa el acceso.

### Resultado esperado
- Entonces rechaza la operación e informa que el acceso de clientes es exclusivo para pedidos.

---

## TC-020. SPEC-001/AC-020

Origen: SPEC-001/AC-020
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un negocio activo.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando su administrador consulta la información del establecimiento.

### Resultado esperado
- Entonces el sistema le muestra únicamente a él los accesos de personal (enlace, QR y código de personal), impidiendo que empleados, domiciliarios o clientes los visualicen.

---

## TC-021. SPEC-001/AC-025

Origen: SPEC-001/AC-025
REQ del MVP: SPEC-001/REQ-001
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Un usuario que inicia un flujo de registro de negocio o postulación de personal.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando presiona el botón «Leer autorización» o abre el enlace correspondiente.

### Resultado esperado
- Entonces el sistema le despliega en la conversación de Telegram o en la Mini App el texto completo e íntegro del documento legal antes de requerir su aceptación y la confirmación de ser mayor de 18 años.

---

## TC-022. SPEC-001/AC-028

Origen: SPEC-001/AC-028
REQ del MVP: SPEC-001/REQ-001
Técnica: PE/VL
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 v1.3, aprobada por Camila el 2026-11-27)
@supuesto: no

### Precondiciones
- Una solicitud pendiente creada hace 167 horas.
- Datos de la base: Negocio N1 «Arepas de Prueba» (Manizales); solicitante U1 con Telegram ID 900000001 y teléfono sintético +57 300 000 0001; domiciliario D1 (900000011), empleado E1 (900000021).

### Pasos
1. Cuando corre la revisión periódica.

### Resultado esperado
- Entonces la solicitud sigue pendiente; dada una solicitud pendiente que cumplió 168 horas, cuando pasa como máximo 1 minuto, entonces el sistema ya la marcó como expirada y avisó al solicitante.

---

## TC-023. SPEC-001: ningún mensaje ni log expone datos sensibles

Origen: SPEC-001/RNF de seguridad y contexto, reglas críticas del proyecto (datos sensibles)
REQ del MVP: SPEC-001/REQ-001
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

# Incremento 4 (suspensión, eliminación y reactivación de personal)

Diseñados por S2 (realizado por el asistente Claude Code) el 2026-11-28; pendientes de la aprobación de Camila.
Alcance: SPEC-001/REQ-016 (AC-021, AC-022, AC-026, AC-027; RF-021, RF-022, RF-026; BR-005, BR-007, BR-015, BR-017). Los AC-023 y AC-024 se prueban con REQ-017 en TC-despacho.md (TC-193 a TC-195). Decisiones: DEC-E70, DEC-E83.

Datos sintéticos: N1 con administrador A1, empleado E1 y domiciliario D1 (sin pedidos en curso); N2 con administrador A2. Motivo de prueba: «Ausencias sin aviso».

## TC-186. SPEC-001/AC-021 (suspender con motivo)

Origen: SPEC-001/AC-021
REQ del MVP: SPEC-001/REQ-016
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 RF-021, BR-007, BR-015, BR-017) y CONFIRMADO (DEC-E70)
@supuesto: no

### Pasos
1. A1 elige suspender a E1, escribe el motivo y confirma.
2. E1 intenta usar una función de empleado de N1 (por ejemplo, la consola de despacho o el catálogo de gestión).

### Resultado esperado
- Paso 1: la vinculación de E1 queda «suspendida»; la auditoría guarda fecha, hora, A1 como responsable y el motivo; E1 recibe un aviso con el motivo.
- Paso 2: rechazado con el aviso de que su acceso en N1 está suspendido.
- A1 ve a E1 como suspendido con la opción de reactivarlo.

---

## TC-187. SPEC-001/AC-021 y AC-022 (motivo obligatorio y confirmación)

Origen: SPEC-001/AC-021, AC-022 (BR-007)
REQ del MVP: SPEC-001/REQ-016
Técnica: Partición de equivalencia y valores límite
Oráculo: supuesto (largo máximo del motivo)
Origen del oráculo: APROBADO (SPEC-001 BR-007, RF-017)
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Pasos y resultado esperado
| Acción | Motivo | Confirmado | Resultado |
|---|---|---|---|
| Suspender | vacío o solo espacios | sí | rechazado: el motivo es obligatorio |
| Eliminar | vacío | sí | rechazado: el motivo es obligatorio |
| Suspender | «Ausencias sin aviso» | no | pide confirmación; la vinculación no cambia |
| Suspender | 300 caracteres | sí | aplicado |
| Suspender | 301 caracteres | sí | rechazado: máximo 300 caracteres |

---

## TC-188. SPEC-001/AC-022 (eliminar conservando el nombre)

Origen: SPEC-001/AC-022
REQ del MVP: SPEC-001/REQ-016
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 RF-022, BR-005, BR-007, BR-015) y CONFIRMADO (DEC-E70)
@supuesto: no

### Precondiciones
- D1 entregó antes un pedido P0 de N1.

### Pasos
1. A1 elimina a D1 con motivo y confirma.
2. A1 consulta la trazabilidad de P0.
3. D1 se postula como domiciliario en N2.

### Resultado esperado
- Paso 1: la vinculación queda «eliminada» con fecha de terminación; la auditoría guarda fecha, hora, responsable y motivo; D1 recibe el aviso con el motivo y ya no aparece en el personal activo de N1.
- Paso 2: el nombre de D1 sigue en la trazabilidad de P0.
- Paso 3: la solicitud queda pendiente (D1 está libre para postularse, BR-005).
- Un eliminado no se puede reactivar: debe volver a postularse.

---

## TC-189. SPEC-001/AC-026 (reactivar)

Origen: SPEC-001/AC-026
REQ del MVP: SPEC-001/REQ-016
Técnica: Transición de estados
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 RF-026)
@supuesto: no

### Pasos
1. Con E1 suspendido, A1 elige reactivarlo sin confirmar; luego confirma.
2. E1 vuelve a usar la función de TC-186.
3. A1 intenta reactivar a alguien activo y a alguien eliminado.

### Resultado esperado
- Paso 1: primero pide confirmación sin cambiar nada; al confirmar la vinculación vuelve a «activa», la auditoría guarda fecha, hora y responsable y E1 recibe el aviso de reactivación.
- Paso 2: permitido.
- Paso 3: rechazado (solo se reactiva a un suspendido).

---

## TC-190. SPEC-001/AC-027 (alcance de la suspensión)

Origen: SPEC-001/AC-027
REQ del MVP: SPEC-001/REQ-016
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 BR-017)
@supuesto: no

### Pasos
1. A1 suspende a D1 (disponible, sin pedidos).
2. E1 abre la consola de despacho de N1 para asignar un pedido «listo para recoger».
3. D1 intenta marcarse disponible y abre /privacidad para consultar sus datos.

### Resultado esperado
- Paso 2: D1 no aparece entre los domiciliarios para asignar.
- Paso 3: no puede marcarse disponible (acceso suspendido); sí puede consultar sus datos en /privacidad.

---

## TC-191. SPEC-001/AC-021 (quién puede suspender, eliminar o reactivar)

Origen: SPEC-001/AC-021, AC-022, AC-026 (RF-021, RF-022, RF-026)
REQ del MVP: SPEC-001/REQ-016
Técnica: Partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-001 RF-021, RF-022, RF-026; contexto 3.2 y 3.3)
@supuesto: no

### Pasos
1. E1 y D1 intentan suspender a otro trabajador de N1.
2. A2 (administrador de N2) intenta suspender, eliminar o reactivar a E1 de N1.
3. A1 intenta suspender o eliminar a un administrador de N1 (a sí mismo o a otro).

### Resultado esperado
- Pasos 1 y 2: rechazado por falta de permisos, sin revelar datos del personal de N1.
- Paso 3: rechazado: la función aplica a empleados y domiciliarios.

---

## TC-192. SPEC-001/AC-021 (persona con varios papeles en el negocio)

Origen: SPEC-001/AC-021 (BR-015, BR-017)
REQ del MVP: SPEC-001/REQ-016
Técnica: GWT
Oráculo: supuesto
Origen del oráculo: APROBADO (SPEC-001 RF-021) e interpretación de S2: la suspensión es de un papel
@supuesto: sí (ver qa/oraculos-pendientes.md)

### Precondiciones
- La cuenta X es empleado y domiciliario de N1.

### Pasos
1. A1 suspende a X como domiciliario.

### Resultado esperado
- Solo se suspende su papel de domiciliario: X no aparece para asignar, pero sigue usando las funciones de empleado de N1.
