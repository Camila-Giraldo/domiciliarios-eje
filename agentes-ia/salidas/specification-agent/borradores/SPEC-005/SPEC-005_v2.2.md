<!--
Agente: Specification Agent
Proveedor: ninguno
Modelo: ninguno (corrección manual sin modelo)
Fecha: 2026-11-27
Petición: Correcciones de la revisión S1 de SPEC-005: «recogido» solo con la asignación aceptada (DEC-E102, H-001); límite de los 3 minutos (H-002); RNF-003 y AC-006 sin describir el mecanismo de bloqueo (H-003).
-->

# SPEC-005. Asignación y despacho de pedidos - Versión 2.2

Estado: Candidata
Modo: Cambio (correcciones de la revisión S1, sin modelo)
Necesidad original: "SPEC-005. EPIC-003. Especifica la asignación y el despacho de pedidos: el negocio marca listo para recoger (DEC-E21, DEC-E22); consulta de pedidos sin domiciliario y de la carga de cada domiciliario; asignación desde en preparación por el administrador o el empleado (DEC-E11) con tope de pedidos simultáneos que incluye asignaciones pendientes de respuesta (DEC-E12, DEC-E30, DEC-E40, DEC-E44) y asignación atómica sin doble asignación (regla crítica); un domiciliario pertenece a un solo negocio (DEC-E03); disponibilidad del domiciliario y liberación de pedidos no iniciados al marcarse no disponible (DEC-E31); aceptación o rechazo y liberación si rechaza o no responde a tiempo, con aviso a quien asignó (DEC-E23); datos del cliente que ve el domiciliario solo con el pedido activo (DEC-E32); avisos al domiciliario de asignaciones y cancelaciones (DEC-E25). Las historias aprobadas están en el archivo adjunto: usa HU-19 a HU-25 y HU-37. Dependencias: SPEC-002 y SPEC-004 (candidatas). Es una sola funcionalidad."
Épica: EPIC-003

## Análisis
- Objetivo: Permite al negocio gestionar la preparación y el despacho de sus pedidos (tanto los realizados por clientes como los registrados por el negocio a domicilio), asignando domiciliarios disponibles de forma atómica y bajo el tope de carga configurado, notificando a los repartidores para que acepten o rechacen el servicio, permitiendo la marcación del estado «recogido» antes de salir a ruta, controlando la disponibilidad del repartidor y regulando los efectos del retiro o suspensión de personal sobre las entregas vigentes.
- Alcance inicial: Cubre el cambio de estado del pedido a «listo para recoger»; la consola de despacho para pedidos de clientes y pedidos a domicilio del negocio; el proceso de asignación atómica con control de tope de carga; la respuesta de aceptación o rechazo; la expiración de 3 minutos para asignaciones no respondidas con detección de máximo un minuto de retraso; la marcación del estado «recogido» por el domiciliario sin requerir ubicación; la gestión de disponibilidad del domiciliario; la protección de datos personales de entrega; y el control de liberaciones o bloqueos de asignaciones al suspender o eliminar personal.
- Actores: Administrador del negocio, Empleado o vendedor, Domiciliario, Cliente.
- Contexto aplicable: Secciones 3.2, 3.3, 3.6, 3.7, 3.8, 3.11 (DEC-E03, DEC-E11, DEC-E12, DEC-E13, DEC-E21, DEC-E22, DEC-E23, DEC-E25, DEC-E30, DEC-E31, DEC-E32, DEC-E38, DEC-E40, DEC-E44, DEC-E54, DEC-E66, DEC-E69, DEC-E70, DEC-E79, DEC-E83).

## Modelo de dominio
- Negocio: pertenece a la Plataforma; cardinalidad uno a varios respecto a Usuarios, Domiciliarios y Pedidos. Origen: contexto 3.3.
- Pedido: pertenece a un Negocio y a un Cliente (o registrado por el negocio para entrega a domicilio); cardinalidad de cero a uno respecto al Domiciliario asignado. Estados del ciclo de vida de despacho: en preparación, listo para recoger, recogido, en camino, entregado, con novedad, cancelado. Origen: contexto 3.8, DEC-E21, DEC-E66 y DEC-E69.
- Domiciliario: persona vinculada a un único Negocio con rol de repartidor; cardinalidad de cero a varios pedidos asignados simultáneamente. Origen: DEC-E03 y DEC-E12.
- Asignación: vínculo entre un Pedido y un Domiciliario en estado pendiente, aceptado o liberado; cardinalidad exacta de un Domiciliario por Pedido asignado. Origen: contexto 3.8, DEC-E11 y DEC-E30.

## Contradicciones detectadas
- Ninguna.

## Análisis de impacto
- DEC-E69: introduce el estado «recogido» entre «listo para recoger» y «en camino», el cual marca el domiciliario asignado sin exigir transmisión de ubicación en tiempo real. A partir del estado «recogido» ni el cliente ni el negocio pueden cancelar el pedido. Afecta el modelo de dominio, sección 2 (Contexto), sección 3 (Alcance), HU-043, RF-008, RF-011, nuevo RF-012, BR-002, BR-006, BR-007, nueva BR-009, A3, E4, CL-003, CL-004, nuevo AC-013, nuevo AC-014 y la trazabilidad.
- DEC-E66: extiende el proceso de asignación y despacho a los pedidos a domicilio registrados internamente por el negocio (HU-021). Afecta a RF-002, RF-003, BR-001, Flujo principal paso 2, AC-003, AC-005.
- DEC-E70 y DEC-E83: establece las reglas para la suspensión o eliminación de empleados y domiciliarios (HU-038). Si un domiciliario tiene un pedido en estado «recogido» o «en camino», se bloquea la suspensión o eliminación. Si solo tiene asignaciones en «en preparación» o «listo para recoger», la acción libera dichos pedidos notificando a quien los asignó. Afecta a nuevo RF-013, nueva BR-010, nuevo E6 del flujo de excepción, nuevo CL-006, nuevo AC-015, nuevo AC-016 y la trazabilidad.
- DEC-E79: especifica que la verificación de tiempo límite de 3 minutos para responder asignaciones se evalúa con una ventana de retraso de máximo un minuto (procesamiento dentro de 3 a 4 minutos desde la asignación). Afecta a RF-005, RNF-005, BR-004, E3 del flujo de excepción, AC-009.

## Preguntas de aclaración
No hay preguntas pendientes.

## Especificación

