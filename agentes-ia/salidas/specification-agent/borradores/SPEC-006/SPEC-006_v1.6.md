<!--
Agente: Specification Agent
Proveedor: ninguno
Modelo: ninguno (cambio manual sin modelo)
Fecha: 2026-11-29
Petición: Confirmación de recibido por el cliente pedida por Camila: al marcar entregado, el cliente confirma o reclama (DEC-E128 a DEC-E131).
-->

# SPEC-006. Seguimiento de la entrega, ubicación en tiempo real y Mini App - Versión 1.6

Estado: Candidata
Modo: Cambio (pedido de Camila, sin modelo)
Necesidad original: "Especifica el seguimiento de la entrega: paso a en camino por el domiciliario compartiendo su ubicación en tiempo real de Telegram, obligatoria para ese paso (DEC-E14, DEC-E22) y con su consentimiento de ubicación (DEC-E38); paso a entregado o registro de una novedad que deja el pedido en el estado final con novedad (DEC-E21, DEC-E22); ubicación interrumpida en camino: el pedido sigue, el mapa muestra la última posición con su hora, el bot pide reactivarla y se avisa al administrador y al empleado (DEC-E24); recorrido guardado 30 días (DEC-E15); mapa en la Mini App para el administrador y el empleado con los domiciliarios en ruta de su negocio y para el cliente solo con el domiciliario de su pedido mientras está en camino (DEC-E16); avisos al cliente en cada cambio de estado con acceso al mapa al pasar a en camino (DEC-E17); avisos al negocio de novedades (DEC-E25); el administrador consulta el recorrido de un pedido finalizado (DEC-E33). La ubicación es un dato personal que se protege. Las historias aprobadas están en el archivo adjunto: usa HU-26 a HU-32. Dependencias: SPEC-005 (asignación). Es una sola funcionalidad."
Épica: EPIC-004

## Análisis
- Objetivo: Coordinar el seguimiento en tiempo real del pedido desde su recogida hasta la entrega o registro de novedad, regulando el acceso al mapa en la Mini App y a los mensajes de ubicación en chat según el rol, garantizando la restricción de un solo pedido en camino por domiciliario, verificando la confirmación de cobro cuando corresponda y resguardando la privacidad de los datos de geolocalización.
- Alcance inicial: Cambio de estado a «en camino» desde «recogido» exigiendo ubicación en vivo, ausencia de otros pedidos en camino para el mismo domiciliario y consentimiento previo ampliado; pasaje a estados finales «entregado» (con confirmación de cobro según forma de pago) o «con novedad» (según catálogo de motivos); visualización de mapa interactivo y ruta trazada en la Mini App; emisión y actualización de mensajes de ubicación nativos en chat de Telegram para personal y clientes; detección de señal de ubicación interrumpida con revisión periódica (retraso máximo de 60 segundos); notificaciones asociadas; conservación y purga del recorrido a los 30 días.
- Actores: Domiciliario, Cliente, Administrador del negocio, Empleado o vendedor.
- Contexto aplicable: 3.2, 3.3, 3.7, 3.8, DEC-E14, DEC-E15, DEC-E16, DEC-E17, DEC-E21, DEC-E22, DEC-E24, DEC-E25, DEC-E30, DEC-E32, DEC-E33, DEC-E38, DEC-E55, DEC-E56, DEC-E57, DEC-E58, DEC-E67, DEC-E69, DEC-E73, DEC-E74, DEC-E75, DEC-E79, DEC-E82.

## Modelo de dominio
- Pedido: pertenece a Negocio; cardinalidad 1 a N. Origen: contexto 3.8.
- Domiciliario: pertenece a Negocio; cardinalidad 1 a N. Origen: contexto 3.6, DEC-E03.
- Punto de geolocalización: pertenece a Domiciliario y a Pedido; cardinalidad N puntos por Pedido mientras está en camino. Origen: DEC-E14.
- Ruta de entrega: calculada entre la ubicación en tiempo real del domiciliario y el punto de entrega del cliente (pin enviado por el cliente o punto marcado en mapa por el negocio). Origen: DEC-E73, DEC-E74, DEC-E82.
- Recorrido histórico: pertenece a Pedido; conservado durante 30 días. Origen: DEC-E15.
- Consentimiento de ubicación: pertenece a Domiciliario; registrado previamente, informando la visualización en chats de Telegram y el envío de datos de posición y punto de entrega al servicio de mapas. Origen: DEC-E38, DEC-E73.
- Novedad de entrega: pertenece a Pedido; registrada durante el trayecto en camino según catálogo predefinido. Origen: DEC-E21, DEC-E22, DEC-E55.
- Confirmación de cobro: pertenece a Pedido; registrada al entregar si la forma de pago requiere recaudo presencial. Origen: DEC-E56, DEC-E57.

## Contradicciones detectadas
Ninguna.

## Análisis de impacto
- DEC-004 (DEC-E69): La transición a «en camino» parte del estado «recogido» (en lugar de «listo para recoger»). Afecta RF-050, paso 1 y 3 del flujo principal, E1, AC-050, AC-052. Todos actualizados.
- DEC-005 (DEC-E75): Un domiciliario puede tener únicamente un pedido en estado «en camino» a la vez para proteger la privacidad de otros clientes. Afecta BR-028, RF-050, AC-050, AC-067, HU-046. Todos actualizados y creados.
- DEC-006 (DEC-E73, DEC-E74, DEC-E82): El domiciliario visualiza en la Mini App la ruta trazada desde su posición actual hasta el punto de entrega del cliente. Afecta RF-061, AC-068, HU-044. Todos actualizados y creados.
- DEC-007 (DEC-E67, DEC-E73): Se emite y actualiza un mensaje de ubicación en tiempo real en el chat de Telegram del cliente (si realizó el pedido por la plataforma), del administrador y de los empleados durante el trayecto «en camino». Afecta RF-053, RF-062, AC-051, AC-069, HU-045. Todos actualizados y creados.
- DEC-008 (DEC-E24, DEC-E79): La detección de interrupción de señal de ubicación se evalúa mediante una verificación periódica con un retraso máximo de 60 segundos. Afecta RNF-012, RF-056, CL-010, AC-057. Todos actualizados y creados.
- DEC-009 (DEC-E38, DEC-E73, DEC-E74): La autorización de tratamiento de ubicación del domiciliario especifica que las coordenadas se muestran en chats de Telegram a personal y clientes autorizados, y que la posición y punto de entrega son procesados por el servicio de mapas para trazar la ruta. Afecta BR-020, RF-050, AC-050, AC-070. Todos actualizados.

## Preguntas de aclaración
No hay preguntas pendientes.

## Especificación

### 1. Objetivo
Permitir el seguimiento en tiempo real del recorrido del domiciliario desde que el pedido pasa de «recogido» a «en camino» hasta su entrega o registro de novedad, asegurando que cada repartidor tenga como máximo un pedido en camino simultáneamente, desplegando el mapa interactivo y la ruta trazada en la Mini App según el rol, emitiendo actualizaciones de ubicación en chats de Telegram para personal y clientes autorizados, verificando el recaudo presencial al entregar, gestionando la pérdida de señal GPS con un retraso máximo de 60 segundos y conservando la trazabilidad del recorrido durante 30 días.

