# Oráculos pendientes de aprobación humana

S2 agrega aquí cada oráculo marcado `supuesto`. Una persona lo aprueba o lo corrige antes de que S3 escriba la prueba.

| TC | AC | Resultado esperado | Origen del dato | Propuesta de S2 | Decisión humana | Estado |
|---|---|---|---|---|---|---|

## Incremento 1 (2026-11-27)

S2 (hecho por el asistente) diseñó 124 TC para identidad, configuracion, catalogo, pedidos, despacho y seguimiento. Ningún oráculo es `supuesto`: todos salen de SPEC aprobadas por Camila o del contexto. Camila aprobó los casos y oráculos el 2026-11-27; S3 puede escribir las pruebas.

## Incremento 2: privacidad (2026-11-28)

S2 (hecho por el asistente) diseñó 27 TC (TC-121 a TC-147) en qa/casos/TC-privacidad.md. Cinco oráculos dependen de una interpretación de S2 y esperan la decisión de Camila:

| TC | AC | Resultado esperado | Origen del dato | Propuesta de S2 | Decisión humana | Estado |
|---|---|---|---|---|---|---|
| TC-128 | SPEC-008/AC-008 | Supresión con pedido activo | AC-008, AC-011 y Flujo 3 no dicen si el Responsable aprueba antes de la aplicación diferida | Se avisa al radicar; el Responsable aprueba; si el pedido sigue activo, se aplica sola al terminar (revisión de cada minuto) | Aprobada por Camila (2026-11-28) | aprobado |
| TC-131 | SPEC-008/AC-010 | Subsanación después de 5 días hábiles | RF-012 dice «dentro de los 5 días hábiles» sin decir qué pasa después | Se rechaza con FUERA_DE_PLAZO | Aprobada por Camila (2026-11-28) | aprobado |
| TC-132 | SPEC-008/AC-010 | Cómo subsana el titular | La SPEC no dice cómo responde el titular | Responde en /privacidad; el reclamo vuelve a «en trámite» y no desiste | Aprobada por Camila (2026-11-28) | aprobado |
| TC-144 | SPEC-008/AC-019 | Avisos de un trámite recibido por correo | Sin Telegram no hay bot para avisar | El sistema no envía avisos; el administrador ve código y plazos para responder por correo | Aprobada por Camila (2026-11-28) | aprobado |
| TC-145 | SPEC-008/AC-011 | Revocar solo la ubicación del domiciliario | El texto de ubicación dice «sin él no podrás llevar pedidos» | Se retira esa autorización; sigue vinculado pero no puede pasar pedidos a «en camino» | Aprobada por Camila (2026-11-28) | aprobado |

Camila aprobó el 2026-11-28 los 27 casos de privacidad y las cinco propuestas de S2.

## Incremento 3: seguimiento visual, chats y «ver estado» (2026-11-28)

S2 (hecho por el asistente) diseñó 19 TC (TC-148 a TC-166) en qa/casos/TC-seguimiento.md y TC-pedidos.md. Cuatro oráculos dependen de una interpretación de S2:

| TC | AC | Resultado esperado | Origen del dato | Propuesta de S2 | Decisión humana | Estado |
|---|---|---|---|---|---|---|
| TC-155 | SPEC-006/AC-057 | Alertas de señal perdida | RF-056 no dice si la alerta se repite cada minuto | Una alerta por interrupción al personal y un aviso al domiciliario para que reactive su ubicación | Aprobada por Camila (2026-11-28) | aprobado |
| TC-156 | SPEC-006/AC-058 | Señal recuperada | AC-058 solo dice que se reanuda | Además se avisa al personal que la señal volvió | Aprobada por Camila (2026-11-28) | aprobado |
| TC-158 | SPEC-006/AC-070 | Versión del consentimiento de ubicación | AC-070 habla de «la versión que incluye la cláusula» | Se exige v1 o posterior (v1 ya incluye la difusión en chats y el envío al servicio de mapas) | Aprobada por Camila (2026-11-28) | aprobado |
| TC-164 | SPEC-004/AC-025 | «Ver estado» con varios negocios | AC-025 trata un solo negocio | La respuesta se agrupa por negocio y cada negocio aplica su opción | Aprobada por Camila (2026-11-28) | aprobado |