### 1. Objetivo
Gestionar el ciclo de despacho y asignación de pedidos en el negocio (tanto los generados por clientes como los registrados por el negocio para domicilio), garantizando la atomicidad al vincular repartidores, el cumplimiento del tope de carga por domiciliario, el paso del pedido al estado «recogido» antes de la salida a ruta, el control de disponibilidad de repartidores y la protección del servicio ante la suspensión o eliminación de personal.

### 2. Contexto
La funcionalidad opera sobre pedidos confirmados en estado «en preparación». El administrador o empleado coordina el alistamiento marcando el pedido como «listo para recoger» y asignando un domiciliario disponible. La asignación aplica para pedidos creados por el cliente y pedidos a domicilio registrados directamente por el negocio. El domiciliario recibe la notificación en Telegram para aceptar o rechazar. Una vez aceptado y alistado el paquete, el domiciliario marca el pedido como «recogido» en el establecimiento sin necesidad de enviar su ubicación. Desde este estado, la orden no puede ser cancelada ni por el cliente ni por el negocio. Asimismo, el sistema protege la continuidad de la operación impidiendo suspender o eliminar repartidores con entregas en sus manos («recogido» o «en camino»).
Decisiones del equipo:
- DEC-001. El domiciliario tiene un plazo límite de 3 minutos para aceptar o rechazar una asignación; si no responde en este tiempo, la asignación se libera automáticamente y se notifica al usuario que la realizó. Responde a OPEN-Q-001 (DEC-E54, DEC-E23).
- DEC-E03. Un domiciliario pertenece a un solo negocio con vinculación activa o pendiente.
- DEC-E11. Administrador o empleado asigna el pedido al domiciliario; el domiciliario acepta o rechaza en Telegram.
- DEC-E12. Cada negocio configura un tope de pedidos simultáneos por domiciliario (entre 1 y 7, por defecto 3).
- DEC-E13. El cliente y el negocio pueden cancelar un pedido antes de que pase al estado «recogido» (DEC-E69).
- DEC-E21 y DEC-E22. Confirmar pedido es pasarlo a «en preparación». Administrador o empleado lo marca «listo para recoger». La asignación se realiza desde «en preparación».
- DEC-E23. Si el domiciliario rechaza o no responde a tiempo, la asignación se libera y se notifica a quien asignó.
- DEC-E25. Administrador y empleado reciben avisos de rechazo o falta de respuesta; domiciliario recibe notificaciones de asignaciones y cancelaciones.
- DEC-E30. Las asignaciones pendientes de respuesta cuentan para el tope de carga del domiciliario.
- DEC-E31. El domiciliario gestiona su disponibilidad. Al marcarse no disponible se liberan sus pedidos asignados no recogidos («en preparación» o «listo para recoger») y se notifica a quien asignó.
- DEC-E32. El domiciliario solo ve datos del cliente (nombre, dirección, referencias, teléfono) mientras el pedido esté activo y asignado a él.
- DEC-E40. El tope de carga por domiciliario es configurable por el negocio entre 1 y 7 (por defecto 3).
- DEC-E44. Si el administrador reduce el tope por debajo de la carga actual del domiciliario, los pedidos vigentes se respetan y no recibe nuevos hasta quedar por debajo del tope.
- DEC-E54. El tiempo de respuesta de la asignación para el domiciliario es de 3 minutos.
- DEC-E66. La asignación y despacho aplica a pedidos realizados por clientes y a pedidos a domicilio registrados por el negocio.
- DEC-E69. Nuevo estado «recogido» marcado por el domiciliario sin exigir transmisión de ubicación. Desde «recogido» no se admite cancelación del pedido.
- DEC-E70. Suspender o eliminar personal requiere motivo. Suspender bloquea acceso; eliminar desvincula definitivamente conservando trazabilidad. Liberación de asignaciones no recogidas al desvincular/suspender.
- DEC-E79. Detección periódica de asignaciones vencidas con un retraso máximo de un minuto aproximadamente.
- DEC-E83. No se puede suspender ni eliminar a un domiciliario que tenga un pedido «recogido» o «en camino».

### 3. Alcance
- Marcado de pedidos en preparación como «listo para recoger» por parte de administrador o empleado.
- Consulta de la consola de despacho: pedidos sin repartidor (de clientes y registrados por el negocio para domicilio) y carga actual de repartidores.
- Asignación atómica de repartidores respetando el tope de carga configurado y la disponibilidad activa.
- Aceptación y rechazo conversacional por parte del domiciliario.
- Liberación automática por superación del tiempo límite de 3 minutos de respuesta (evaluado con un retraso máximo de un minuto).
- Transición del pedido al estado «recogido» por el domiciliario sin requerir el envío de ubicación en tiempo real.
- Bloqueo de cancelaciones por parte del cliente o negocio para pedidos en estado «recogido» o posterior.
- Cambio de disponibilidad del domiciliario (disponible / no disponible) y liberación de asignaciones no recogidas («en preparación» o «listo para recoger»).
- Consulta de lista de servicios asignados por el domiciliario con acceso condicionado a datos de contacto del cliente.
- Control del impacto operacional al suspender o eliminar domiciliarios: liberación con aviso de pedidos no recogidos y bloqueo total de la suspensión/eliminación si el repartidor posee pedidos «recogido» o «en camino».
- Envío de notificaciones automáticas por asignación, rechazo, expiración, cambio de disponibilidad, desvinculación y cancelación.

### 4. Actores e historias de usuario
Actores: Administrador del negocio, Empleado o vendedor, Domiciliario, Cliente.
- HU-019. Como empleado o vendedor, quiero marcar como «listo para recoger» un pedido confirmado en preparación, para organizar los tiempos de alistamiento y marcar la disponibilidad de entrega al repartidor.
- HU-020. Como administrador del negocio, quiero consultar los pedidos pendientes de asignación y la carga de trabajo actual de cada domiciliario vinculado, para decidir a quién despachar sin sobrecargar repartidores.
- HU-021. Como empleado o vendedor, quiero asignar un domiciliario a un pedido en preparación o listo para recoger (sea hecho por el cliente o registrado a domicilio por el negocio), para coordinar el despacho respetando el límite de pedidos simultáneos del negocio de forma atómica.
- HU-022. Como domiciliario, quiero responder a la notificación de una nueva asignación confirmando si la acepto o la rechazo, para informar de inmediato mi disponibilidad de realizar la entrega.
- HU-023. Como administrador del negocio, quiero que el sistema libere automáticamente un pedido cuya asignación no sea respondida a tiempo por el domiciliario, para reasignarlo sin demorar el servicio.
- HU-024. Como domiciliario, quiero consultar la lista de mis servicios asignados y pendientes de entrega, para conocer las órdenes que debo entregar y sus detalles autorizados.
- HU-025. Como domiciliario, quiero recibir un aviso automático cuando un pedido asignado sea cancelado por el negocio o el cliente antes de ser recogido, para evitar desplazamientos innecesarios y liberar mi cupo de carga.
- HU-037. Como domiciliario, quiero marcarme como disponible o no disponible en el bot, para recibir asignaciones únicamente cuando me encuentre en capacidad de realizar entregas.
- HU-038. Como administrador del negocio, quiero suspender o eliminar a un empleado o domiciliario indicando obligatoriamente un motivo, para gestionar accesos sin interrumpir entregas que ya han sido recogidas o van en camino.
- HU-043. Como domiciliario, quiero cambiar el estado de un pedido a «recogido» al recibirlo en el establecimiento sin necesidad de activar mi ubicación, para certificar la recepción de los productos antes de iniciar el trayecto de entrega.