### 2. Contexto
En Domiciliarios Eje, la fase de transporte en camino requiere coordinar la recepción de coordenadas enviadas por Telegram desde que el pedido ha sido recogido por el repartidor. Para salvaguardar la privacidad de las direcciones de los usuarios, se exige que un domiciliario no transporte más de un pedido en camino a la vez. El seguimiento se realiza mediante dos mecanismos complementarios: el mapa interactivo de la Mini App y mensajes nativos de ubicación en el chat de Telegram. Es indispensalble obtener la autorización informada del domiciliario detallando estos usos de su geolocalización.

Decisiones del equipo:
- DEC-001. Opciones de novedad registrables por el domiciliario: cliente ausente, dirección no encontrada, cliente rechaza el pedido y otro motivo con texto breve. Responde a OPEN-Q-001 (DEC-E55).
- DEC-002. Para pedidos cuya forma de pago implique cobro al entregar (toda forma de pago cuyo tipo no sea transferencia), el domiciliario confirma «cobrado» al marcar el pedido como entregado, lo cual se registra junto con la entrega. Responde a OPEN-Q-002 (DEC-E56, DEC-E57).
- DEC-003. Si el domiciliario no reactiva la ubicación en tiempo real tras la interrupción, el pedido se mantiene en estado «en camino» hasta que finalice por entrega o novedad; el negocio coordina la gestión fuera del bot. Responde a OPEN-Q-003 (DEC-E58).
- DEC-004. El paso a «en camino» se efectúa desde el estado «recogido» (DEC-E69).
- DEC-005. Un domiciliario puede tener únicamente un solo pedido en estado «en camino» a la vez (DEC-E75).
- DEC-006. El domiciliario visualiza en la Mini App la ruta trazada desde su posición actual hasta el destino del cliente (pin enviado por el cliente o punto marcado por el negocio) (DEC-E73, DEC-E74, DEC-E82).
- DEC-007. El cliente (si utiliza el canal conversacional del bot), el administrador y los empleados reciben y ven en su chat de Telegram un mensaje de ubicación en tiempo real que se actualiza durante el recorrido y se detiene al finalizar (DEC-E67, DEC-E73).
- DEC-008. La interrupción de señal GPS se detecta mediante una revisión periódica que genera alertas con un retraso máximo de 60 segundos (DEC-E24, DEC-E79).
- DEC-009. El consentimiento de ubicación del domiciliario especifica la difusión en chats de Telegram autorizados y el envío del punto de origen y destino al servicio de mapas para el cálculo de la ruta (DEC-E38, DEC-E73, DEC-E74).
- DEC-E124. Las unidades apartadas se descuentan definitivamente al entregar el pedido (domiciliario o, en el local, el empleado o el administrador); si el pedido se cancela o se rechaza vuelven a disponibles; si termina con novedad se descuentan y el negocio ajusta la cantidad a mano si el producto regresó.
- DEC-E128. Al marcar el domiciliario un pedido «entregado», el cliente recibe un aviso para confirmar que lo recibió («Sí, lo recibí» o «No lo recibí»); el pedido queda «entregado» de una vez y la respuesta se guarda en la trazabilidad, sin cambiar estado, ventas ni inventario.
- DEC-E129. Si el cliente responde que no recibió el pedido, se registra el reclamo en la trazabilidad y se avisa de inmediato al administrador y al empleado para que lo resuelvan por fuera del bot; el pedido no cambia de estado.
- DEC-E130. Si el cliente no responde, el pedido queda «sin confirmar por el cliente»; los botones sirven 24 horas desde la entrega y solo vale la primera respuesta.
- DEC-E131. La confirmación se pide a todo cliente con Telegram del negocio (también al de un pedido del negocio cuyo teléfono coincide, DEC-E93); si la forma de pago se cobra al entregar, el aviso dice cuánto cobró el domiciliario. No aplica a pedidos en el local.

### 3. Alcance
- Transición de «recogido» a «en camino» condicionada al envío de ubicación en tiempo real, ausencia de otros pedidos en camino del mismo domiciliario y consentimiento firmado específico (DEC-E14, DEC-E38, DEC-E69, DEC-E75).
- Control estricto de concurrencia de pedidos en camino por repartidor (DEC-E75).
- Transición a estados finales «entregado» (con confirmación de «cobrado» si la forma de pago es distinta a transferencia) o «con novedad» (DEC-E21, DEC-E22, DEC-E55, DEC-E56, DEC-E57).
- Visualización de mapa interactivo en la Mini App por rol y por negocio, incluyendo la trazada de ruta para el domiciliario (DEC-E16, DEC-E73, DEC-E74, DEC-E82).
- Envío y actualización periódica de mensajes de ubicación nativos en chats de Telegram para cliente (si opera por el bot), administrador y empleados (DEC-E17, DEC-E67, DEC-E73).
- Detección de pérdida de señal GPS mediante revisión periódica automatizada cada minuto aproximadamente (DEC-E24, DEC-E79).
- Almacenamiento y borrado automático del recorrido tras 30 días calendarios, permitiendo la consulta por el administrador (DEC-E15, DEC-E33).

### 4. Actores e historias de usuario
Actores: Domiciliario, Cliente, Administrador del negocio, Empleado o vendedor.
- HU-026. Como domiciliario, quiero cambiar el estado de un pedido asignado de «recogido» a «en camino» compartiendo mi ubicación en tiempo real, para indicar que salí hacia la entrega y permitir el seguimiento del pedido por parte del negocio y del cliente.
- HU-027. Como domiciliario, quiero marcar un pedido en camino como «entregado», confirmando el recaudo de dinero si corresponde, para dar por finalizado el servicio, suspender la transmisión de mi ubicación y liberar mi cupo de carga asignada.
- HU-028. Como domiciliario, quiero registrar una novedad sobre un pedido que llevo en camino seleccionando la causa correspondiente, para reportar oportunamente los impedimentos de la entrega y alertar al negocio para que tome decisiones.
- HU-029. Como empleado o vendedor, quiero recibir una alerta si un domiciliario en ruta deja de compartir su ubicación, para verificar la última posición conocida, solicitarle la reactivación y coordinar el despacho sin cancelar el pedido.
- HU-030. Como cliente, quiero ver en un mapa interactivo la ubicación del domiciliario que transporta mi pedido en camino, para conocer el avance de mi entrega en tiempo real de forma segura.
- HU-031. Como administrador del negocio, quiero ver en un mapa interactivo a todos los domiciliarios de mi establecimiento que se encuentran en camino, para supervisar el avance global de las entregas y balancear la operación.
- HU-032. Como administrador del negocio, quiero consultar el recorrido realizado por un domiciliario en un pedido finalizado durante el tiempo de conservación fijado, para revisar inquietudes o aclaraciones sobre el trayecto de la entrega antes de su borrado.
- HU-044. Como domiciliario, quiero ver en el mapa de la Mini App la ruta trazada desde mi posición actual hasta la dirección de entrega del cliente, para orientarme de manera clara durante el transporte del pedido.
- HU-045. Como cliente, quiero recibir y ver en mi chat de Telegram un mensaje que actualice la ubicación del domiciliario mientras mi pedido va «en camino», para hacer seguimiento al avance de la entrega directamente en mi conversación de Telegram.
- HU-046. Como domiciliario, quiero que el sistema me permita tener únicamente un pedido en estado «en camino» a la vez, para garantizar la privacidad de los clientes evitando que un cliente vea el recorrido hacia la vivienda de otra persona.

