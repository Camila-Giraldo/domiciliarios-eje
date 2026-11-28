# Casos de prueba — privacidad (SPEC-008 v1.2)

Diseñados por S2 (realizado por el asistente Claude Code con el prompt y los skills del agente S2, por decisión de Camila); aprobados por Camila el 2026-11-28, con las cinco propuestas `@supuesto` de qa/oraculos-pendientes.md.
Alcance: incremento 2 del MVP, SPEC-008/REQ-021, REQ-022 y REQ-023, con los AC de la revisión S1 que entraron al MVP (DEC-E112).
Decisiones aplicadas: DEC-E104 (días hábiles), DEC-E105 (fin de la relación), DEC-E106 (reclamo negado), DEC-E109 (correo), DEC-E113 (supresión de cliente), DEC-E114 (supresión de personal), DEC-E115 (corrección).
Política de oráculos: los resultados salen de la SPEC aprobada (APROBADO) o de decisiones del contexto (CONFIRMADO). Los que dependen de una interpretación de S2 quedan `@supuesto: sí` y están en qa/oraculos-pendientes.md para que Camila los apruebe o corrija.
Datos sintéticos: negocio N1 «Arepas de Prueba» (Manizales) con administrador A1 (900000002); negocio N2 «Negocio B» con administrador A2 (900000003); empleado E1 (900000021) y domiciliario D1 (900000011) de N1; cliente C1 (900000031, +57 300 000 0031) de N1; dueño de la plataforma P (900000099). Festivos de la plataforma: solo 2026-12-08. Reloj fijo: lunes 2026-11-30 10:00 (hora de Colombia), salvo que el caso diga otra fecha.
Conteo de días hábiles (BR-009): el día de recibo no cuenta; se cuentan de lunes a viernes sin los festivos de la lista.

## TC-121. SPEC-008/AC-001

Origen: SPEC-008/AC-001
REQ del MVP: SPEC-008/REQ-021
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2; DEC-E77, DEC-E81)
@supuesto: no

### Precondiciones
- Una persona nueva empieza el registro de negocio, la vinculación de personal o el registro como cliente de N1.

### Pasos
1. Pide el texto de la autorización que corresponde a su flujo (general de la plataforma, términos y transmisión, ubicación del domiciliario o cliente del negocio).

### Resultado esperado
- Recibe el texto completo y su versión; el texto incluye la declaración «mayor de 18 años».
- El sistema no registra la aceptación si `leyoTextoCompleto`, `mayorDeEdad` o `aceptaTratamiento` no vienen confirmados.

---

## TC-122. SPEC-008/AC-002

Origen: SPEC-008/AC-002
REQ del MVP: SPEC-008/REQ-021
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-003, BR-001)
@supuesto: no

### Precondiciones
- Una persona nueva en cada uno de los tres flujos de registro (negocio, vinculación, cliente).

### Pasos
1. Envía la aceptación con: (a) `mayorDeEdad` falso; (b) `aceptaTratamiento` falso.

### Resultado esperado
- En los seis casos el sistema rechaza con MAYORIA_EDAD_REQUERIDA o AUTORIZACION_REQUERIDA y no crea ningún registro de usuario, autorización, solicitud ni cliente con sus datos.

---

## TC-123. SPEC-008/AC-003

Origen: SPEC-008/AC-003
REQ del MVP: SPEC-008/REQ-021
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-004, BR-003)
@supuesto: no

### Precondiciones
- C1 es cliente de N1 y de N2, aceptó la autorización de cliente en ambos y tiene un pedido en N1 con dirección «Calle Prueba 12-34».
- E1 es empleado de N1 con la autorización general aceptada.

### Pasos
1. C1 consulta sus datos con la opción de privacidad.
2. E1 consulta sus datos con la opción de privacidad.

### Resultado esperado
- C1 ve su nombre de cuenta, su teléfono verificado, los negocios donde es cliente (N1 y N2), cada autorización con tipo, negocio, fecha, hora y versión, y sus pedidos con fecha y dirección de entrega; la consulta no tiene costo ni límite.
- E1 ve su nombre, teléfono, su vínculo con N1 y rol, y su autorización general con fecha, hora y versión.

---