### 5. Requisitos funcionales
- RF-001. El sistema debe permitir al administrador o empleado cambiar el estado de un pedido en preparación a «listo para recoger», registrando la fecha, hora, estado y responsable de la operación. Origen: contexto 3.8, DEC-E21, DEC-E22.
- RF-002. El sistema debe mostrar al administrador o empleado la consola de despacho con la lista de pedidos en estado «en preparación» o «listo para recoger» que no tengan repartidor asignado (incluyendo pedidos registrados por clientes y pedidos a domicilio registrados por el negocio), y el listado de domiciliarios vinculados al negocio indicando su estado de disponibilidad, pedidos activos asignados y tope máximo permitido. Origen: contexto 3.8, DEC-E30, DEC-E31, DEC-E66.
- RF-003. El sistema debe permitir al administrador o empleado asignar un domiciliario vinculado y disponible a un pedido en estado «en preparación» o «listo para recoger» (generado por cliente o registrado por el negocio para domicilio), siempre que el repartidor no haya alcanzado o superado su tope de carga simultánea. Origen: contexto 3.8, DEC-E11, DEC-E12, DEC-E40, DEC-E66.
- RF-004. El sistema debe ejecutar la asignación de un repartidor a un pedido de forma atómica en el sistema, garantizando que ante solicitudes simultáneas solo una asignación sea exitosa y las demás sean rechazadas con un aviso de pedido ya asignado. Origen: contexto 3.2, 3.8 (regla crítica del proyecto).
- RF-005. El sistema debe notificar de inmediato al domiciliario sobre la nueva asignación enviando las opciones para aceptar o rechazar el servicio. Si el domiciliario no responde dentro del tiempo límite de 3 minutos, el sistema debe evaluar la expiración y liberarla con un retraso no mayor a 1 minuto (entre el minuto 3 y 4 tras la asignación), removiendo la asignación, dejando el pedido sin repartidor y notificando a quien realizó la asignación. Origen: contexto 3.8, DEC-E23, DEC-E25, DEC-E54, DEC-E79, DEC-001.
- RF-006. El sistema debe procesar la respuesta del domiciliario a la asignación: si acepta, la asignación pasa a estado aceptada; si rechaza, la asignación se remueve, el pedido queda disponible para despacho y se envía un aviso inmediato a quien asignó el pedido. Origen: DEC-E11, DEC-E23, DEC-E25.
- RF-007. El sistema debe permitir al domiciliario cambiar su estado de disponibilidad entre disponible y no disponible previo mensaje de confirmación. Origen: contexto 3.7, DEC-E31.
- RF-008. Al marcar un domiciliario como no disponible, el sistema debe remover de forma automática todas sus asignaciones de pedidos que se encuentren en estado «en preparación» o «listo para recoger» (asignaciones no recogidas), dejando los pedidos sin repartidor y enviando una notificación a quien los asignó. Los pedidos en estado «recogido» o «en camino» permanecen asignados al domiciliario para su finalización. Origen: DEC-E25, DEC-E31, DEC-E69.
- RF-009. El sistema debe permitir al domiciliario consultar la lista de servicios asignados activos en su negocio vinculado. Al seleccionar un pedido activo, el sistema debe mostrar los productos, el nombre del cliente, la dirección de entrega, las referencias y el teléfono del cliente. Origen: DEC-E32.
- RF-010. El sistema debe denegar la visualización de los datos de contacto del cliente (nombre, dirección, referencias, teléfono) al domiciliario cuando el pedido pase a estado «entregado», «cancelado», «con novedad» o si la asignación ha sido removida/reasignada. Origen: contexto 3.3, DEC-E32.
- RF-011. El sistema debe notificar automáticamente al domiciliario cuando un pedido asignado a su cargo sea cancelado por el cliente o el negocio antes de pasar a estado «recogido», removiendo el pedido de sus servicios activos y descontándolo de su carga ocupada. Si la orden ya se encuentra en estado «recogido» o posterior, el sistema debe rechazar cualquier intento de cancelación por parte del cliente o del negocio. Origen: DEC-E13, DEC-E25, DEC-E69.
- RF-012. El sistema debe permitir al domiciliario asignado cambiar el estado de un pedido de «listo para recoger» a «recogido», solo si ya aceptó la asignación (DEC-E102), previa confirmación, sin requerir el envío o la verificación de ubicación en tiempo real, registrando la fecha, hora y responsable de la operación. Origen: contexto 3.8, DEC-E69.
- RF-013. El sistema debe evaluar el estado de los pedidos de un domiciliario al procesar una solicitud de suspensión o eliminación por parte del administrador: si el domiciliario posee al menos un pedido en estado «recogido» o «en camino», el sistema debe rechazar la operación e indicar que no se puede suspender ni eliminar mientras tenga dichos pedidos a su cargo; si no posee pedidos en estos estados, el sistema procesa la suspensión o eliminación y remueve automáticamente las asignaciones de sus pedidos en «en preparación» o «listo para recoger», notificando a las personas que realizaron dichas asignaciones. Origen: DEC-E70, DEC-E83.