### 5. Requisitos funcionales
- RF-050. El sistema debe permitir al domiciliario asignado a un pedido en estado «recogido» cambiar el estado a «en camino» únicamente si no posee otro pedido en estado «en camino», mantiene activo el consentimiento de ubicación firmado (el cual debe advertir la difusión en chats de Telegram y la transmisión al servicio de mapas) y envía su ubicación en tiempo real. Origen: DEC-E14, DEC-E22, DEC-E38, DEC-E69, DEC-E73, DEC-E74, DEC-E75, HU-026, HU-046.
- RF-051. El sistema debe solicitar confirmación previa al domiciliario antes de ejecutar el cambio de estado a «en camino», «entregado» o «con novedad». Origen: contexto 3.7, HU-026, HU-027, HU-028.
- RF-052. El sistema debe actualizar el estado del pedido a «en camino», «entregado» o «con novedad», registrando en la plataforma la fecha, hora exacta y responsable de la operación. Origen: contexto 3.2, 3.8, DEC-E21, DEC-E22.
- RF-053. El sistema debe enviar notificaciones automáticas de cambio de estado al cliente, incluyendo en la notificación de «en camino» el enlace seguro de acceso al mapa en la Mini App. Origen: DEC-E17, HU-026, HU-030.
- RF-054. El sistema debe permitir al domiciliario asignado pasar un pedido de «en camino» a «entregado», finalizando el servicio, deteniendo la transmisión de ubicación y las actualizaciones en chat para el cliente, liberando 1 cupo de su carga asignada y solicitando la confirmación de «cobrado» cuando la forma de pago asignada no sea de tipo transferencia. Origen: DEC-E14, DEC-E22, DEC-E30, DEC-E56, DEC-E57, HU-027.
- RF-055. El sistema debe permitir al domiciliario asignado registrar una novedad en un pedido en estado «en camino» seleccionando entre «cliente ausente», «dirección no encontrada», «cliente rechaza el pedido» u «otro motivo» con texto breve, pasando el pedido a «con novedad», deteniendo el seguimiento en mapa y chats, liberando la carga del domiciliario y notificando al administrador y empleado del negocio. Origen: DEC-E21, DEC-E22, DEC-E25, DEC-E55, HU-028.
- RF-056. El sistema debe evaluar periódicamente (con un retraso máximo de 60 segundos) la señal GPS de los pedidos en camino, y si la ubicación es interrumpida (2 minutos sin recibir una actualización del domiciliario, DEC-E95) sin reactivación, mantener el pedido en «en camino», registrar la última posición conocida con su hora exacta, solicitar reactivación al domiciliario y notificar la alerta de pérdida de señal al administrador y empleado del negocio. Origen: DEC-E24, DEC-E25, DEC-E58, DEC-E79, HU-029.
- RF-057. El sistema debe permitir al cliente visualizar en la Mini App el mapa interactivo con la ubicación en tiempo real del domiciliario asignado exclusivamente mientras su pedido permanezca en estado «en camino». Origen: DEC-E16, HU-030.
- RF-058. El sistema debe permitir al administrador del negocio y al empleado o vendedor consultar en la Mini App el mapa interactivo con todos los domiciliarios en ruta (estado «en camino») pertenecientes únicamente a su establecimiento. Origen: contexto 3.3, DEC-E16, HU-031.
- RF-059. El sistema debe permitir al administrador del negocio consultar el trazado completo del recorrido realizado en un pedido finalizado de su negocio si la antigüedad del pedido no supera los 30 días calendarios. Origen: DEC-E15, DEC-E33, HU-032.
- RF-060. El sistema debe eliminar de forma permanente la información del recorrido histórico de un pedido transcurridos 30 días calendarios desde su finalización, conservando únicamente la fecha, hora, estado final y responsable. Origen: DEC-E15, HU-032.
- RF-061. El sistema debe mostrar al domiciliario en el mapa de la Mini App una ruta trazada desde su posición actual en tiempo real hasta el punto de entrega del cliente (pin enviado por el cliente o punto marcado por el negocio) mientras el pedido esté «en camino». Origen: DEC-E73, DEC-E74, DEC-E82, HU-044.
- RF-062. El sistema debe enviar y actualizar periódicamente un mensaje de ubicación en tiempo real en el chat de Telegram del administrador, de los empleados y del cliente (si hizo el pedido por el bot o si el teléfono de un pedido registrado por el negocio coincide con el de un cliente registrado en Telegram en ese negocio) desde que el pedido pasa a «en camino» hasta que pasa a un estado final. Origen: DEC-E67, DEC-E73, DEC-E93, HU-045.
- RF-063. Al marcar el domiciliario un pedido «entregado» o al registrar una novedad que lo deja «con novedad», el sistema debe descontar definitivamente las unidades apartadas de sus productos; en una novedad, si el producto regresó, el negocio ajusta la cantidad a mano. Origen: DEC-E124.
- RF-064. Al marcar el domiciliario «entregado» un pedido cuyo cliente tiene cuenta de Telegram en el negocio (el cliente del pedido del bot o el cliente cuyo teléfono coincide en un pedido del negocio), el sistema debe enviarle un aviso con las opciones «Sí, lo recibí» y «No lo recibí»; si la forma de pago se cobra al entregar, el aviso indica el valor que el domiciliario confirmó cobrar. No aplica a pedidos en el local. Origen: DEC-E128, DEC-E131.
- RF-065. El sistema debe registrar la respuesta del cliente en la trazabilidad del pedido con fecha y hora, sin cambiar el estado «entregado», las ventas ni el inventario. Origen: DEC-E128.
- RF-066. Si el cliente responde que no recibió el pedido, el sistema debe avisar de inmediato al administrador y al empleado del negocio con el número del pedido, para que lo resuelvan por fuera del bot. Origen: DEC-E129.
- RF-067. El sistema debe aceptar la respuesta del cliente durante 24 horas desde la entrega y solo la primera; pasado el plazo, o si nunca responde, el pedido queda «sin confirmar por el cliente». Origen: DEC-E130.