Camila aprobó el 2026-11-28 los 19 casos del incremento 3 y las cuatro propuestas de S2.

## Incremento 4: pedidos del negocio y gestión de personal (2026-11-28)

S2 (hecho por el asistente) diseñó 29 TC (TC-167 a TC-195) en qa/casos/TC-pedidos-negocio.md, TC-identidad.md y TC-despacho.md, con las decisiones DEC-E118 a DEC-E121 de Camila. Cinco oráculos dependen de una interpretación de S2 y esperan su decisión:

| TC | AC | Resultado esperado | Origen del dato | Propuesta de S2 | Decisión humana | Estado |
|---|---|---|---|---|---|---|
| TC-176 | SPEC-009/AC-009 | Aviso al cliente del bot cuando el negocio registra el pedido | RF-006 habla de «avisos de cambio de estado»; el registro crea el pedido ya «en preparación» | Se le envía un aviso al registrarse («el negocio registró tu pedido, está en preparación») y luego uno por cada cambio | Aprobada por Camila (2026-11-28) | aprobado |
| TC-181 | SPEC-009/AC-001 | Límites del ítem libre | RF-002 dice «valor libre en COP con texto descriptivo» sin límites | Valor entero mayor que $0; descripción de 1 a 80 caracteres (como el nombre de un producto) | Aprobada por Camila (2026-11-28) | aprobado |
| TC-187 | SPEC-001/AC-021, AC-022 | Largo del motivo de suspensión o eliminación | BR-007 exige el motivo sin decir su largo | De 1 a 300 caracteres, como el motivo de rechazo de una solicitud | Aprobada por Camila (2026-11-28) | aprobado |
| TC-192 | SPEC-001/AC-021 | Persona con varios papeles en el negocio | SPEC-001 no trata a una persona con dos papeles en el mismo negocio | Se suspende o elimina un papel a la vez; los demás papeles siguen activos | Aprobada por Camila (2026-11-28) | aprobado |
| TC-193 | SPEC-005/AC-016 | Oferta de asignación sin responder | RF-013 habla de «asignaciones» de pedidos sin decir si incluye las ofertas pendientes | La oferta pendiente también se libera y se avisa a quien la hizo | Aprobada por Camila (2026-11-28) | aprobado |

Camila aprobó el 2026-11-28 los 29 casos del incremento 4 y las cinco propuestas de S2.

## Incremento 5: historial, trazabilidad, reportes y recorridos (2026-11-28)

S2 (hecho por el asistente) diseñó 24 TC (TC-196 a TC-219) en qa/casos/TC-reportes.md. Cinco oráculos dependen de una interpretación de S2 y esperan la decisión de Camila. Además, S2 propone agregar a docs/mvp.md los AC creados en la revisión S1: AC-014, AC-016 y AC-017 a SPEC-007/REQ-018 y AC-015 a REQ-019.

| TC | AC | Resultado esperado | Origen del dato | Propuesta de S2 | Decisión humana | Estado |
|---|---|---|---|---|---|---|
| TC-202, TC-203 | SPEC-007/AC-014, AC-016 | Qué se muestra en lugar del nombre cuando no hay cliente del bot | DEC-E103 dice «el nombre del cliente», pero un pedido del negocio puede no tener cuenta y uno anonimizado ya no tiene nombre | «Cliente sin cuenta» y «Cliente anonimizado» | Aprobada por Camila (2026-11-28) | aprobado |
| TC-204 | SPEC-007/AC-017 | Rango máximo de fechas | La SPEC no pone límite; un rango muy largo puede pasarse del tiempo de Vercel | Máximo 366 días (un año), para historial y reportes | Aprobada por Camila (2026-11-28) | aprobado |
| TC-206 | SPEC-007/AC-007 | En qué día cuenta un pedido | La SPEC no dice si es el día de creación o el de entrega | El día en que se creó el pedido (hora de Colombia), en historial y reportes | Aprobada por Camila (2026-11-28) | aprobado |
| TC-208 | SPEC-007/AC-009 | Cómo se ven aparte los no entregados en ventas | AC-009 dice «contabiliza sus cantidades por separado según su estado» | En ventas, cantidad de pedidos no entregados por estado (no por producto); en zonas, por estado dentro de cada zona | Aprobada por Camila (2026-11-28) | aprobado |
| TC-210 | SPEC-007/AC-011 | Pedido del negocio con productos y valor libre | BR-009 excluye «los pedidos con valor libre» sin hablar de pedidos mixtos | Cuentan las líneas del catálogo; las de valor libre no | Aprobada por Camila (2026-11-28) | aprobado |