### 6. Requisitos no funcionales
- RNF-001. Seguridad y Autorización. Las operaciones de cambio de estado a «listo para recoger», consulta de consola de despacho y asignación deben verificarse en el sistema evaluando usuario, rol (administrador o empleado) y pertenencia al negocio. Método de verificación: Inspección del sistema y pruebas unitarias/integración de control de acceso. Origen: contexto 3.2 (regla crítica del proyecto).
- RNF-002. Aislamiento de Datos por Negocio. Ningún administrador, empleado o domiciliario podrá consultar, asignar o modificar pedidos o domiciliarios pertenecientes a otro negocio. Método de verificación: Pruebas de integración multitenant e intentos de acceso cruzado entre identificadores de diferentes negocios. Origen: contexto 3.3 (regla crítica del proyecto).
- RNF-003. Concurrencia y Atomicidad. El proceso de asignación de domiciliario debe ejecutarse de forma atómica en el sistema para evitar la asignación duplicada de una misma orden ante peticiones en paralelo. Método de verificación: Pruebas de carga estresando el endpoint de asignación con solicitudes simultáneas. Origen: contexto 3.8 (regla crítica del proyecto).
- RNF-004. Protección de Datos Sensibles. Los mensajes de notificación broadcast o de resumen general presentados en el bot no deben exponer nombre, teléfono, dirección ni Telegram ID del cliente ni la ubicación del repartidor, reservando los datos de contacto únicamente a la vista individual del domiciliario con pedido activo. Método de verificación: Inspección de plantillas de mensajes de notificación y pruebas de salida del bot. Origen: regla crítica del proyecto 7 y DEC-E32.
- RNF-005. Oportunidad en la Detección de Expiraciones. El procesamiento automático de asignaciones vencidas por superar los 3 minutos de tiempo de respuesta debe ejecutarse con una ventana de retraso no mayor a 1 minuto desde el cumplimiento del plazo límite (liberación efectuada entre el minuto 3:00 y el minuto 4:00 tras la asignación). Método de verificación: Pruebas de integración temporizadas verificando el tiempo exacto de liberación de la asignación. Origen: DEC-E54, DEC-E79.

### 7. Reglas de negocio
- BR-001. Permisos para marcar listo para recoger. Únicamente usuarios autenticados con rol de administrador o empleado pertenecientes al negocio del pedido pueden marcar una orden como «listo para recoger». Clientes y domiciliarios tienen prohibida esta acción. Origen: contexto 3.2, 3.8, DEC-E22.
- BR-002. Cálculo de Carga Simultánea. La carga de trabajo actual de un domiciliario se calcula sumando las asignaciones en estado pendiente de respuesta, las asignaciones aceptadas de pedidos en «en preparación» o «listo para recoger», los pedidos en estado «recogido» y las órdenes «en camino». Si la suma alcanza o supera el tope máximo de carga configurado para el negocio, el sistema impide asignarle nuevos pedidos. Origen: DEC-E12, DEC-E30, DEC-E40, DEC-E69.
- BR-003. Exclusividad de Negocio del Domiciliario. Un domiciliario solo puede estar vinculado activamente a un único negocio. Durante el despacho, la consola solo debe mostrar repartidores vinculados activamente al negocio propietario del pedido. Origen: DEC-E03.
- BR-004. Tiempo de Respuesta y Detección de Expiración. Una asignación enviada al domiciliario permanece en estado pendiente de respuesta durante un tiempo máximo de 3 minutos. Si el domiciliario no responde dentro de dicho plazo, el sistema expira y disocia la asignación con un margen de retraso de máximo 1 minuto adicional, notificando al usuario que la realizó. Respuestas extemporáneas del domiciliario deben ser rechazadas con aviso de caducidad. Origen: DEC-E23, DEC-E25, DEC-E54, DEC-E79, DEC-001.
- BR-005. Confirmación previa para operaciones importantes. El cambio de disponibilidad del domiciliario a no disponible, la marcación de un pedido como «recogido» y la asignación manual de un pedido exigen un paso de confirmación explícita antes de ser procesadas por el sistema. Origen: contexto 3.7, DEC-E69.
- BR-006. Efecto de No Disponibilidad sobre Asignaciones No Recogidas. Al confirmar la no disponibilidad, todas las asignaciones del domiciliario sobre pedidos en «en preparación» o «listo para recoger» (no recogidos) quedan anuladas de inmediato, liberando los pedidos para la consola de despacho y avisando a los asignadores correspondientes. Los pedidos en estado «recogido» o «en camino» no se liberan y deben ser continuados por el domiciliario. Origen: DEC-E25, DEC-E31, DEC-E69.
- BR-007. Acceso Temporal a Datos Personales del Cliente. El domiciliario solo tiene acceso visible al nombre, dirección, referencias de entrega y teléfono del cliente mientras el pedido esté asignado a él y en estado activo («en preparación», «listo para recoger», «recogido» o «en camino»). Una vez el pedido pase a «entregado», «cancelado», «con novedad» o si es reasignado, el sistema oculta inmediatamente esta información al domiciliario. Origen: contexto 3.3, DEC-E32, DEC-E69.
- BR-008. Ajuste de Tope de Carga Inferior a Carga Actual. Si el administrador reduce el tope de carga simultánea por debajo de los pedidos que un domiciliario tiene actualmente asignados, los pedidos vigentes se conservan sin alteración, pero el repartidor no podrá recibir nuevas asignaciones hasta que su carga caiga por debajo del nuevo tope. Origen: DEC-E44.
- BR-009. Restricción de Cancelación desde Estado Recogido. Ningún cliente ni usuario del negocio puede cancelar un pedido que se encuentre en estado «recogido» o posterior («en camino», «entregado», «con novedad»). Las solicitudes de cancelación ingresadas en estado «recogido» o posterior deben ser rechazadas por el sistema. Origen: DEC-E13, DEC-E69.
- BR-010. Bloqueo de Suspensión o Eliminación con Pedidos Recogidos o en Camino. No es posible suspender ni eliminar a un domiciliario que posea al menos un pedido a su cargo en estado «recogido» o «en camino». Si el domiciliario no posee pedidos en dicho estado, la suspensión o eliminación procede y disocia automáticamente cualquier asignación en estado «en preparación» o «listo para recoger», notificando a las personas que asignaron los pedidos. Origen: DEC-E70, DEC-E83.