### 6. Requisitos no funcionales
- RNF-010. Seguridad y Privacidad. Ninguna vista, notificación o mensaje en chat debe exponer identificadores de Telegram, ubicación en tiempo real ni historial de ubicación a usuarios no autorizados o pertenecientes a otros negocios. Se verifica con: prueba de autorización por rol y aislamiento entre negocios mediante inspección de respuestas de API y mensajes. Origen: contexto 3.2, 3.3, regla crítica 7.
- RNF-011. Integridad y Concurrencia. Las actualizaciones de estado del pedido («en camino», «entregado», «con novedad»), la verificación del tope de un solo pedido en camino por repartidor y la liberación de carga deben ejecutarse de forma atómica en el sistema. Se verifica con: prueba de concurrencia simulando solicitudes simultáneas sobre un mismo domiciliario y pedido. Origen: contexto 3.2, 3.8, DEC-E75.
- RNF-012. Oportunidad en Detección de Señal. La verificación del estado de transmisión de ubicación de domiciliarios en camino debe realizarse con una frecuencia tal que la alerta por pérdida de señal se emita con un retraso máximo de 60 segundos. Se verifica con: prueba de simulación de corte de señal y medición del tiempo transcurrido hasta la recepción de la alerta. Origen: DEC-E79.

### 7. Reglas de negocio
- BR-020. Restricción de cambio a «en camino» y consentimiento informado. El sistema debe rechazar el paso a «en camino» si el domiciliario no ha transmitido su ubicación en vivo o no cuenta con consentimiento explícito activo que autorice la difusión en chats de Telegram a personal/cliente y la transmisión de coordenadas al servicio de mapas para generar la ruta. Origen: DEC-E14, DEC-E38, DEC-E73, DEC-E74, HU-026.
- BR-021. Autorización de cambio de estado por domiciliario. Solo el domiciliario asignado al pedido puede pasar el estado a «en camino», «entregado» o registrar «con novedad». Intentos por parte del cliente, de otro domiciliario o de personal del negocio deben ser rechazados por el sistema. Origen: contexto 3.2, 3.3, 3.8, DEC-E22, HU-026.
- BR-022. Inmutabilidad de estados finales. Un pedido en estado final («entregado», «con novedad», «rechazado» o «cancelado») no permite cambios posteriores de estado ni registro de nuevas novedades. Origen: DEC-E21, DEC-E22, HU-028.
- BR-023. Visibilidad de ubicación para cliente restringida al estado «en camino». El cliente solo puede visualizar la posición del domiciliario (en mapa de Mini App o mensaje de chat) mientras el pedido esté en estado «en camino». En estados previos o finales, el rastreo en vivo se inhabilita. Origen: DEC-E14, DEC-E16, DEC-E73, HU-030, HU-045.
- BR-024. Aislamiento multinegocio en mapas y chats. El personal del negocio solo visualiza domiciliarios y recorridos de su propio establecimiento; los mensajes de ubicación en chat solo se distribuyen a los usuarios autorizados de ese pedido específico. Origen: contexto 3.2, 3.3, DEC-E16, DEC-E67, HU-031, HU-032, HU-045.
- BR-025. Retención de recorrido por 30 días. Los puntos de geolocalización del recorrido se conservan durante 30 días calendarios contados desde la finalización del pedido. Cumplido dicho plazo, se eliminan automáticamente. Origen: DEC-E15, HU-032.
- BR-026. Liberación de cupo de domiciliario al finalizar. Al cambiar un pedido al estado «entregado» o «con novedad», el sistema descuenta 1 unidad de la carga simultánea actual del domiciliario asignado. Origen: DEC-E12, DEC-E30, HU-027, HU-028.
- BR-027. Registro de recaudo al entregar. Para pedidos cuya forma de pago asignada tenga un tipo distinto a transferencia (efectivo o datáfono), el sistema exige la confirmación explícita de «cobrado» por parte del domiciliario para marcar la entrega. Origen: DEC-E56, DEC-E57, HU-027.
- BR-028. Límite estricto de un solo pedido en camino por domiciliario. El sistema impide que un domiciliario inicie el estado «en camino» de un pedido si ya mantiene otro pedido activo en estado «en camino», con el fin de proteger la privacidad de las direcciones de los clientes. Origen: DEC-E75, HU-046.
- BR-029. Emisión de seguimiento en chat según canal de registro del cliente. Los mensajes de ubicación en tiempo real en chat de Telegram hacia el cliente se emiten si el cliente hizo el pedido por el bot, o si el pedido lo registró el negocio y su teléfono coincide con el de un cliente registrado en Telegram en ese negocio. En los demás pedidos registrados por el negocio, el seguimiento por chat solo se envía al personal del negocio. Origen: DEC-E67, DEC-E73, DEC-E93, HU-045.
- BR-030. Umbral de señal perdida: la ubicación de un pedido «en camino» se considera interrumpida cuando pasan 2 minutos sin recibir una actualización del domiciliario; la alerta se emite como máximo 60 segundos después de cumplirse el umbral. El valor se revisa tras probar con un celular real. Origen: DEC-E95, DEC-E79.
- BR-031. Descuento del inventario al entregar: las unidades apartadas de un pedido se descuentan al terminar «entregado» o «con novedad» y dejan de figurar como apartadas. Origen: DEC-E124.
- BR-032. Confirmación de recibido: la confirmación o el reclamo del cliente es un registro de la trazabilidad; el pedido sigue «entregado» y cuenta en ventas aunque el cliente no responda o reclame; un reclamo se resuelve por fuera del bot. Origen: DEC-E128 a DEC-E131.

### 8. Flujo principal
1. El domiciliario asignado selecciona en el bot de Telegram un pedido de su negocio en estado «recogido» (DEC-E69).
2. El domiciliario inicia la transmisión de su ubicación en tiempo real en Telegram (si no ha aceptado el consentimiento de ubicación con las cláusulas de chats y servicio de mapas DEC-E38/DEC-E73, el sistema se lo solicita).
3. El domiciliario solicita cambiar el pedido a estado «en camino».
4. El sistema verifica que el domiciliario no tenga ningún otro pedido en estado «en camino» (DEC-E75).
5. El sistema le pide confirmación explícita (contexto 3.7).
6. El domiciliario confirma la operación.
7. El sistema verifica autenticación, rol, pertenencia al negocio, asignación del pedido y recepción activa de coordenadas en vivo.
8. El sistema actualiza el estado del pedido a «en camino», guardando fecha, hora exacta y responsable.
9. El sistema envía una notificación al cliente informando que su pedido va en camino con el enlace seguro a la Mini App, e inicia la emisión del mensaje de ubicación en tiempo real en los chats de Telegram del cliente (si aplica DEC-E67), del administrador y de los empleados.
10. En la Mini App, el domiciliario visualiza la ruta trazada desde su ubicación actual hasta el punto de entrega (DEC-E73, DEC-E82); el cliente y el personal del negocio visualizan las posiciones correspondientes en sus mapas.
11. Al llegar a la dirección de entrega, el domiciliario solicita marcar el pedido como «entregado».
12. Si el pedido tiene una forma de pago cuyo tipo no es transferencia, el sistema exige confirmar que ha cobrado el valor del servicio (DEC-E56, DEC-E57).
13. El sistema le pide confirmación explícita de la entrega (contexto 3.7).
14. El domiciliario confirma la entrega y el cobro correspondiente.
15. El sistema actualiza el pedido al estado final «entregado», detiene la emisión de mensajes de ubicación en chat, suspende el mapa en vivo para el cliente, libera 1 cupo de carga del domiciliario y notifica al cliente que el servicio concluyó.