## TC-124. SPEC-008/AC-004

Origen: SPEC-008/AC-004
REQ del MVP: SPEC-008/REQ-021
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-005; Ley 1581 art. 12 parágrafo)
@supuesto: no

### Precondiciones
- C1 aceptó la autorización de cliente de N1 con la versión v1 y su texto exacto.
- Después, la plataforma cambió el texto vigente (por ejemplo, otro correo de atención de N1).

### Pasos
1. C1 pide la copia de esa autorización desde su historial.

### Resultado esperado
- El sistema entrega el texto exacto que C1 aceptó en su momento (el de v1, con el correo anterior), con su fecha, hora y versión; no entrega el texto vigente.

---

## TC-125. SPEC-008/AC-005

Origen: SPEC-008/AC-005
REQ del MVP: SPEC-008/REQ-021
Técnica: partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-006, E1; contexto 3.2)
@supuesto: no

### Precondiciones
- C1 y E1 con autorizaciones aceptadas.

### Pasos
1. E1 pide la consulta de datos o la copia de una autorización indicando el identificador de C1 o el de una autorización de C1.

### Resultado esperado
- El sistema rechaza con SIN_PERMISO, no devuelve ningún dato de C1 y registra la alerta de seguridad sin datos personales en el log.

---

## TC-126. SPEC-008/AC-006 (consulta y plazo)

Origen: SPEC-008/AC-006
REQ del MVP: SPEC-008/REQ-022
Técnica: valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-007, RF-009, BR-007, BR-009)
@supuesto: no

### Precondiciones
- C1 es cliente de N1; reloj lunes 2026-11-30 10:00; festivo 2026-12-08.

### Pasos
1. C1 radica una consulta sobre el uso de sus datos en N1 con la opción de privacidad.

### Resultado esperado
- El sistema crea el trámite tipo consulta con un código de trámite, estado «registrado», responsable A1 (administrador de N1) y fecha límite 2026-12-15 (10 días hábiles; el 2026-12-08 no cuenta).
- C1 recibe el acuse con el código y el plazo de 10 días hábiles prorrogables por 5; A1 recibe el aviso con el código y el contenido.

---

## TC-127. SPEC-008/AC-007 (reclamo, código consecutivo y plazo)

Origen: SPEC-008/AC-007
REQ del MVP: SPEC-008/REQ-022
Técnica: valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-008, RF-009, BR-007, BR-009)
@supuesto: no

### Precondiciones
- C1 cliente de N1; E1 empleado de N1; reloj lunes 2026-11-30 10:00.

### Pasos
1. C1 radica un reclamo de supresión en N1.
2. E1 radica un reclamo de corrección de su nombre.

### Resultado esperado
- Cada reclamo recibe un código único y consecutivo (el segundo es el siguiente del primero), fecha límite 2026-12-22 (15 días hábiles sin el 2026-12-08) y estado «en trámite».
- El reclamo de C1 se notifica a A1; el de E1 al dueño P (RF-009, DEC-E84). Cada titular recibe el acuse con el plazo de 15 días hábiles prorrogables por 8.

---

## TC-128. SPEC-008/AC-008 (pedido activo: aplicación diferida)

Origen: SPEC-008/AC-008
REQ del MVP: SPEC-008/REQ-022
Técnica: transición de estados
Oráculo: definitivo para el aviso; supuesto para la secuencia con la aprobación
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-010, BR-005, Flujo 3); interpretación de S2 sobre cómo se combina con AC-011
@supuesto: sí

### Precondiciones
- C1 tiene un pedido P1 de N1 en «en camino».

### Pasos
1. C1 radica un reclamo de supresión en N1.
2. A1 aprueba el reclamo mientras P1 sigue «en camino».
3. P1 pasa a «entregado».

### Resultado esperado
- Paso 1: el acuse informa que, por el pedido en curso, la supresión no procede de inmediato y se aplicará al terminar el pedido.
- Paso 2: el reclamo queda aprobado con aplicación diferida; los datos de C1 siguen intactos y P1 sigue su curso.
- Paso 3: a más tardar en la siguiente revisión automática (cada minuto), el sistema aplica la supresión (DEC-E113), retira la marca, cierra el reclamo como resuelto y avisa a C1 por el bot.