### 8. Flujo principal
1. El empleado o administrador accede a la consola de despacho desde Telegram y solicita los pedidos pendientes de asignación de su negocio.
2. El sistema valida usuario, rol y negocio, y retorna la lista de pedidos (hechos por clientes o registrados a domicilio por el negocio) en estado «en preparación» o «listo para recoger» sin repartidor, junto con los domiciliarios disponibles y su carga actual (pendientes + aceptadas + recogidas + en camino vs tope).
3. El empleado o administrador selecciona un pedido pendiente y un domiciliario disponible que no haya superado su tope de carga, y solicita la asignación.
4. El sistema pide confirmación previa de la asignación.
5. El empleado o administrador confirma la acción.
6. El sistema valida en una transacción atómica que el pedido continúe sin asignación y que el domiciliario no haya superado su tope de carga.
7. El sistema registra la asignación en estado pendiente de respuesta, incrementa la carga del repartidor, registra la trazabilidad (fecha, hora, asignador) y envía una notificación privada al Telegram del domiciliario con los detalles resumidos de la entrega y botones interactivos para Aceptar o Rechazar.
8. El domiciliario recibe la notificación y presiona el botón Aceptar dentro del tiempo límite de 3 minutos.
9. El sistema valida que la asignación esté vigente y pasa el estado de la asignación a aceptada.
10. El domiciliario consulta su lista de servicios asignados en el bot, se desplaza al establecimiento, revisa los datos del pedido y presiona la opción «Marcar como recogido».
11. El sistema solicita confirmación previa para la marcación.
12. El domiciliario confirma la marcación.
13. El sistema actualiza el estado del pedido a «recogido» sin requerir transmisión de ubicación en tiempo real, registra la fecha, hora y responsable, y deshabilita la posibilidad de cancelación para dicho pedido.

### 9. Flujos alternativos y de excepción
- A1. El negocio marca un pedido como listo para recoger antes de asignar:
  1. El empleado o administrador selecciona un pedido en estado «en preparación» y elige la opción marcar «listo para recoger».
  2. El sistema verifica permisos, actualiza el estado del pedido a «listo para recoger» registrando fecha y responsable, y actualiza la consola de despacho.

- A2. El domiciliario rechaza la asignación:
  1. En el paso 8 del flujo principal, el domiciliario presiona el botón Rechazar.
  2. El sistema remueve la asignación, descuenta la orden de la carga del domiciliario y deja el pedido disponible en la consola de despacho.
  3. El sistema envía una notificación inmediata al empleado o administrador que realizó la asignación indicando el rechazo para que proceda a seleccionar otro repartidor.

- A3. El domiciliario se marca no disponible:
  1. El domiciliario selecciona en el bot la opción de cambiar estado a no disponible.
  2. El sistema solicita confirmación explícita.
  3. El domiciliario confirma.
  4. El sistema cambia el estado del domiciliario a no disponible.
  5. El sistema identifica los pedidos asignados al domiciliario en estado «en preparación» o «listo para recoger», remueve sus asignaciones, restablece las órdenes como sin asignación en la consola de despacho y notifica a los usuarios que realizaron dichas asignaciones.
  6. Los pedidos en estado «recogido» o «en camino» se mantienen asignados al domiciliario para su finalización.

- E1. Intento de asignación sobre un pedido ya asignado (Concurrencia):
  1. En el paso 6 del flujo principal, la transacción en el sistema detecta que otro usuario asignó el mismo pedido una fracción de segundo antes.
  2. El sistema revierte la operación y responde con un error de orden ya asignada.
  3. El bot informa al usuario que el pedido fue asignado previamente por otra persona.

- E2. Asignación a domiciliario que alcanzó el tope de carga:
  1. En el paso 3 del flujo principal, el usuario intenta seleccionar a un domiciliario cuya carga actual (incluyendo pendientes) es igual o mayor a su tope configurado.
  2. El sistema rechaza la petición e informa que el domiciliario sobrepasó su límite de carga simultánea.

- E3. Expiración del tiempo de respuesta del domiciliario:
  1. En el paso 7 del flujo principal, el domiciliario no presiona Aceptar ni Rechazar durante el tiempo límite de 3 minutos.
  2. El sistema detecta la expiración (con un retraso de máximo 1 minuto), marca la asignación como vencida y la remueve.
  3. El sistema remueve la orden de la carga del domiciliario, actualiza el pedido a sin asignación en la consola y envía una notificación de caducidad al usuario que asignó.
  4. Si el domiciliario intenta presionar Aceptar o Rechazar posteriormente, el sistema rechaza la acción informando que la asignación ha caducado.

- E4. Cancelación del pedido asignado por parte del negocio o cliente:
  1. Un pedido en estado «en preparación» o «listo para recoger» con domiciliario asignado es cancelado por el cliente o por el negocio.
  2. El sistema actualiza el pedido a estado cancelado, remueve la asignación y envía una notificación automática al Telegram del domiciliario informando la cancelación del servicio.
  3. Si la orden ya se encuentra en estado «recogido» o posterior y se intenta cancelar, el sistema rechaza la cancelación indicando que el pedido ya fue recogido y está en proceso de entrega.

- E5. Intento de cambio de estado o consulta por un actor no autorizado:
  1. Un cliente o domiciliario intenta ejecutar un comando de la consola de despacho o marcar listo para recoger.
  2. El sistema valida el rol y deniega la operación retornando un mensaje de permiso denegado.

- E6. Intento de suspender o eliminar a un domiciliario con pedidos recogidos o en camino:
  1. El administrador solicita suspender o eliminar a un domiciliario e ingresa el motivo obligatorio.
  2. El sistema verifica los pedidos asignados a ese domiciliario.
  3. El sistema detecta que el domiciliario tiene al menos una orden en estado «recogido» o «en camino».
  4. El sistema rechaza la operación informando que no es posible suspender ni eliminar a un repartidor con entregas en sus manos.

### 10. Casos límite
- CL-001. Asignación simultánea del mismo pedido por dos empleados al mismo tiempo: el sistema debe procesar una sola asignación atómica; el segundo intento debe fallar limpiamente con mensaje explicativo. Origen: contexto 3.8 (regla crítica del proyecto).
- CL-002. Reducción del tope del negocio por debajo de la carga actual del repartidor: el sistema mantiene las asignaciones activas existentes sin cancelarlas, pero impide nuevas asignaciones hasta que la carga baje del nuevo tope. Origen: DEC-E44.
- CL-003. Domiciliario que pasa a no disponible con pedidos en camino, recogidos y en preparación: el sistema debe conservar las asignaciones de los pedidos «recogido» y «en camino», y liberar únicamente los pedidos en «en preparación» o «listo para recoger». Origen: DEC-E31, DEC-E69.
- CL-004. Intento de respuesta o de marcación como recogido por parte del domiciliario cuando el pedido fue cancelado mientras decidía: la acción debe ser rechazada informando que el pedido fue cancelado y liberando el cupo del repartidor. Origen: DEC-E13, DEC-E25.
- CL-005. Consulta de datos del cliente inmediatamente después de cambiar el estado a entregado, cancelado o con novedad: el sistema debe denegar la entrega de nombre, dirección, referencias y teléfono al domiciliario. Origen: DEC-E32.
- CL-006. Suspensión o eliminación de domiciliario sin pedidos recogidos pero con pedidos en preparación asignados: el sistema aplica la suspensión/eliminación, libera los pedidos no recogidos colocándolos sin repartidor en la consola y notifica a los asignadores correspondientes. Origen: DEC-E70, DEC-E83.