### 9. Flujos alternativos y de excepción
- A1. Registro de novedad durante la entrega:
  1. Durante el trayecto en camino (paso 10 del flujo principal), el domiciliario selecciona registrar novedad.
  2. El sistema despliega las opciones: «cliente ausente», «dirección no encontrada», «cliente rechaza el pedido» u «otro motivo» (DEC-E55).
  3. Si elige «otro motivo», el domiciliario ingresa un texto breve explicativo.
  4. El domiciliario confirma la novedad tras la solicitud de confirmación del sistema (contexto 3.7).
  5. El sistema pasa el pedido al estado final «con novedad», detiene los mensajes de ubicación en chats y mapa en vivo para el cliente, libera el cupo de carga del domiciliario y notifica inmediatamente al administrador y al empleado del negocio.
- E1. Intento de pasar a «en camino» teniendo otro pedido en camino:
  1. En el paso 3 del flujo principal, el domiciliario intenta cambiar un pedido «recogido» a «en camino», teniendo ya un pedido activo en «en camino».
  2. El sistema rechaza la operación informando que debe finalizar la entrega en curso antes de iniciar un nuevo recorrido (BR-028, DEC-E75).
  3. El pedido permanece en estado «recogido».
- E2. Intento de pasar a «en camino» sin compartir ubicación o sin consentimiento:
  1. El domiciliario solicita pasar a «en camino» desde «recogido» sin transmitir ubicación o sin haber aceptado el consentimiento ampliado.
  2. El sistema invalida la solicitud (BR-020).
  3. El bot informa los requisitos faltantes y mantiene el pedido en «recogido».
- E3. Interrupción de señal de ubicación en ruta:
  1. En estado «en camino», el domiciliario detiene o pierde la transmisión de ubicación.
  2. En la revisión periódica automatizada (retraso máximo de 60 segundos, DEC-E79), el sistema detecta la ausencia de señal.
  3. El sistema mantiene el pedido en estado «en camino», fija la última posición reportada con su hora exacta (DEC-E24, DEC-E58) y envía una alerta al administrador, al empleado y al domiciliario solicitando reactivar la señal.
  4. El pedido continúa en «en camino»; el negocio coordina la reactivación fuera del bot y el domiciliario puede marcar «entregado» o registrar novedad cuando corresponda.
  5. Si el domiciliario reactiva la ubicación, el sistema reanuda la actualización en vivo en mapas y chats de Telegram.

### 10. Casos límite
- CL-010. Interrupción prolongada de señal GPS sin reactivación: El pedido permanece en estado «en camino» mostrando la última ubicación conocida con su hora exacta, permitiendo culminar la entrega o registrar novedad, mientras la alerta de pérdida de señal se emitió con un retraso no mayor a 60 segundos desde la falla. Origen: DEC-E24, DEC-E58, DEC-E79, HU-029.
- CL-011. Consulta de recorrido en el límite exacto de 30 días calendarios: El sistema permite la visualización del mapa de recorrido si la consulta ocurre dentro de los 30 días calendarios (720 horas) posteriores a la finalización; transcurrido el segundo posterior, las coordenadas son depuradas conservando únicamente la trazabilidad del estado. Origen: DEC-E15, BR-025.
- CL-012. Pedido a domicilio registrado por el negocio para cliente sin Telegram: Al pasar el pedido a «en camino», el mapa en la Mini App y los mensajes de chat de Telegram actualizan la posición exclusivamente para el administrador y los empleados; no se genera ningún mensaje por canal conversacional hacia el cliente. Origen: DEC-E67, DEC-E73, BR-029, HU-045.
- CL-013. El cliente toca «Sí, lo recibí» y luego «No lo recibí» (o al revés): solo vale la primera respuesta y se le informa que ya había respondido. Origen: DEC-E130.