---

## TC-129. SPEC-008/AC-009 (marca «reclamo en trámite»)

Origen: SPEC-008/AC-009
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-011, BR-006)
@supuesto: no

### Precondiciones
- C1 cliente de N1.

### Pasos
1. C1 radica un reclamo de corrección en N1.
2. C1 consulta sus datos; A1 consulta el reclamo.

### Resultado esperado
- Desde su registro, y por lo tanto dentro de los 2 días hábiles, los datos de C1 en N1 llevan la marca «reclamo en trámite» con el código del reclamo; ambos la ven.
- Una consulta (no reclamo) no pone la marca.

---

## TC-130. SPEC-008/AC-010 (requerir subsanación)

Origen: SPEC-008/AC-010
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-012, DEC-E89)
@supuesto: no

### Precondiciones
- Reclamo R1 de C1 en N1 recibido el lunes 2026-11-30.

### Pasos
1. El martes 2026-12-01, A1 elige «Requerir subsanación» con el motivo «Indica qué dato quieres corregir».
2. A1 intenta «Requerir subsanación» sin motivo.

### Resultado esperado
- Paso 1: R1 pasa a «requiere subsanación»; C1 recibe por el bot el código, el motivo y la advertencia de que si pasan 2 meses sin subsanar se entenderá desistido.
- Paso 2: el sistema lo rechaza con MOTIVO_REQUERIDO.

---

## TC-131. SPEC-008/RF-012 (subsanación fuera de los 5 días hábiles)

Origen: SPEC-008/AC-010
REQ del MVP: SPEC-008/REQ-022
Técnica: valores límite
Oráculo: supuesto
Origen del oráculo: interpretación de S2 de RF-012 y BR-007 («dentro de los 5 días hábiles siguientes a la recepción»)
@supuesto: sí

### Precondiciones
- Reclamo R1 recibido el lunes 2026-11-30; festivo 2026-12-08.

### Pasos
1. A1 pide la subsanación el lunes 2026-12-07 (quinto día hábil).
2. En otro reclamo igual, A1 la pide el miércoles 2026-12-09 (sexto día hábil, porque el 2026-12-08 no cuenta).

### Resultado esperado
- Paso 1: se acepta.
- Paso 2: el sistema la rechaza con FUERA_DE_PLAZO e informa que el plazo para pedir subsanación venció el 2026-12-07.

---

## TC-132. SPEC-008/BR-006 (desistimiento a los 2 meses y respuesta del titular)

Origen: SPEC-008/AC-010
REQ del MVP: SPEC-008/REQ-022
Técnica: valores límite y transición de estados
Oráculo: definitivo para el desistimiento; supuesto para la respuesta del titular
Origen del oráculo: APROBADO (SPEC-008 v1.2 BR-006, A2); interpretación de S2: el titular subsana respondiendo en la opción de privacidad
@supuesto: sí

### Precondiciones
- Reclamo R1 de C1 en «requiere subsanación» desde el martes 2026-12-01; reclamo R2 de C1 también, desde la misma fecha.

### Pasos
1. El 2027-01-31, la tarea diaria revisa los trámites.
2. El 2027-02-01, la tarea diaria revisa de nuevo.
3. Antes de esa fecha, C1 responde la subsanación de R2 con la opción de privacidad.

### Resultado esperado
- Paso 1: R1 sigue «requiere subsanación».
- Paso 2: R1 pasa a «desistido», se retira la marca y C1 recibe el aviso por el bot.
- Paso 3: R2 vuelve a «en trámite» con el texto agregado; no desiste el 2027-02-01.

---

## TC-133. SPEC-008/AC-011 (supresión aprobada de un cliente)

Origen: SPEC-008/AC-011
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-014, CL-002) y CONFIRMADO (DEC-E113)
@supuesto: no

### Precondiciones
- C1 es cliente de N1 y de N2, sin pedidos activos; tiene en N1 dos pedidos entregados con dirección, referencias y punto.

### Pasos
1. C1 radica un reclamo de supresión en N1.
2. A1 lo aprueba con confirmación.