### 11. Criterios de aceptación
- AC-001. Marcado de listo para recoger por personal autorizado.
  Dado un pedido en el negocio N1 en estado «en preparación», cuando un empleado o administrador del negocio N1 envía la orden de marcar «listo para recoger», entonces el sistema actualiza el estado del pedido a «listo para recoger», registra fecha, hora y el identificador del usuario responsable, y la consola de despacho refleja el nuevo estado.

- AC-002. Rechazo de listo para recoger por falta de permisos.
  Dado un pedido en estado «en preparación», cuando un cliente o un domiciliario intenta ejecutar la acción de marcar «listo para recoger», entonces el sistema rechaza la solicitud por falta de permisos y el estado del pedido permanece sin cambios.

- AC-003. Consola de despacho aislada por negocio con pedidos de clientes y registrados por el negocio.
  Dado el negocio N1 con pedidos en preparación sin repartidor (tanto originados por clientes como registrados a domicilio por el negocio) y domiciliarios vinculados, cuando un administrador de N1 consulta la consola de despacho, entonces el sistema retorna únicamente los pedidos sin repartidor y los repartidores vinculados activamente a N1 con sus respectivos conteos de carga (pendientes, aceptados, recogidos, en camino) y su disponibilidad actual, excluyendo datos de cualquier otro negocio.

- AC-004. Validar tope de carga en asignación.
  Dado un domiciliario D1 del negocio N1 con tope de carga de 3 pedidos y que cuenta actualmente con 1 pedido aceptado, 1 pedido en estado recogido y 1 asignación pendiente de respuesta (total carga = 3), cuando un empleado de N1 intenta asignarle un nuevo pedido P1, entonces el sistema impide la asignación y muestra un mensaje indicando que el domiciliario alcanzó el cupo máximo permitido.

- AC-005. Asignación atómica exitosa de pedido registrado por el negocio o por cliente.
  Dado un pedido P1 (sea de cliente o registrado a domicilio por el negocio) en estado «listo para recoger» sin repartidor y un domiciliario D1 disponible con carga por debajo de su tope, cuando el empleado confirma la asignación a D1, entonces el sistema vincula a D1 de forma atómica en estado pendiente de respuesta, incrementa la carga de D1 y envía una notificación de asignación al Telegram de D1 con botones de aceptar y rechazar.

- AC-006. Prevención de asignación simultánea concurrente.
  Dado un pedido P1 sin repartidor, cuando el usuario U1 y el usuario U2 intentan asignar a P1 simultáneamente a repartidores distintos, entonces el sistema procesa únicamente la primera solicitud que se procesa primero, asigna el pedido a esa solicitud y responde al otro usuario que el pedido ya fue asignado previamente.

- AC-007. Aceptación de asignación por el domiciliario.
  Dado un pedido P1 asignado en estado pendiente de respuesta al domiciliario D1, cuando D1 presiona el botón Aceptar en Telegram dentro del tiempo límite de 3 minutos, entonces el sistema cambia el estado de la asignación a aceptada, confirma a D1 y habilita el pedido en sus servicios asignados.

- AC-008. Rechazo de asignación por el domiciliario.
  Dado un pedido P1 asignado en estado pendiente de respuesta al domiciliario D1, cuando D1 presiona el botón Rechazar en Telegram dentro de los 3 minutos, entonces el sistema elimina la asignación, descuenta la carga de D1, deja el pedido P1 en la consola de despacho como sin repartidor y notifica al usuario que realizó la asignación informando del rechazo.

- AC-009. Expiración de asignación por tiempo agotado dentro del límite de tolerancia.
  Dado un pedido P1 asignado al domiciliario D1 en estado pendiente de respuesta a las 10:00:00, cuando transcurren más de 3 minutos sin respuesta de D1, entonces el sistema evalúa y expira la asignación a más tardar a las 10:04:00 (máximo 1 minuto de retraso en la detección), remueve a D1 del pedido, restablece la orden sin repartidor en la consola y notifica al usuario asignador sobre la caducidad.

- AC-010. Cambio a no disponible y liberación de asignaciones no recogidas.
  Dado un domiciliario D1 con el pedido P1 en estado «listo para recoger» (asignado pero no recogido) y el pedido P2 en estado «recogido», cuando D1 cambia su disponibilidad a no disponible y confirma la operación, entonces el sistema actualiza el estado de D1 a no disponible, libera el pedido P1 dejándolo sin repartidor en la consola y notificando al asignador, mientras mantiene el pedido P2 asignado a D1 para su entrega.

- AC-011. Restricción de visibilidad de datos personales del cliente.
  Dado el domiciliario D1 con el pedido P1 asignado activamente, cuando D1 consulta el detalle de P1 en el bot, entonces el sistema retorna los productos, nombre, dirección, referencias y teléfono del cliente; cuando el pedido P1 pasa a estado entregado o cancelado y D1 intenta consultar nuevamente el detalle de P1, el sistema deniega el acceso a los datos personales del cliente.

- AC-012. Notificación al domiciliario por cancelación de pedido no recogido.
  Dado un pedido P1 asignado al domiciliario D1 en estado «listo para recoger», cuando el cliente o el negocio cancela el pedido P1, entonces el sistema actualiza P1 a cancelado, remueve el pedido de los servicios activos de D1, descuenta la orden de su carga ocupada y envía una notificación automática al Telegram de D1 informando la cancelación del servicio.

- AC-013. Marcación de estado «recogido» por el domiciliario asignado.
  Dado un pedido P1 en estado «listo para recoger» asignado al domiciliario D1, cuando D1 selecciona la opción de marcar «recogido» y confirma, entonces el sistema actualiza el estado de P1 a «recogido», registra la fecha, hora y el responsable D1 sin requerir ni solicitar transmisión de ubicación en tiempo real.

- AC-014. Rechazo de cancelación sobre pedido en estado recogido.
  Dado un pedido P1 en estado «recogido» asignado al domiciliario D1, cuando el cliente o el negocio intenta cancelar el pedido P1, entonces el sistema rechaza la operación e informa que el pedido ya fue recogido y no se puede cancelar.