Camila aprobó el 2026-11-28 los 24 casos del incremento 5, las cinco propuestas de S2 y el ajuste de AC en docs/mvp.md.

## Incremento 6: inventario por producto (2026-11-28)

S1 (hecho por el asistente) revisó los cambios en qa/revision/informe-inventario.md: APTA_CON_RESERVAS (H-001 a H-003, menores). S2 diseñó 17 TC (TC-220 a TC-236) en qa/casos/TC-inventario.md. Cuatro oráculos dependen de una interpretación de S2:

| TC | AC | Resultado esperado | Origen del dato | Propuesta de S2 | Decisión humana | Estado |
|---|---|---|---|---|---|---|
| TC-221 | SPEC-003/AC-017 | Máximo de unidades por producto | RF-013 no pone máximo (S1 H-002) | Hasta 100.000 unidades | Aprobada por Camila (2026-11-28) | aprobado |
| TC-224 | SPEC-003/AC-020 | Carrito en armado | RF-016 no dice si el carrito aparta (S1 H-003) | El carrito no aparta; se valida al agregar y se aparta al enviar | Aprobada por Camila (2026-11-28) | aprobado |
| TC-225 | SPEC-003/AC-021 | Cómo se recuerda qué productos no tienen cantidad | RF-017 dice «señalar» sin decir cómo | Aviso «Productos sin cantidad registrada: …» en /catalogo y en la gestión de la Mini App, y cada producto marcado «sin cantidad» hasta que se registre (aunque sea 0) | Aprobada por Camila (2026-11-28) | aprobado |
| TC-229 | SPEC-004/AC-031 | Cancelación automática por suscripción vencida | RF-021 nombra solo al cliente y al negocio (S1 H-001) | También devuelve las unidades, como toda cancelación | Aprobada por Camila (2026-11-28) | aprobado |

Camila aprobó el 2026-11-28 los 17 casos del incremento 6 y las cuatro propuestas de S2.

## Incremento 7: confirmación de recibido por el cliente (2026-11-29)

S1 (hecho por el asistente) revisó los cambios en qa/revision/informe-confirmacion.md: APTA_CON_RESERVAS (H-001 a H-004, menores). S2 diseñó 8 TC (TC-237 a TC-244) en qa/casos/TC-confirmacion.md. Cuatro oráculos dependen de una interpretación de S2:

| TC | AC | Resultado esperado | Origen del dato | Propuesta de S2 | Decisión humana | Estado |
|---|---|---|---|---|---|---|
| TC-237 | SPEC-006/AC-076 | Aviso de entregado existente | Ya existe «Tu pedido fue entregado. ¡Gracias!» (S1 H-002) | El aviso de confirmación lo reemplaza para quien debe confirmar | Aprobada por Camila (2026-11-29) | aprobado |
| TC-239 | SPEC-006/AC-078 | Qué dice el aviso del reclamo al negocio | RF-066 dice «con el número del pedido» (S1 H-003) | Número del pedido, nombre del domiciliario y hora de la entrega; sin teléfono ni dirección | Aprobada por Camila (2026-11-29) | aprobado |
| TC-240 | SPEC-006/AC-079 | Límite de las 24 horas | RF-067 dice «durante 24 horas» (S1 H-001) | Vale hasta las 24 horas exactas; un segundo después ya no | Aprobada por Camila (2026-11-29) | aprobado |
| TC-243 | SPEC-007/AC-018 | Pedidos donde no se pidió confirmación | RF-010 no los menciona (S1 H-004) | «no aplica» para pedidos anteriores al cambio, en el local o sin cliente con Telegram | Aprobada por Camila (2026-11-29) | aprobado |

Camila aprobó el 2026-11-29 los 8 casos del incremento 7 y las cuatro propuestas de S2.