### 11. Criterios de aceptación
- AC-050. Dado un pedido en estado «recogido» asignado al domiciliario D1 del negocio N1, cuando D1 no posee ningún otro pedido en estado «en camino», transmite su ubicación en tiempo real en Telegram y cuenta con el consentimiento de ubicación firmado (el cual incluye la cláusula de difusión en chats y servicio de mapas), si inicia el cambio a «en camino», entonces el sistema le solicita confirmación previa antes de ejecutar la operación (Verifica RF-050, BR-020, BR-021, BR-028, HU-026, HU-046).
- AC-051. Dado que el domiciliario D1 confirma pasar el pedido a «en camino», cuando el sistema procesa la solicitud, entonces actualiza el estado a «en camino», registra fecha, hora y responsable, envía la notificación al cliente con el enlace a la Mini App e inicia el envío del mensaje de ubicación en tiempo real en los chats de Telegram autorizados (Verifica RF-051, RF-052, RF-053, RF-062, HU-026, HU-045).
- AC-052. Dado un pedido en estado «recogido» asignado a D1, cuando D1 intenta cambiar el estado a «en camino» sin transmitir su ubicación en vivo, entonces el sistema rechaza la operación, mantiene el pedido en «recogido» e informa el requisito faltante (Verifica BR-020, HU-026).
- AC-053. Dado un pedido del negocio N1 asignado al domiciliario D1, cuando un usuario con rol de cliente o un domiciliario D2 intenta cambiar el estado a «en camino», entonces el sistema rechaza la solicitud y no modifica los datos del pedido (Verifica BR-021, HU-026).
- AC-054. Dado un pedido en estado «en camino» asignado a D1 con forma de pago de tipo transferencia, cuando D1 marca el pedido como «entregado» y confirma la acción, entonces el sistema pasa el pedido al estado final «entregado», registra fecha, hora y responsable, suspende la ubicación para el cliente en chats y mapa, libera 1 cupo de carga de D1 y notifica la entrega al cliente (Verifica RF-054, BR-022, BR-026, HU-027).
- AC-055. Dado un pedido en estado «en camino» asignado a D1, cuando D1 selecciona registrar novedad, elige una opción del catálogo («cliente ausente», «dirección no encontrada», «cliente rechaza el pedido» u «otro motivo» con texto breve) y confirma, entonces el sistema actualiza el pedido a «con novedad», detiene el seguimiento para el cliente, libera la carga de D1 y notifica con detalles al administrador y empleado (Verifica RF-055, BR-022, BR-026, HU-028).
- AC-056. Dado un pedido que ya se encuentra en estado final («entregado», «con novedad», «rechazado» o «cancelado»), cuando un usuario intenta modificar su estado o registrar una novedad, entonces el sistema rechaza la acción informando que el servicio finalizó (Verifica BR-022, HU-028).
- AC-057. Dado un pedido en estado «en camino», cuando el domiciliario interrumpe la ubicación en tiempo real, entonces el sistema, mediante su revisión periódica automatizada, detecta la falla dentro de un retraso máximo de 60 segundos, mantiene el pedido en «en camino» registrando la última posición con su hora, notifica al administrador y al empleado, y permite culminar el servicio como entregado o con novedad (Verifica RF-056, RNF-012, CL-010, HU-029).
- AC-058. Dado un pedido con señal de ubicación interrumpida, cuando el domiciliario reactiva la transmisión en Telegram, entonces el sistema reanuda la actualización en vivo en la Mini App y chats de Telegram sin reiniciar el pedido (Verifica RF-056, HU-029).
- AC-059. Dado un cliente C1 con un pedido propio en estado «en camino», cuando abre la Mini App, entonces el sistema muestra el mapa interactivo presentando únicamente la posición del domiciliario asignado y el punto de entrega (Verifica RF-057, BR-023, HU-030).
- AC-060. Dado un cliente C1 cuyo pedido cambia a «entregado» o «con novedad», cuando accede a la Mini App, entonces el sistema inhabilita el mapa en tiempo real y presenta un aviso de servicio finalizado (Verifica BR-023, HU-030).
- AC-061. Dado un cliente C1 autenticado, cuando intenta abrir el enlace de seguimiento de un pedido de otro cliente C2 o de otro negocio N2, entonces el sistema deniega el acceso sin exponer datos de ubicación (Verifica RNF-010, BR-024, HU-030).
- AC-062. Dado un administrador A1 o empleado E1 del negocio N1, cuando abre la Mini App en la vista de monitoreo de negocio, entonces el sistema muestra en el mapa a todos los domiciliarios de N1 que tienen pedidos en estado «en camino» (Verifica RF-058, BR-024, HU-031).
- AC-063. Dado un domiciliario o cliente, cuando intenta ingresar a la vista de monitoreo general del negocio en la Mini App, entonces el sistema rechaza el acceso por falta de permisos (Verifica BR-024, HU-031).
- AC-064. Dado el administrador A1 del negocio N1, cuando consulta el detalle de un pedido finalizado de N1 con antigüedad menor o igual a 30 días calendarios, entonces el sistema presenta el mapa con el trazado histórico del recorrido (Verifica RF-059, BR-025, HU-032).
- AC-065. Dado el administrador A1 del negocio N1, cuando consulta un pedido finalizado con antigüedad mayor a 30 días calendarios, entonces el sistema informa que el historial fue eliminado por política de privacidad, conservando únicamente los datos generales del estado (Verifica RF-060, BR-025, HU-032).
- AC-066. Dado un pedido en estado «en camino» asignado a D1 cuya forma de pago es cobrada al entregar (efectivo o datáfono), cuando D1 marca como «entregado», entonces el sistema exige confirmar «cobrado», y al confirmar, registra el estado final «entregado» con la marca de cobro, libera la carga de D1 y notifica al cliente (Verifica RF-054, BR-027, HU-027).
- AC-067. Dado el domiciliario D1 que ya posee un pedido P1 en estado «en camino», cuando intenta pasar un pedido P2 (en estado «recogido») al estado «en camino», entonces el sistema rechaza el cambio, mantiene P2 en «recogido» e informa que debe finalizar P1 antes de iniciar un nuevo recorrido (Verifica BR-028, RNF-011, HU-046).
- AC-068. Dado el domiciliario D1 con un pedido «en camino», cuando abre la Mini App, entonces el sistema despliega el mapa con la ruta dibujada desde su posición en tiempo real enviada por Telegram hasta el punto de entrega del cliente (pin del cliente o punto fijado por el negocio) (Verifica RF-061, HU-044).
- AC-069. Dado un pedido en estado «en camino» realizado por un cliente C1 mediante el bot de Telegram, cuando el domiciliario se desplaza, entonces el sistema actualiza de manera continua el mensaje de ubicación en tiempo real en los chats de Telegram de C1, del administrador y de los empleados del negocio (Verifica RF-062, BR-029, HU-045).
- AC-070. Dado un domiciliario D1 que no ha aceptado la versión del consentimiento de ubicación que incluye la cláusula de difusión de su posición en chats de Telegram y envío de coordenadas al servicio de mapas, cuando intenta pasar un pedido a «en camino», entonces el sistema le despliega el texto de autorización y le impide iniciar ruta hasta que presione el botón de aceptación (Verifica RF-050, BR-020, HU-026).
- AC-071. Dado un pedido registrado por el negocio cuyo teléfono no coincide con ningún cliente registrado en Telegram en ese negocio, cuando el pedido pasa a «en camino», entonces el sistema no emite mensajes de seguimiento por chat hacia el cliente, manteniendo las actualizaciones en chat exclusivamente para el personal del negocio (Verifica RF-062, BR-029, CL-012, HU-045).
- AC-072. Dado un pedido registrado por el negocio cuyo teléfono coincide con el de un cliente registrado en Telegram en ese negocio, cuando el pedido pasa a «en camino», entonces el sistema envía y actualiza el mensaje de ubicación en el chat de ese cliente igual que en un pedido del bot (Verifica RF-062, BR-029, DEC-E93).
- AC-073. Dado un pedido «en camino» cuya última ubicación se recibió hace 1 minuto y 59 segundos, cuando corre la revisión periódica, entonces el sistema no emite alerta; dado que pasan 2 minutos sin ubicación, cuando transcurren como máximo 60 segundos más, entonces el sistema ya registró la interrupción y avisó al administrador y a los empleados.
- AC-074. Dado un pedido «en camino» con 2 «Arepa» apartadas, cuando el domiciliario lo marca entregado, entonces esas 2 unidades dejan de estar apartadas y las disponibles de «Arepa» no cambian.
- AC-075. Dado un pedido «en camino» con 2 «Arepa» apartadas, cuando termina «con novedad», entonces las 2 unidades se descuentan y no vuelven a disponibles.
- AC-076. Dado un pedido de C1 con forma de pago en efectivo que el domiciliario entrega confirmando que cobró $11.000, cuando lo marca entregado, entonces C1 recibe el aviso «El domiciliario indicó que entregó tu pedido y cobró $11.000. ¿Lo recibiste?» con las opciones «Sí, lo recibí» y «No lo recibí», y el pedido queda «entregado».
- AC-077. Dado ese aviso, cuando C1 toca «Sí, lo recibí», entonces la trazabilidad registra la confirmación del cliente con fecha y hora; si vuelve a responder, entonces el sistema le informa que ya había respondido y no cambia nada.
- AC-078. Dado ese aviso, cuando C1 toca «No lo recibí», entonces la trazabilidad registra el reclamo, el administrador y el empleado del negocio reciben un aviso con el número del pedido y el pedido sigue «entregado».
- AC-079. Dado un pedido entregado hace más de 24 horas sin respuesta, cuando C1 toca una de las opciones, entonces el sistema le informa que el plazo para responder terminó y el pedido sigue «sin confirmar por el cliente».
- AC-080. Dado un pedido del negocio a domicilio con el teléfono de un cliente del bot, cuando se entrega, entonces ese cliente recibe el aviso para confirmar; dado un pedido sin coincidencia de teléfono o en el local, entonces no se envía.