### Resultado esperado
- Se borran la cuenta de cliente de C1 en N1 y su autorización de cliente en N1.
- Los dos pedidos de N1 quedan sin cliente, dirección, referencias ni punto de entrega, con sus totales, productos y estados intactos para reportes.
- C1 sigue siendo cliente de N2 con sus datos y su autorización de N2 sin cambios (CL-002).
- Se retira la marca, el reclamo queda «resuelto» con fecha, hora y responsable A1, y C1 recibe el resultado por el bot.
- Si C1 vuelve a entrar con el acceso de clientes de N1, debe registrarse y aceptar de nuevo.

---

## TC-134. SPEC-008/AC-011 (revocación aprobada de un cliente)

Origen: SPEC-008/AC-011
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: CONFIRMADO (DEC-E113: la revocación tiene el mismo efecto que la supresión)
@supuesto: no

### Precondiciones
- C1 cliente de N1 sin pedidos activos.

### Pasos
1. C1 radica un reclamo de revocación de su autorización en N1; A1 lo aprueba.

### Resultado esperado
- Mismo efecto que TC-133 en N1; C1 recibe el resultado por el bot.

---

## TC-135. SPEC-008/AC-011 (corrección de nombre y de teléfono)

Origen: SPEC-008/AC-011
REQ del MVP: SPEC-008/REQ-022
Técnica: partición de equivalencia
Oráculo: definitivo
Origen del oráculo: CONFIRMADO (DEC-E115; DEC-E01 teléfono por botón nativo)
@supuesto: no

### Precondiciones
- C1 cliente de N1 con nombre «Cliente Prueba» y teléfono +57 300 000 0031.

### Pasos
1. C1 radica un reclamo de corrección de nombre con el valor «Cliente Corregido»; A1 lo aprueba.
2. C1 radica un reclamo de corrección de teléfono compartiendo el contacto nativo +57 300 000 0032; A1 lo aprueba.
3. C1 intenta radicar una corrección de teléfono escribiendo el número a mano.

### Resultado esperado
- Paso 1: el nombre de C1 queda «Cliente Corregido».
- Paso 2: el teléfono verificado de C1 en N1 queda +57 300 000 0032.
- Antes de aprobar, ningún valor cambia.
- Paso 3: se rechaza con CONTACTO_NO_NATIVO.

---

## TC-136. SPEC-008/AC-011 (supresión aprobada del personal)

Origen: SPEC-008/AC-011
REQ del MVP: SPEC-008/REQ-022
Técnica: tabla de decisión
Oráculo: definitivo
Origen del oráculo: CONFIRMADO (DEC-E114)
@supuesto: no

### Precondiciones
- E1 empleado de N1 sin pedidos activos a su cargo; A1 es el único administrador activo de N1.

### Pasos
1. E1 radica un reclamo de supresión; el dueño P lo aprueba.
2. A1 radica un reclamo de supresión; el dueño P intenta aprobarlo.

### Resultado esperado
- Paso 1: la vinculación de E1 con N1 queda terminada, se borran su nombre y teléfono, y sus acciones pasadas siguen en la trazabilidad sin datos personales; E1 recibe el resultado por el bot.
- Paso 2: el sistema rechaza la aprobación con UNICO_ADMINISTRADOR e indica que el dueño debe negarlo con motivo mientras no haya otro administrador.

---

## TC-137. SPEC-008/AC-012 (vista del dueño sin datos de negocios)

Origen: SPEC-008/AC-012
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-016, CL-003, RNF-002)
@supuesto: no

### Precondiciones
- D1 radica un reclamo; N1 tiene pedidos y al cliente C1.

### Pasos
1. P lista los trámites a su cargo y abre el reclamo de D1.

### Resultado esperado
- P ve solo los trámites de personal y administradores; no ve los de clientes de ningún negocio.
- La ficha muestra solo los datos de D1: nombre, teléfono, vínculo y rol, autorizaciones y marca.
- La respuesta no contiene pedidos, clientes, productos ni ventas de N1; no aparecen el teléfono, la dirección ni el nombre de C1.

---

## TC-138. SPEC-008/AC-013 (empleado y domiciliario sin acceso a la gestión)

Origen: SPEC-008/AC-013
REQ del MVP: SPEC-008/REQ-022
Técnica: partición de equivalencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-018, E2)
@supuesto: no