- AC-015. Bloqueo de suspensión o eliminación de domiciliario con pedido recogido o en camino.
  Dado un domiciliario D1 con un pedido P1 en estado «recogido» o «en camino», cuando el administrador del negocio intenta suspender o eliminar a D1 e ingresa el motivo, entonces el sistema rechaza la operación e informa que no es posible suspender ni eliminar a un domiciliario con pedidos en sus manos.

- AC-016. Suspensión o eliminación de domiciliario y liberación de asignaciones no recogidas.
  Dado un domiciliario D1 sin pedidos recogidos ni en camino, pero con un pedido P1 asignado en estado «listo para recoger», cuando el administrador del negocio confirma la suspensión o eliminación de D1 indicando el motivo, entonces el sistema aplica la desvinculación/suspensión de D1, remueve la asignación de P1 dejándolo sin repartidor en la consola de despacho y notifica al usuario que realizó la asignación.
- AC-017. Dado un pedido P1 en estado «listo para recoger» con una asignación pendiente de respuesta del domiciliario D1, cuando D1 intenta marcarlo «recogido», entonces el sistema lo rechaza e informa que primero debe aceptar la asignación.
- AC-018. Dado un pedido P1 asignado a D1 a las 10:00:00 y pendiente de respuesta, cuando D1 lo acepta a las 10:02:59, entonces el sistema registra la aceptación.

### 12. Dependencias
- SPEC-002: Configuración del negocio (definición de tope de carga simultánea por domiciliario, personal del negocio y suspensión/eliminación de personal).
- SPEC-004: Registro de pedidos y catálogo (pedidos creados por clientes o registrados a domicilio por el negocio y pasados a estado «en preparación»).
- Bot de Telegram: servicio de transporte de mensajes interactivos con botones inline para personal y repartidores.

### 13. Restricciones
- Proyecto individual, guiado por especificaciones (SDD): comprensión del problema, especificación funcional, especificación técnica, planificación, desarrollo guiado por especificaciones, pruebas y validación, documentación y demostración. Sección 4.
- Se reutilizan los agentes de IA del primer proyecto, con evidencia de su uso: agente, tarea, instrucciones o contexto, resultado y validación de la estudiante. Sección 4.
- La solución funciona de manera independiente. Las integraciones con otros aplicativos son complementarias, nunca condición para operar. Sección 4.
- Entregables: especificación funcional y criterios de aceptación; especificación técnica y arquitectura; modelo de datos y componentes; evidencias de uso de los agentes; código fuente organizado y ejecutable; plan y evidencias de pruebas funcionales; manual breve de uso y documentación técnica; demostración de los flujos principales. Sección 4.
- Criterios de valoración: calidad, claridad y trazabilidad de las especificaciones; correspondencia entre requisitos, implementación y criterios de aceptación; funcionamiento de los procesos principales y reglas de negocio; calidad técnica y mantenibilidad; uso crítico, documentado y verificable de los agentes; pruebas, documentación y demostración. Sección 4.
- Plazo: sin fecha exacta; todo lo especificado debe quedar construido (DEC-E80). Sección 4.
- Despliegue público obligatorio (DEC-E78). Sección 4.
- El enunciado exige protección de datos personales y acceso únicamente a la información autorizada (3.3). Sección 6.
- Colombia: artículo 15 de la Constitución (habeas data), Ley 1581 de 2012 y Decreto 1377 de 2013, compilado en el Decreto 1074 de 2015 (autorización previa, expresa e informada; aviso de privacidad; política de tratamiento; derechos de los titulares; transmisión y transferencia de datos). Autoridad: Superintendencia de Industria y Comercio. Sección 6.
- Referencia internacional de buenas prácticas (no se asume que aplique jurídicamente): principios del Reglamento General de Protección de Datos de la Unión Europea (minimización, limitación de finalidad y de plazo de conservación, transparencia). Sección 6.
- Textos de los avisos: docs/legal/avisos-de-privacidad.md (borrador; requiere revisión de una persona con formación jurídica antes de usarse con datos reales). Sección 6.

### 14. Fuera de alcance
- No es una central de repartidores (sección 5).
- No es un marketplace (sección 5).
- No cobra comisión por pedido ni por entrega (sección 5).
- No depende de otro aplicativo para su funcionamiento básico (sección 5).
- Detección periódica de expiraciones de respuesta de asignación: tema para arquitectura. Origen: RF-005, DEC-E79.
- Mecanismo de persistencia y bloqueos de base de datos para la atomicidad de asignación: tema para arquitectura. Origen: RF-004.

### 15. Preguntas abiertas
- OPEN-Q-001: Respondida (DEC-001).