### 12. Dependencias
- SPEC-002: Configuración del negocio (usuarios, personal, roles, formas de pago).
- SPEC-004: Registro y gestión de pedidos (creación, punto de entrega marcado o pin del cliente).
- SPEC-005: Asignación, despacho y marcación del estado «recogido» (DEC-E69).

### 13. Restricciones
- Proyecto individual, guiado por especificaciones (SDD): comprensión del problema, especificación funcional, especificación técnica, planificación, desarrollo guiado por especificaciones, pruebas y validación, documentación y demostración. (Contexto sección 4)
- Se reutilizan los agentes de IA del primer proyecto, con evidencia de su uso: agente, tarea, instrucciones o contexto, resultado y validación de la estudiante. (Contexto sección 4)
- La solución funciona de manera independiente. Las integraciones con otros aplicativos son complementarias, nunca condición para operar. (Contexto sección 4)
- Entregables: especificación funcional y criterios de aceptación; especificación técnica y arquitectura; modelo de datos y componentes; evidencias de uso de los agentes; código fuente organizado y ejecutable; plan y evidencias de pruebas funcionales; manual breve de uso y documentación técnica; demostración de los flujos principales. (Contexto sección 4)
- Criterios de valoración: calidad, claridad y trazabilidad de las especificaciones; correspondencia entre requisitos, implementación y criterios de aceptación; funcionamiento de los procesos principales y reglas de negocio; calidad técnica y mantenibilidad; uso crítico, documentado y verificable de los agentes; pruebas, documentación y demostración. (Contexto sección 4)
- Plazo: sin fecha exacta; todo lo especificado debe quedar construido (DEC-E80). (Contexto sección 4)
- El enunciado exige protección de datos personales y acceso únicamente a la información autorizada (3.3). (Contexto sección 6)
- Colombia: artículo 15 de la Constitución (habeas data), Ley 1581 de 2012 y Decreto 1377 de 2013, compilado en el Decreto 1074 de 2015 (autorización previa, expresa e informada; aviso de privacidad; política de tratamiento; derechos de los titulares; transmisión y transferencia de datos). Autoridad: Superintendencia de Industria y Comercio. (Contexto sección 6)
- Referencia internacional de buenas prácticas: principios del Reglamento General de Protección de Datos de la Unión Europea (minimización, limitación de finalidad y de plazo de conservación, transparencia). (Contexto sección 6)
- Textos de los avisos: docs/legal/avisos-de-privacidad.md. (Contexto sección 6)

### 14. Fuera de alcance
- No es una central de repartidores (Contexto sección 5).
- No es un marketplace (Contexto sección 5).
- No cobra comisión por pedido ni por entrega (Contexto sección 5).
- No depende de otro aplicativo para su funcionamiento básico (Contexto sección 5).
- El sistema no detecta desvíos de ruta ni usa geocercas (geofencing). Origen: DEC-E60.
- [Servicio y proveedor de cálculo y renderizado de mapas y rutas]: tema para arquitectura. Origen: RF-057, RF-058, RF-061.
- [Mecanismo de tareas programadas cada minuto para la verificación de señal GPS activa]: tema para arquitectura. Origen: RF-056, RNF-012, DEC-E79.
- [Mecanismo de depuración periódica de recorridos de más de 30 días en base de datos]: tema para arquitectura. Origen: RF-060.

### 15. Preguntas abiertas
- OPEN-Q-001: Respondida (DEC-001).
- OPEN-Q-002: Respondida (DEC-002).
- OPEN-Q-003: Respondida (DEC-003).

### 16. Trazabilidad
- HU-026: RF-050, RF-051, RF-052, RF-053; BR-020, BR-021, BR-028; AC-050, AC-051, AC-052, AC-053, AC-070.
- HU-027: RF-051, RF-052, RF-054; BR-021, BR-022, BR-026, BR-027; AC-054, AC-066.
- HU-028: RF-051, RF-052, RF-055; BR-021, BR-022, BR-026; AC-055, AC-056.
- HU-029: RF-056; RNF-012; BR-024; AC-057, AC-058; CL-010.
- HU-030: RF-053, RF-057; BR-023, BR-024; AC-059, AC-060, AC-061.
- HU-031: RF-058; BR-024; AC-062, AC-063.
- HU-032: RF-059, RF-060; BR-025; AC-064, AC-065; CL-011.
- HU-044: RF-061; BR-020, BR-023; AC-068.
- HU-045: RF-062; BR-023, BR-024, BR-029; AC-051, AC-069, AC-071; CL-012.
- HU-046: RF-050; RNF-011; BR-028; AC-050, AC-067.
- RF-050: Origen: DEC-E14, DEC-E22, DEC-E38, DEC-E69, DEC-E73, DEC-E74, DEC-E75, HU-026, HU-046; verificado por AC-050, AC-067, AC-070.
- RF-051: Origen: contexto 3.7, HU-026, HU-027, HU-028; verificado por AC-051, AC-054, AC-055.
- RF-052: Origen: contexto 3.2, 3.8, DEC-E21, DEC-E22; verificado por AC-051, AC-054, AC-055.
- RF-053: Origen: DEC-E17, HU-026, HU-030; verificado por AC-051, AC-059.
- RF-054: Origen: DEC-E14, DEC-E22, DEC-E30, DEC-E56, DEC-E57, HU-027; verificado por AC-054, AC-066.
- RF-055: Origen: DEC-E21, DEC-E22, DEC-E25, DEC-E55, HU-028; verificado por AC-055.
- RF-056: Origen: DEC-E24, DEC-E25, DEC-E58, DEC-E79, HU-029; verificado por AC-057, AC-058.
- RF-057: Origen: DEC-E16, HU-030; verificado por AC-059.
- RF-058: Origen: contexto 3.3, DEC-E16, HU-031; verificado por AC-062.
- RF-059: Origen: DEC-E15, DEC-E33, HU-032; verificado por AC-064.
- RF-060: Origen: DEC-E15, HU-032; verificado por AC-065.
- RF-061: Origen: DEC-E73, DEC-E74, DEC-E82, HU-044; verificado por AC-068.
- RF-062: Origen: DEC-E67, DEC-E73, HU-045; verificado por AC-051, AC-069, AC-071.
- RNF-010: Origen: contexto 3.2, 3.3, regla crítica 7; verificado con prueba de autorización por rol y aislamiento entre negocios mediante inspección de respuestas de API y mensajes.
- RNF-011: Origen: contexto 3.2, 3.8, DEC-E75; verificado con prueba de concurrencia simulando solicitudes simultáneas sobre un mismo domiciliario y pedido.
- RNF-012: Origen: DEC-E79; verificado con prueba de simulación de corte de señal y medición del tiempo transcurrido hasta la recepción de la alerta.
- BR-020: Origen: DEC-E14, DEC-E38, DEC-E73, DEC-E74, HU-026; verificado por AC-050, AC-052, AC-070.
- BR-021: Origen: contexto 3.2, 3.3, 3.8, DEC-E22, HU-026; verificado por AC-050, AC-053.
- BR-022: Origen: DEC-E21, DEC-E22, HU-028; verificado por AC-054, AC-055, AC-056.
- BR-023: Origen: DEC-E14, DEC-E16, DEC-E73, HU-030, HU-045; verificado por AC-059, AC-060, AC-068.
- BR-024: Origen: contexto 3.2, 3.3, DEC-E16, DEC-E67, HU-031, HU-032, HU-045; verificado por AC-061, AC-062, AC-063, AC-069.
- BR-025: Origen: DEC-E15, HU-032; verificado por AC-064, AC-065.
- BR-026: Origen: DEC-E12, DEC-E30, HU-027, HU-028; verificado por AC-054, AC-055.
- BR-027: Origen: DEC-E56, DEC-E57, HU-027; verificado por AC-066.
- BR-028: Origen: DEC-E75, HU-046; verificado por AC-050, AC-067.
- BR-029: Origen: DEC-E67, DEC-E73, HU-045; verificado por AC-069, AC-071.
- CL-010: Origen: DEC-E24, DEC-E58, DEC-E79, HU-029; verificado por AC-057.
- CL-011: Origen: DEC-E15, BR-025; verificado por AC-064, AC-065.
- CL-012: Origen: DEC-E67, DEC-E73, BR-029, HU-045; verificado por AC-071.
- BR-030: Origen: DEC-E95, DEC-E79; verificado por AC-057, AC-073.
- AC-072: verifica RF-062 y BR-029 (DEC-E93).
- RF-063, BR-031: Origen: DEC-E124; verificado por AC-074, AC-075.
- RF-064: Origen: DEC-E128, DEC-E131; verificado por AC-076, AC-080.
- RF-065, BR-032: Origen: DEC-E128; verificado por AC-077.
- RF-066: Origen: DEC-E129; verificado por AC-078.
- RF-067, CL-013: Origen: DEC-E130; verificado por AC-077, AC-079.