### Precondiciones
- Reclamo R1 de C1 en N1.

### Pasos
1. E1 y D1 intentan listar, abrir, aprobar, negar, prorrogar o pedir subsanación de R1.
2. A2 (administrador de N2) intenta lo mismo con R1.

### Resultado esperado
- Todas las operaciones se rechazan con SIN_PERMISO, con el mensaje de que la tramitación es del Responsable; R1 no cambia (RF-017 para A2).

---

## TC-139. SPEC-008/AC-014 (conservación de 1 año y anonimización)

Origen: SPEC-008/AC-014
REQ del MVP: SPEC-008/REQ-023
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-015, BR-008) y CONFIRMADO (DEC-E87)
@supuesto: no

### Precondiciones
- C1 cliente de N1 cuyo último pedido en N1 fue hace más de 1 año; C1 tiene también un pedido reciente en N2.
- E1 cuya vinculación con N1 terminó hace más de 1 año.

### Pasos
1. Se ejecuta la tarea diaria de conservación.

### Resultado esperado
- C1 deja de ser cliente de N1; se borran su autorización de N1, y sus pedidos de N1 quedan anónimos (sin cliente, dirección, referencias ni punto).
- Sus datos en N2 siguen intactos.
- Los datos personales de E1 se suprimen y sus acciones pasadas quedan anónimas en la trazabilidad.

---

## TC-140. SPEC-008/AC-015 (prórroga)

Origen: SPEC-008/AC-015
REQ del MVP: SPEC-008/REQ-022
Técnica: valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-013, BR-007, BR-009)
@supuesto: no

### Precondiciones
- Consulta Q1 de C1 en N1 con fecha límite 2026-12-15; reclamo R1 de C1 en N1 con fecha límite 2026-12-22; ambos recibidos el lunes 2026-11-30.

### Pasos
1. A1 elige «Solicitar prórroga» en Q1 con el motivo «Revisión del historial».
2. A1 lo hace en R1.
3. A1 intenta una segunda prórroga en Q1, y una prórroga sin motivo en otro trámite.

### Resultado esperado
- Paso 1: Q1 queda con fecha límite 2026-12-22 (5 días hábiles más).
- Paso 2: R1 queda con fecha límite 2027-01-01 (8 días hábiles más; solo 2026-12-08 es festivo en la lista).
- En ambos, el titular recibe por el bot el código, el motivo y la nueva fecha límite.
- Paso 3: se rechazan con PRORROGA_USADA y MOTIVO_REQUERIDO.

---

## TC-141. SPEC-008/AC-016 (reclamo negado)

Origen: SPEC-008/AC-016
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-019) y CONFIRMADO (DEC-E106)
@supuesto: no

### Precondiciones
- Reclamo R1 de C1 en N1 «en trámite» con marca.

### Pasos
1. A1 intenta negarlo sin motivo.
2. A1 lo niega con el motivo «El dato ya es correcto».

### Resultado esperado
- Paso 1: se rechaza con MOTIVO_REQUERIDO.
- Paso 2: R1 queda «negado», se retira la marca y C1 recibe por el bot el código, la decisión, el motivo y la indicación de que puede acudir a la Superintendencia de Industria y Comercio; sus datos no cambian.

---

## TC-142. SPEC-008/AC-017 (fecha de la marca con festivo)

Origen: SPEC-008/AC-017
REQ del MVP: SPEC-008/REQ-022
Técnica: valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 AC-017, BR-009)
@supuesto: no

### Precondiciones
- Festivo 2026-12-08 en la lista; el lunes 2026-12-07 no es festivo.

### Pasos
1. Se registra un reclamo el viernes 2026-12-04.

### Resultado esperado
- El plazo de 2 días hábiles para la marca vence el miércoles 2026-12-09; el reclamo guarda esa fecha y la marca ya está puesta.

---

## TC-143. SPEC-008/AC-018 (fin de la relación del cliente)

Origen: SPEC-008/AC-018
REQ del MVP: SPEC-008/REQ-023
Técnica: valores límite
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 AC-018, BR-010) y CONFIRMADO (DEC-E105)
@supuesto: no