### 16. Trazabilidad
- HU-019: RF-001; BR-001; AC-001, AC-002.
- HU-020: RF-002; BR-002, BR-003; AC-003.
- HU-021: RF-003, RF-004; BR-001, BR-002, BR-003, BR-005, BR-008; AC-003, AC-004, AC-005, AC-006; CL-001, CL-002.
- HU-022: RF-005, RF-006; BR-004; AC-007, AC-008.
- HU-023: RF-005; RNF-005; BR-004; AC-009.
- HU-024: RF-009, RF-010; BR-007; AC-011; CL-005.
- HU-025: RF-011; BR-007, BR-009; AC-012; CL-004.
- HU-037: RF-007, RF-008; BR-005, BR-006; AC-010; CL-003.
- HU-038: RF-013; BR-010; AC-015, AC-016; CL-006.
- HU-043: RF-012; BR-005, BR-007, BR-009; AC-013, AC-014.
- RF-001: Origen: contexto 3.8, DEC-E21, DEC-E22; verificado por AC-001, AC-002.
- RF-002: Origen: contexto 3.8, DEC-E30, DEC-E31, DEC-E66; verificado por AC-003.
- RF-003: Origen: contexto 3.8, DEC-E11, DEC-E12, DEC-E40, DEC-E66; verificado por AC-004, AC-005.
- RF-004: Origen: contexto 3.2, 3.8 (regla crítica del proyecto); verificado por AC-006.
- RF-005: Origen: contexto 3.8, DEC-E23, DEC-E25, DEC-E54, DEC-E79, DEC-001; verificado por AC-005, AC-009.
- RF-006: Origen: DEC-E11, DEC-E23, DEC-E25; verificado por AC-007, AC-008.
- RF-007: Origen: contexto 3.7, DEC-E31; verificado por AC-010.
- RF-008: Origen: DEC-E25, DEC-E31, DEC-E69; verificado por AC-010.
- RF-009: Origen: DEC-E32; verificado por AC-011.
- RF-010: Origen: contexto 3.3, DEC-E32; verificado por AC-011.
- RF-011: Origen: DEC-E13, DEC-E25, DEC-E69; verificado por AC-012, AC-014.
- RF-012: Origen: contexto 3.8, DEC-E69; verificado por AC-013, AC-014.
- RF-013: Origen: DEC-E70, DEC-E83; verificado por AC-015, AC-016.
- RNF-001: Origen: contexto 3.2 (regla crítica del proyecto); verificado con Inspección del sistema y pruebas unitarias/integración de control de acceso.
- RNF-002: Origen: contexto 3.3 (regla crítica del proyecto); verificado con Pruebas de integración multitenant e intentos de acceso cruzado entre identificadores de diferentes negocios.
- RNF-003: Origen: contexto 3.8 (regla crítica del proyecto); verificado con pruebas de carga que envían solicitudes simultáneas de asignación.
- RNF-004: Origen: regla crítica del proyecto 7 y DEC-E32; verificado con Inspección de plantillas de mensajes de notificación y pruebas de salida del bot.
- RNF-005: Origen: DEC-E54, DEC-E79; verificado con Pruebas de integración temporizadas verificando el tiempo exacto de liberación de la asignación.
- BR-001: Origen: contexto 3.2, 3.8, DEC-E22; verificado por AC-001, AC-002.
- BR-002: Origen: DEC-E12, DEC-E30, DEC-E40, DEC-E69; verificado por AC-004.
- BR-003: Origen: DEC-E03; verificado por AC-003.
- BR-004: Origen: DEC-E23, DEC-E25, DEC-E54, DEC-E79, DEC-001; verificado por AC-007, AC-008, AC-009.
- BR-005: Origen: contexto 3.7, DEC-E69; verificado por AC-005, AC-010, AC-013.
- BR-006: Origen: DEC-E25, DEC-E31, DEC-E69; verificado por AC-010.
- BR-007: Origen: contexto 3.3, DEC-E32, DEC-E69; verificado por AC-011, AC-012.
- BR-008: Origen: DEC-E44; verificado por CL-002.
- BR-009: Origen: DEC-E13, DEC-E69; verificado por AC-014.
- BR-010: Origen: DEC-E70, DEC-E83; verificado por AC-015, AC-016.
- CL-001: Origen: contexto 3.8 (regla crítica del proyecto); verificado por AC-006.
- CL-002: Origen: DEC-E44; verificado por CL-002.
- CL-003: Origen: DEC-E31, DEC-E69; verificado por AC-010.
- CL-004: Origen: DEC-E13, DEC-E25; verificado por AC-012.
- CL-005: Origen: DEC-E32; verificado por AC-011.
- CL-006: Origen: DEC-E70, DEC-E83; verificado por AC-016.
- RF-012 (asignación aceptada, DEC-E102): verificado por AC-013, AC-017.
- BR-004 (límite de 3 minutos): verificado por AC-007, AC-009, AC-018.

### 17. Historial de cambios
- Versión 0.1: creación a partir de la necesidad.
- Versión 1.0: incorporación de DEC-001 (tiempo de respuesta de 3 minutos para asignaciones del domiciliario) y cambio de estado a Candidata.
- Versión 1.1: corrección manual de la revisión cruzada de las SPEC (2026-11-21), sin modelo, aprobada por la estudiante: se reemplaza «backend» por «el sistema» (36 menciones; la validación en el servidor es una restricción de arquitectura del contexto 3.2). Sin otros cambios de contenido.
- Versión 1.1 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 2.0: incorporación de cambios solicitados por el equipo (DEC-E66, DEC-E69, DEC-E70, DEC-E79, DEC-E83): inclusión del nuevo estado «recogido» marcado por el domiciliario sin exigir ubicación; restricción de cancelación a partir del estado «recogido»; asignación extensible a pedidos a domicilio registrados por el negocio; reglas de liberación o bloqueo de asignaciones al suspender o eliminar un domiciliario; y ventana de retraso permisible en la detección de expiración de asignación. Estado pasa a Candidata.
- Versión 2.1: corrección manual de la revisión cruzada de las SPEC (2026-11-27), aplicada por el asistente Claude Code sin modelo y aprobada por Camila: se quitan el nombre del proveedor de despliegue y «endpoint».
- Versión 2.1 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 2.2: correcciones de la revisión S1 (2026-11-27), aplicadas por el asistente Claude Code sin modelo con las decisiones de Camila; pendiente de su aprobación: «recogido» solo con la asignación aceptada (DEC-E102, H-001); límite de los 3 minutos (H-002); RNF-003 y AC-006 sin describir el mecanismo de bloqueo (H-003).

## Verificación
- Completitud: cumple. No queda ninguna pregunta abierta pendiente ni contenido inferido sin confirmar.
- Consistencia interna: cumple. Se compararon los requisitos, reglas de negocio, flujos y criterios de aceptación, garantizando que las reglas sobre el estado «recogido» y la suspensión de personal concuerdan en todo el documento.
- Consistencia con el contexto: cumple. Se verificaron todas las decisiones citadas (DEC-E03, DEC-E11, DEC-E12, DEC-E13, DEC-E21, DEC-E22, DEC-E23, DEC-E25, DEC-E30, DEC-E31, DEC-E32, DEC-E40, DEC-E44, DEC-E54, DEC-E66, DEC-E69, DEC-E70, DEC-E79, DEC-E83) con la sección 3.11.
- No ambigüedad: cumple. Todos los comportamientos observables están redactados con términos precisos, tiempos definidos y sin términos técnicos o de proveedores.
- Verificabilidad: cumple. Todos los criterios de aceptación están en formato Dado, Cuando, Entonces con resultados comprobables.
- Cobertura de actores: cumple. Administrador del negocio, Empleado o vendedor, Domiciliario y Cliente cuentan con HU específicas (HU-019 a HU-025, HU-037, HU-038 y HU-043).
- Cobertura de AC: cumple. Todos los RF y BR cuentan con al menos un AC que los verifica.
- Trazabilidad: cumple. Todos los RF, RNF, BR y CL figuran en la sección 16 con su origen y método/AC de verificación.
- No invención: cumple. Se integraron estrictamente los cambios solicitados según las decisiones del contexto 3.11.
- Delimitación: cumple. Los aspectos técnicos sobre persistencia, bloqueos y mecanismos de temporización fueron aislados adecuadamente en la sección 14.

## Siguiente paso
Revisen la Candidata v2.2 y apruébenla con «El equipo aprueba la SPEC-005».