### 17. Historial de cambios
- Versión 0.1: creación inicial a partir de la necesidad y las historias aprobadas HU-26 a HU-32 de EPIC-004.
- Versión 1.0: versión Candidata. Se incorporan las respuestas del equipo DEC-001 (catálogo de novedades DEC-E55), DEC-002 (confirmación de cobro presencial al entregar DEC-E56, DEC-E57) y DEC-003 (permanencia del estado en camino ante pérdida de GPS DEC-E58).
- Versión 1.1: corrección manual de la revisión cruzada de las SPEC (2026-11-21), sin modelo, aprobada por la estudiante: se reemplaza «backend» por «el sistema»; BR-024 se precisa según DEC-E33 y la detección de desvíos de ruta pasa a fuera de alcance (DEC-E60).
- Versión 1.1 (aprobación): aprobada y congelada por el equipo.
- Versión 1.2: versión Candidata por solicitud de cambios del equipo basada en las decisiones DEC-E66 a DEC-E85:
- Versión 1.3: corrección manual de la revisión cruzada de las SPEC (2026-11-27), aplicada por el asistente Claude Code sin modelo y aprobada por Camila: el cliente de un pedido registrado por el negocio recibe el seguimiento por chat si su teléfono coincide con un cliente registrado (DEC-E93).
- Versión 1.3 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
  - Transición a «en camino» parte del estado «recogido» (DEC-E69).
  - Restricción de un solo pedido en camino por domiciliario (DEC-E75, HU-046).
  - Visualización de la ruta trazada para el domiciliario en la Mini App (DEC-E73, DEC-E74, DEC-E82, HU-044).
  - Emisión de mensaje de ubicación en tiempo real en chat de Telegram para personal y clientes de la plataforma (DEC-E67, DEC-E73, HU-045).
  - Retraso máximo de 60 segundos en la revisión periódica de señal GPS interrumpida (DEC-E79).
  - Actualización de las condiciones del consentimiento de ubicación (DEC-E38, DEC-E73).
  - Incorporación de HU-044, HU-045 y HU-046.
- Versión 1.4: correcciones de la revisión S1 (2026-11-27), aplicadas por el asistente Claude Code sin modelo con las decisiones de Camila; pendiente de su aprobación: umbral de 2 minutos de señal perdida (DEC-E95) y retraso exacto de 60 segundos en lugar de «aproximadamente» (H-001, H-002); «rechazado» en AC-056 (H-005); traza de AC-072 (H-006). El enlace al mapa de RF-053 se construye en el incremento 3 (DEC-E101, H-003).
- Versión 1.4 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.5: cambio pedido por Camila (2026-11-28), aplicado por el asistente Claude Code sin modelo; pendiente de su aprobación: inventario por producto (DEC-E124).
- Versión 1.5 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.6: cambio pedido por Camila (2026-11-29), aplicado por el asistente Claude Code sin modelo; pendiente de su aprobación: confirmación de recibido por el cliente (DEC-E128, DEC-E129, DEC-E130, DEC-E131).

## Verificación
- Completitud: cumple. Se han incorporado todas las modificaciones indicadas en la solicitud sin omitir reglas, historias ni condiciones de la seccion de contexto.
- Consistencia interna: cumple. Las transiciones de estado («recogido» → «en camino» → «entregado» / «con novedad»), las restricciones de carga atómica por domiciliario (máximo 1 pedido en camino) y las opciones de seguimiento en mapas y chats no presentan contradicciones.
- Consistencia con el contexto: cumple. Se alinearon los comportamientos con las decisiones DEC-E66 a DEC-E85, respetando de forma estricta las reglas críticas de aislamiento multinegocio y privacidad de datos sensibles.
- No ambigüedad: cumple. Todos los comportamientos del sistema se expresan mediante reglas funcionales neutras y comprobables.
- Verificabilidad: cumple. Cada RF, RNF, BR y CL cuenta con criterios de aceptación estructurados en formato Dado/Cuando/Entonces y métodos formales de prueba.
- Cobertura de actores: cumple. Se cubren todos los actores con historias y criterios claros (Domiciliario: HU-026 a HU-028, HU-044, HU-046; Empleado: HU-029; Cliente: HU-030, HU-045; Administrador: HU-031, HU-032).
- Cobertura de AC: cumple. Se asociaron criterios de aceptación específicos a la totalidad de RF, RNF y BR definidos.
- Trazabilidad: cumple. La sección 16 correlaciona individualmente cada HU, RF, RNF, BR y CL con su origen normativo y sus criterios de aceptación.
- No invención: cumple. Se omitió toda denominación tecnológica o comercial concreta de servicios de mapas, infraestructuras de despliegue o motores de tareas programadas, remitiendo la elección técnica al agente de arquitectura en la sección 14.
- Delimitación: cumple. Los aspectos exclusivamente tecnológicos (renderizado de mapas, gestión de tareas en background de baja latencia y esquemas de depuración) están derivados a la sección 14.

## Siguiente paso
La SPEC-006 versión 1.4 quedó aprobada y congelada.