### Precondiciones
- El último pedido de C1 en N1 fue el 2026-12-01.

### Pasos
1. Se ejecuta la tarea diaria el 2027-11-30.
2. Se ejecuta el 2027-12-01.

### Resultado esperado
- Paso 1: los datos de C1 en N1 siguen presentes.
- Paso 2: se suprimen sus datos de N1 y se anonimizan sus pedidos de N1.

---

## TC-144. SPEC-008/AC-019 (reclamo recibido por correo)

Origen: SPEC-008/AC-019
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: definitivo para el código, plazos y estados; supuesto para los avisos
Origen del oráculo: APROBADO (SPEC-008 v1.2 RF-020) y CONFIRMADO (DEC-E109); interpretación de S2: sin Telegram no hay aviso por bot
@supuesto: sí

### Precondiciones
- Una persona sin Telegram escribió un reclamo al correo de N1, recibido el viernes 2026-12-04.

### Pasos
1. A1 registra el trámite con el nombre y el correo de contacto de la persona, el tipo, la descripción y la fecha de recibo 2026-12-04.
2. E1 intenta registrar un trámite igual.

### Resultado esperado
- Paso 1: el trámite recibe un código consecutivo, canal «correo», fecha de recibo 2026-12-04, fecha límite de 15 días hábiles desde esa fecha (2026-12-28) y los mismos estados que uno del bot. El sistema no envía avisos por bot a esa persona; A1 ve el código y los plazos para responder por correo.
- Paso 2: se rechaza con SIN_PERMISO.

---

## TC-145. SPEC-008/RF-018 y supuesto de revocación de la ubicación del domiciliario

Origen: SPEC-008/AC-011
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: supuesto
Origen del oráculo: interpretación de S2 del texto de la autorización de ubicación («Puedes revocar este permiso con /privacidad; sin él no podrás llevar pedidos»)
@supuesto: sí

### Precondiciones
- D1 domiciliario de N1 con la autorización de ubicación aceptada y sin pedidos en camino.

### Pasos
1. D1 radica la revocación solo de su autorización de ubicación; el dueño P la aprueba.
2. D1 intenta pasar un pedido recogido a «en camino».

### Resultado esperado
- Paso 1: se retira solo la autorización de ubicación; D1 sigue vinculado.
- Paso 2: el sistema rechaza con CONSENTIMIENTO_REQUERIDO hasta que acepte de nuevo el texto de ubicación.

---

## TC-146. SPEC-008 CL-001 (supresión y pedido simultáneos)

Origen: SPEC-008/AC-008
REQ del MVP: SPEC-008/REQ-022
Técnica: concurrencia
Oráculo: definitivo
Origen del oráculo: APROBADO (SPEC-008 v1.2 CL-001, RNF-003)
@supuesto: no

### Precondiciones
- C1 cliente de N1 con un reclamo de supresión aprobado sin pedidos activos, y un pedido que C1 envía al mismo tiempo.

### Pasos
1. Se ejecutan a la vez la aplicación de la supresión y el envío del pedido.

### Resultado esperado
- Ninguna combinación deja un pedido activo con el cliente ya suprimido. Si el pedido se creó primero, la supresión queda diferida hasta que termine; si la supresión se aplicó primero, el pedido se rechaza con NO_ES_CLIENTE.

---

## TC-147. SPEC-008: ningún mensaje a terceros ni log expone datos sensibles

Origen: SPEC-008 sección 13 (regla crítica 7) y RNF-001
REQ del MVP: SPEC-008/REQ-022
Técnica: GWT
Oráculo: definitivo
Origen del oráculo: CONFIRMADO (proyecto.json, datos sensibles; contexto 3.3)
@supuesto: no

### Precondiciones
- Se ejecutaron los flujos de los casos anteriores con los datos sintéticos.

### Pasos
1. Revisar los avisos enviados y las líneas de log.

### Resultado esperado
- Los logs no contienen teléfonos, direcciones, nombres de clientes ni Telegram ID de clientes.
- Los avisos al dueño no contienen datos de clientes de negocios.
- Los avisos a A1 contienen el contenido del reclamo de su cliente (A1 es el Responsable), pero nunca el de clientes de otros negocios.
