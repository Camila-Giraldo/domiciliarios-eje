<!--
Agente: Specification Agent
Proveedor: ninguno
Modelo: ninguno (cambio manual sin modelo)
Fecha: 2026-11-29
Petición: Confirmación de recibido por el cliente pedida por Camila: al marcar entregado, el cliente confirma o reclama (DEC-E128 a DEC-E131).
-->

# SPEC-007. Historial y reportes del negocio - Versión 1.4

Estado: Candidata
Modo: Cambio (pedido de Camila, sin modelo)
Necesidad original: "Especifica el historial y los reportes del negocio: historial de pedidos filtrable por fecha, estado, domiciliario y zona, y trazabilidad de estados de un pedido con fecha, estado y responsable (contexto 3.8, 3.9); reporte de pedidos por fecha y estado, reporte de pedidos y valor de domicilios por zona, y reporte de ventas del catálogo con productos más pedidos (DEC-E18); valores y ventas cuentan solo pedidos entregados y los demás estados se muestran aparte (DEC-E34); productos desactivados siguen en los reportes (DEC-E28); el administrador ve historial, trazabilidad y reportes y el empleado solo historial y trazabilidad (DEC-E33); cada negocio solo ve sus datos (contexto 3.3) y el dueño de la plataforma no ve nada de los negocios. Las historias aprobadas están en el archivo adjunto: usa HU-33 a HU-36. Dependencias: SPEC-003, SPEC-004, SPEC-005 y SPEC-006. Es una sola funcionalidad."
Épica: EPIC-005

## Análisis
- Objetivo: Permitir que el administrador y los empleados de un negocio consulten la trazabilidad y el historial filtrable de los pedidos de su negocio (incluyendo pedidos hechos por el cliente en el bot y pedidos registrados por el negocio, a domicilio o en el local), y que el administrador acceda a reportes consolidados operativos y de ventas, garantizando el aislamiento de información entre negocios y la protección de datos personales.
- Alcance inicial: Consulta de la cronología de eventos de un pedido (incluyendo el estado «recogido»), búsqueda filtrada de pedidos en el historial del negocio por origen del pedido y otros criterios, generación de reporte operativo de pedidos por estado (incluyendo pedidos registrados por el negocio), reporte de despachos a domicilio y recaudo por tarifa de domicilio por zona (pedidos a domicilio del bot y del negocio), y reporte de ventas del catálogo con productos activos y desactivados de pedidos del bot y registrados por el negocio con productos del catálogo.
- Actores: Administrador del negocio, Empleado o vendedor, Domiciliario, Cliente y Dueño de la plataforma.
- Contexto aplicable: Contexto 2.3 (roles y límites del dueño de la plataforma), 3.2 (autenticación y autorización en el sistema), 3.3 (separación de información por negocio y protección de datos), 3.8 (trazabilidad y registros de cambios de estado), 3.9 (historial y reportes básicos), y decisiones DEC-E18, DEC-E28, DEC-E33, DEC-E34, DEC-E59, DEC-E66, DEC-E69.

## Modelo de dominio
- Negocio: entidad principal. A él pertenecen los pedidos, zonas, usuarios y productos. Origen: contexto 2.4.
- Pedido: pertenece a un solo Negocio. Creado por un Cliente mediante el bot o registrado por el Negocio (a domicilio o en el local, con productos del catálogo o valor libre). Posee historial de estados (trazabilidad, incluyendo el estado «recogido») y un Domiciliario asignado opcional. Cardinalidad: un Negocio tiene varios Pedidos. Origen: contexto 2.4, 3.8, DEC-E66, DEC-E69.
- Cambio de estado (Evento de trazabilidad): pertenece a un Pedido. Contiene fecha, hora, estado alcanzado (recibido, en preparación, listo para recoger, recogido, en camino, entregado, cancelado, rechazado, con novedad) y usuario responsable. Cardinalidad: un Pedido tiene uno o varios Cambios de estado. Origen: contexto 3.8, DEC-E21, DEC-E22, DEC-E69.
- Zona de cobertura: pertenece a un Negocio. Asociada a los Pedidos a domicilio entregados o gestionados en ella. Cardinalidad: un Negocio tiene varias Zonas. Origen: contexto 2.4, 3.5, DEC-E66.
- Producto del catálogo: pertenece a un Negocio. Puede estar activo, agotado o desactivado. Registrado en los Pedidos (del bot o registrados por el negocio con productos del catálogo). Cardinalidad: un Negocio tiene varios Productos. Origen: contexto 3.11, DEC-E28, DEC-E46, DEC-E66.

## Contradicciones detectadas
- Ninguna.

## Análisis de impacto
- DEC-001 (responde OPEN-Q-001): afecta RF-003, RF-004, RF-005, RF-006, BR-007, paso 4 y 5 del flujo principal, A1, CL-001, AC-005, AC-007 y AC-011. Se define que la consulta de historial y reportes toma por defecto el día actual. Todos actualizados.
- DEC-002 (responde OPEN-Q-002): afecta RF-004, BR-007, paso 5 del flujo principal y AC-007. Se define que el reporte de pedidos por fecha y estado entrega el total por estado del período y el desglose diario cuando el rango abarca más de un día. Todos actualizados.
- DEC-003 (responde OPEN-Q-003): afecta RF-006, BR-007, paso 5 del flujo principal, CL-002 y AC-011. Se establece el desempate en ventas del catálogo por valor monetario vendido y posteriormente por orden alfabético ascendente de producto. Todos actualizados.
- DEC-004 (incorporación de DEC-E66 y DEC-E69): afecta RF-001, RF-003, RF-004, RF-005, RF-006, BR-001, BR-004, BR-008, BR-009, pasos 3, 4 y 5 del flujo principal, A1, CL-004, CL-005, AC-001, AC-005, AC-007, AC-008, AC-011 y la trazabilidad de HU-33, HU-34, HU-35 y HU-36. Se actualizan todos para incluir el estado «recogido» en la trazabilidad, el filtro por origen de pedido en el historial (bot o negocio, a domicilio o en el local), la inclusión de pedidos del negocio en el reporte por estado, la inclusión exclusiva de pedidos a domicilio en el reporte por zonas, y la inclusión de productos del catálogo de pedidos registrados por el negocio excluyendo los de valor libre.

## Preguntas de aclaración
No hay preguntas pendientes.

## Especificación

### 1. Objetivo
Proporcionar a los usuarios autorizados del negocio (administrador y empleado) la capacidad de auditar la trazabilidad detallada y consultar el historial filtrable de sus pedidos (incluyendo el estado «recogido» y los distintos orígenes del pedido), y permitir exclusivamente al administrador generar reportes operativos de servicio y de ventas del catálogo para respaldar la toma de decisiones.

### 2. Contexto
Cada negocio opera sus domicilios en Telegram de forma autónoma. Para controlar la operación y atender reclamos, el personal necesita auditar qué ocurrió con cada pedido (trazabilidad de fechas, estados y responsables) y buscar pedidos pasados. Asimismo, la administración requiere evaluar el desempeño por zona y el volumen de ventas por producto. La plataforma garantiza que ningún negocio acceda a los datos de otro y que el dueño de la plataforma no tenga visibilidad sobre la operación comercial de los negocios.

Decisiones del equipo:
- DEC-E18. Reportes para la demostración: pedidos por fecha y estado, pedidos y valor de domicilios por zona, y ventas del catálogo.
- DEC-E28. Un producto se desactiva, no se borra: deja de mostrarse a los clientes y se conserva en los pedidos anteriores y reportes.
- DEC-E33. El administrador ve historial, trazabilidad, reportes y recorridos de su negocio; el empleado ve historial y trazabilidad, pero no los reportes.
- DEC-E34. Los valores de domicilios por zona y las ventas del catálogo cuentan solo pedidos entregados; los demás estados se muestran aparte.
- DEC-E59. Historial y reportes muestran por defecto el día actual. El reporte por fecha y estado da el total del período y, si abarca más de un día, el desglose diario. En ventas del catálogo, a igual cantidad de unidades se ordena por valor vendido y luego alfabéticamente.
- DEC-E66. El administrador o el empleado también registra pedidos que le llegan al negocio por otros canales: tipo (a domicilio o en el local), fecha, valor (productos del catálogo o valor libre con descripción), tarifa del domicilio si es a domicilio, dirección de entrega y teléfono de contacto. Los pedidos a domicilio se asignan y se siguen como los demás. Siguen existiendo los pedidos que hace el cliente por el bot (DEC-E04).
- DEC-E69. Nuevo estado «recogido» entre «listo para recoger» y «en camino». Lo marca el domiciliario y no exige ubicación.
- DEC-001. Por defecto, el historial y los reportes muestran los datos del día actual. Responde a OPEN-Q-001.
- DEC-002. El reporte de pedidos por fecha y estado entrega el total consolidado por estado del período y, si el rango abarca más de un día, el desglose diario. Responde a OPEN-Q-002.
- DEC-003. En el reporte de ventas del catálogo, si dos productos coinciden en cantidad de unidades entregadas, se desempatan ordenando de mayor a menor por el valor monetario vendido y luego alfabéticamente por nombre. Responde a OPEN-Q-003.
- DEC-004. Integración del estado «recogido» y de los distintos orígenes de pedidos (hechos por clientes en el bot o registrados por el negocio, a domicilio o en el local) en la trazabilidad, historial filtrable y reportes consolidados del negocio (HU-33, HU-34, HU-35, HU-36).
- DEC-E128. Al marcar el domiciliario un pedido «entregado», el cliente recibe un aviso para confirmar que lo recibió («Sí, lo recibí» o «No lo recibí»); el pedido queda «entregado» de una vez y la respuesta se guarda en la trazabilidad, sin cambiar estado, ventas ni inventario.
- DEC-E129. Si el cliente responde que no recibió el pedido, se registra el reclamo en la trazabilidad y se avisa de inmediato al administrador y al empleado para que lo resuelvan por fuera del bot; el pedido no cambia de estado.
- DEC-E130. Si el cliente no responde, el pedido queda «sin confirmar por el cliente»; los botones sirven 24 horas desde la entrega y solo vale la primera respuesta.

### 3. Alcance
- Consulta de trazabilidad de un pedido individual (fecha, hora, estado alcanzado —incluyendo «recogido»—, responsable y detalles de entregas o novedades).
- Consulta de historial de pedidos del negocio con filtros por rango de fechas (por defecto el día actual), estado, domiciliario asignado, zona de cobertura u origen del pedido (del cliente por el bot o registrado por el negocio, a domicilio o en el local).
- Reporte operativo consolidado de pedidos por fecha y estado en un rango seleccionado (por defecto el día actual), contabilizando todos los pedidos del negocio (del bot y registrados por el negocio) con total del período y desglose diario si abarca más de un día.
- Reporte operativo de despachos y recaudo por tarifas de domicilio desglosado por zona de cobertura, contabilizando exclusivamente pedidos a domicilio (del bot y registrados por el negocio).
- Reporte de ventas del catálogo con ordenamiento de productos por unidades entregadas, contabilizando productos del catálogo de pedidos hechos en el bot y registrados por el negocio (excluyendo pedidos con valor libre), desempatado por valor vendido y orden alfabético, conservando la visibilidad de productos desactivados.
- Controles de autorización del sistema para restringir los reportes al administrador y aislar los datos entre negocios.

### 4. Actores e historias de usuario
Actores: Administrador del negocio, Empleado o vendedor, Domiciliario, Cliente, Dueño de la plataforma.

- HU-33. Como empleado o vendedor, quiero consultar la cronología completa de cambios de estado de un pedido específico, para verificar qué ocurrió en el servicio y atender cualquier reclamo o duda con información fehaciente.
- HU-34. Como empleado o vendedor, quiero filtrar el historial de pedidos de mi negocio por fecha, estado, domiciliario y zona, para ubicar rápidamente entregas anteriores y revisar la operación diaria.
- HU-35. Como administrador del negocio, quiero generar un reporte consolidado de pedidos por estado y por zona de cobertura en un período seleccionado, para evaluar el volumen de entregas y el recaudo por tarifas de domicilio en cada sector.
- HU-36. Como administrador del negocio, quiero consultar el reporte de ventas del catálogo identificando los productos más pedidos en un rango de fechas, para analizar las preferencias de los clientes y el rendimiento de mis productos sin perder el histórico de los que ya no vendo.

### 5. Requisitos funcionales
- RF-001. El sistema debe permitir a los usuarios con rol Administrador o Empleado consultar la trazabilidad cronológica de un pedido perteneciente a su negocio, mostrando la secuencia de cambios de estado (incluyendo «recogido») con fecha, hora exacta, estado resultante y usuario responsable de cada evento. Origen: contexto 3.8, DEC-E33, DEC-E69, HU-33.
- RF-002. En la consulta de trazabilidad e historial, el sistema debe presentar el resumen del servicio sin exponer datos personales del cliente que no estén autorizados para el rol del usuario solicitante: el administrador y el empleado ven solo el nombre del cliente y la zona, sin teléfono ni dirección (DEC-E103). Origen: contexto 3.3, Regla crítica 7, HU-33, HU-34.
- RF-003. El sistema debe permitir a los usuarios con rol Administrador o Empleado consultar el historial de pedidos de su negocio aplicando filtros individuales o combinados por rango de fechas (mostrando por defecto el día actual), estado del pedido, domiciliario asignado, zona de cobertura u origen del pedido (del cliente por el bot o registrado por el negocio, a domicilio o en el local). Origen: contexto 3.9, DEC-E33, DEC-E59, DEC-E66, DEC-001, HU-34.
- RF-004. El sistema debe permitir al Administrador del negocio generar un reporte consolidado de pedidos dentro de un rango de fechas especificado (por defecto el día actual), contabilizando el total de pedidos (incluidos los pedidos del cliente por el bot y los registrados por el negocio, a domicilio o en el local) por cada estado en el período y, si la consulta abarca más de un día, detallando el desglose diario. Origen: DEC-E18, DEC-E33, DEC-E59, DEC-E66, DEC-002, HU-35.
- RF-005. El sistema debe permitir al Administrador del negocio consultar el desglose de despachos por zona de cobertura dentro de un rango de fechas (por defecto el día actual), detallando la cantidad total de pedidos a domicilio (del cliente por el bot y registrados por el negocio a domicilio) y el valor acumulado por tarifa de domicilio. Origen: DEC-E18, DEC-E33, DEC-E59, DEC-E66, DEC-001, HU-35.
- RF-006. El sistema debe permitir al Administrador del negocio generar un reporte de ventas del catálogo dentro de un rango de fechas (por defecto el día actual), listando los productos del catálogo ordenados de mayor a menor según la cantidad de unidades entregadas en pedidos hechos por el cliente en el bot y pedidos registrados por el negocio con productos del catálogo (excluyendo pedidos registrados con valor libre), aplicando como criterio de desempate el valor total vendido y luego el orden alfabético por nombre. Origen: DEC-E18, DEC-E33, DEC-E59, DEC-E66, DEC-003, HU-36.
- RF-007. El sistema debe incluir en el reporte de ventas del catálogo los productos que hayan registrado ventas en el período consultado aunque se encuentren actualmente en estado desactivado, marcándolos explícitamente como desactivados. Origen: DEC-E28, HU-36.
- RF-008. El sistema debe denegar el acceso a la generación de reportes (RF-004, RF-005, RF-006) cuando la solicitud provenga de un Empleado, Domiciliario, Cliente o Dueño de la plataforma. Origen: contexto 2.3, DEC-E33, HU-33, HU-35, HU-36.
- RF-009. El sistema debe aislar la información de historial, trazabilidad y reportes de modo que cada usuario solo acceda a los registros pertenecientes a su negocio autenticado. Origen: contexto 3.2, contexto 3.3, Regla crítica 6, HU-33, HU-34, HU-35, HU-36.
- RF-010. El sistema debe mostrar en el historial y en la trazabilidad de un pedido entregado la confirmación del cliente: «confirmado por el cliente», «el cliente dice que no lo recibió» o «sin confirmar por el cliente», con la fecha y hora de la respuesta cuando la hay. Origen: DEC-E128 a DEC-E130.

### 6. Requisitos no funcionales
- RNF-001. Seguridad y autorización en el sistema: Toda operación de consulta de historial, trazabilidad y reportes debe validar en el sistema la identidad de la cuenta de Telegram, el rol activo y la pertenencia al negocio del usuario que realiza la solicitud. Se verifica con: prueba de autorización en el sistema intentando consultar datos con usuarios no autorizados o de otros negocios. Origen: contexto 3.2, Regla crítica 6.
- RNF-002. Protección de datos sensibles: Las respuestas de consulta de historial y trazabilidad no deben exponer datos de clientes (nombre, teléfono, dirección) a roles no autorizados ni fuera del contexto del pedido activo. Se verifica con: inspección automatizada de estructuras de respuesta y pruebas de interfaz. Origen: contexto 3.3, Regla crítica 7.

### 7. Reglas de negocio
- BR-001. Registro de trazabilidad: Cada cambio de estado de un pedido (recibido, en preparación, listo para recoger, recogido, en camino, entregado, cancelado, rechazado, con novedad) debe registrar obligatoriamente fecha, hora, estado resultante y el identificador o nombre del usuario/actor responsable del cambio. Origen: contexto 3.8, DEC-E69.
- BR-002. Exclusividad de reportes para el Administrador: El acceso a los reportes consolidados (pedidos por estado, recaudo de domicilio por zona y ventas del catálogo) es exclusivo del Administrador del negocio. Los empleados sólo pueden acceder a la trazabilidad y al historial filtrable. Origen: DEC-E33.
- BR-003. Inclusión financiera exclusiva para pedidos entregados: Para el cálculo del valor monetario acumulado por tarifas de domicilio en cada zona y del monto total generado por venta de productos del catálogo, el sistema debe contabilizar única y exclusivamente los pedidos en estado "entregado". Origen: DEC-E34.
- BR-004. Contabilización separada de estados no entregados: Los pedidos que finalicen o se encuentren en estados diferentes a "entregado" (recibido, en preparación, listo para recoger, recogido, en camino, cancelado, rechazado, con novedad) no deben sumar valor monetario en los reportes de recaudo ni en el valor de ventas del catálogo; se contabilizan únicamente en la cantidad de pedidos por su respectivo estado. Origen: DEC-E34, DEC-E69.
- BR-005. Conservación de históricos de productos desactivados: La desactivación de un producto no elimina sus datos históricos de venta. Si un producto desactivado registró entregas en el período consultado, debe aparecer en el reporte de ventas conservando su nombre histórico y con un indicador explícito de su estado actual. Origen: DEC-E28.
- BR-006. Aislamiento estricto y denegación de visibilidad externa: Ningún usuario puede consultar historial, trazabilidad o reportes de un negocio distinto al suyo. El Dueño de la plataforma no tiene permiso de acceso a ningún dato operativo, historial ni reporte de los negocios. Origen: contexto 2.3, contexto 3.3.
- BR-007. Rango por defecto y ordenamiento de reportes: El historial y los reportes muestran por defecto los datos del día actual. El reporte por fecha y estado entrega el total por estado del período y el desglose diario si abarca más de un día. El reporte de ventas desempata a igual cantidad de unidades ordenando por valor monetario vendido y posteriormente alfabéticamente por el nombre del producto. Origen: DEC-E59, DEC-001, DEC-002, DEC-003.
- BR-008. Alcance del reporte por zona: El reporte de despachos y recaudo por zona incluye únicamente los pedidos a domicilio (tanto los realizados por el cliente en el bot como los registrados a domicilio por el negocio). Los pedidos registrados para entrega en el local son excluidos de este reporte. Origen: DEC-E66.
- BR-009. Alcance de pedidos del negocio en reporte de ventas del catálogo: El reporte de ventas del catálogo suma las unidades y valores de productos del catálogo contenidos en pedidos entregados del bot y en pedidos a domicilio o en el local registrados por el negocio mediante selección de productos del catálogo. Los pedidos registrados por el negocio mediante valor libre con descripción no se contabilizan en el reporte de ventas del catálogo. Origen: DEC-E66.
- BR-010. Pedidos anonimizados: los pedidos cuyo titular cumplió el año de conservación (DEC-E87, DEC-E105) aparecen en historial, trazabilidad y reportes sin ningún dato del cliente y siguen sumando en los reportes. Origen: DEC-E87, SPEC-008.

### 8. Flujo principal
1. El Administrador o Empleado autenticado solicita consultar el historial o la trazabilidad de un pedido en la interfaz del bot o interfaz de aplicación de su negocio.
2. El sistema valida la identidad, el rol y la vinculación del usuario con el negocio.
3. Para la consulta de trazabilidad de un pedido (RF-001): el usuario ingresa el identificador del pedido; el sistema recupera la lista cronológica de eventos (incluyendo transiciones a «recogido») con fecha, hora, estado y responsable, y la presenta respetando la protección de datos sensibles.
4. Para la consulta del historial filtrado (RF-003): el usuario define los criterios de búsqueda (rango de fechas —mostrando por defecto el día actual—, estado, domiciliario, zona u origen del pedido: cliente por el bot o registrado por el negocio, a domicilio o en el local); el sistema filtra los pedidos pertenecientes al negocio y retorna el listado de resultados.
5. Para la generación de reportes (RF-004, RF-005, RF-006): el Administrador selecciona el tipo de reporte deseado y el rango de fechas (por defecto el día actual). El sistema calcula las cifras de pedidos y montos: en el reporte por estado incluye todos los pedidos (bot y registrados por el negocio); en el reporte de zonas contabiliza solo los pedidos a domicilio; en el reporte de ventas suma los productos del catálogo de pedidos del bot y del negocio excluyendo los de valor libre (aplicando BR-003, BR-004, BR-008 y BR-009). Genera el consolidado del período con desglose diario si abarca más de un día en el reporte por estado (DEC-002) y ordena el reporte de ventas aplicando el desempate por valor y nombre (DEC-003), presentando los resultados en pantalla.

### 9. Flujos alternativos y de excepción
- A1. Consulta de historial sin aplicar filtros:
  1. El usuario no especifica filtros al ingresar al historial.
  2. El sistema aplica el rango de fechas por defecto correspondiente al día actual y presenta todos los pedidos del negocio registrados en dicha fecha (independientemente de su origen o tipo).
- E1. Usuario no autenticado o sin vinculación activa:
  1. Una persona no registrada en Telegram o sin rol de Administrador/Empleado intenta consultar la trazabilidad o el historial.
  2. El sistema deniega la consulta y retorna un mensaje indicando requerimiento de autenticación previa.
- E2. Intento de consulta sobre un pedido de otro negocio:
  1. Un Empleado o Administrador intenta consultar la trazabilidad o datos de un pedido mediante un identificador que pertenece a otro negocio.
  2. El sistema rechaza la solicitud y retorna una respuesta indicando que el pedido no fue encontrado (aislamiento multi-inquilino).
- E3. Empleado intenta acceder a reportes consolidados:
  1. Un Empleado o vendedor solicita generar alguno de los reportes consolidados.
  2. El sistema identifica el rol de Empleado y deniega la operación por falta de permisos.
- E4. Intentos de acceso por el Dueño de la plataforma, Cliente o Domiciliario:
  1. El Dueño de la plataforma, un Cliente o un Domiciliario intentan ejecutar la consulta de reportes o trazabilidad general del negocio.
  2. El sistema bloquea la petición inmediatamente sin entregar información.

### 10. Casos límite
- CL-001. Consulta de historial o reportes en un rango de fechas (o día actual por defecto) donde no existen pedidos registrados: El sistema retorna una respuesta exitosa con contador en cero y listas vacías, sin fallos ni errores. Origen: DEC-E59, DEC-001.
- CL-002. Reporte de ventas del catálogo cuando dos o más productos registran la misma cantidad de unidades entregadas: El sistema ordena dichos productos de mayor a menor por el valor monetario vendido y, si se mantiene el empate, los ordena alfabéticamente por el nombre del producto de forma ascendente. Origen: DEC-E59, DEC-003.
- CL-003. Consulta de trazabilidad de un pedido cancelado automáticamente por suscripción vencida del negocio: El sistema muestra en la cronología el cambio de estado a cancelado, registrando como responsable al Dueño de la plataforma y el motivo "suscripción vencida". Origen: contexto 3.11, DEC-E26.
- CL-004. Consulta del reporte de ventas del catálogo en un período donde solo se registraron pedidos del negocio con valor libre: El sistema genera el reporte de ventas del catálogo con lista vacía de productos y contador en cero, informando que no hubo ventas de productos del catálogo en el período. Origen: DEC-E66.
- CL-005. Trazabilidad de un pedido que pasó por el estado «recogido»: El sistema refleja explícitamente en la secuencia cronológica la transición al estado «recogido» entre «listo para recoger» y «en camino», registrando la fecha, hora y el domiciliario responsable. Origen: DEC-E69.
- CL-006. Rango de fechas con inicio posterior al fin: el sistema rechaza la consulta e indica que el rango no es válido. Origen: RF-003; propuesta del asistente en la revisión S1, sujeta a la aprobación de Camila.

### 11. Criterios de aceptación
- AC-001. Dado un pedido registrado en el negocio A (por el bot o por el negocio), cuando un Empleado o Administrador del negocio A solicita su trazabilidad, entonces el sistema devuelve la lista en orden cronológico de cada cambio de estado (incluido el estado «recogido» cuando aplique) especificando fecha, hora exacta, estado alcanzado y nombre/identificador del responsable.
- AC-002. Dado un pedido en el cual se registraron novedades o la entrega, cuando un Empleado o Administrador del negocio A visualiza la trazabilidad o el historial, entonces el sistema muestra el detalle de la novedad o la confirmación sin exponer datos sensibles del cliente no autorizados.
- AC-003. Dado un pedido que pertenece al negocio B, cuando un Empleado o Administrador del negocio A intenta consultar su trazabilidad mediante su identificador, entonces el sistema deniega el acceso indicando que el pedido no fue encontrado.
- AC-004. Dado el Dueño de la plataforma, cuando intenta consultar la trazabilidad, el historial o los reportes de cualquier negocio, entonces el sistema bloquea la operación y deniega el acceso.
- AC-005. Dado que un Empleado o Administrador ingresa al historial de pedidos, cuando no especifica rango o aplica filtros por rango de fechas (mostrando el día actual por defecto), estado, domiciliario asignado, zona de cobertura u origen del pedido (cliente por el bot o registrado por el negocio, a domicilio o en el local), entonces el sistema muestra únicamente los pedidos de su negocio que cumplen con todos los criterios seleccionados.
- AC-006. Dado una persona no identificada en Telegram o sin vinculación activa como Empleado o Administrador del negocio, cuando intenta consultar el historial o la trazabilidad, entonces el sistema rechaza la solicitud indicando que requiere autenticación previa.
- AC-007. Dado un Administrador de negocio que consulta el reporte operativo de pedidos por estado, cuando selecciona un rango de fechas (o el día actual por defecto), entonces el sistema presenta el total de pedidos de su negocio (del bot y registrados por el negocio, a domicilio y en el local) agrupados por cada estado en el período y, si el rango abarca más de un día, incluye el desglose por día.
- AC-008. Dado un Administrador que consulta el reporte de recaudo por zonas en un rango de fechas (o el día actual por defecto), cuando el sistema genera el desglose, entonces muestra para cada zona la cantidad de pedidos a domicilio (del bot y registrados por el negocio a domicilio) y la sumatoria del valor de la tarifa de domicilio contabilizando únicamente los pedidos en estado "entregado" y excluyendo los pedidos en el local.
- AC-009. Dado un conjunto de pedidos en un período que incluye pedidos cancelados, rechazados o con novedad, cuando el Administrador genera el reporte de zonas o de ventas del catálogo, entonces el sistema excluye el valor de dichos pedidos de la sumatoria monetaria y contabiliza sus cantidades por separado según su estado.
- AC-010. Dado un Empleado o vendedor del negocio, cuando intenta solicitar la generación de un reporte operativo o de ventas del catálogo, entonces el sistema deniega la operación notificando que no posee permisos.
- AC-011. Dado un Administrador que solicita el reporte de ventas del catálogo en un rango de fechas (o el día actual por defecto), cuando el sistema procesa los datos, entonces incluye las ventas de productos del catálogo de pedidos hechos en el bot y pedidos registrados por el negocio con productos del catálogo (excluyendo pedidos registrados con valor libre); y si dos o más productos registran la misma cantidad de unidades en pedidos entregados, los ordena de mayor a menor por el valor monetario vendido y, si persiste el empate, alfabéticamente por el nombre del producto, indicando unidades vendidas y valor total por producto.
- AC-012. Dado un producto que generó ventas en el período pero fue desactivado posteriormente, cuando el Administrador genera el reporte de ventas, entonces el sistema incluye el producto con sus ventas históricas e indica explícitamente que el producto está desactivado.
- AC-013. Dado un Cliente o Domiciliario, cuando intenta acceder al reporte de ventas del catálogo o a los reportes operativos del negocio, entonces el sistema deniega el acceso por falta de permisos.
- AC-014. Dado un pedido activo del negocio A, cuando el empleado consulta su trazabilidad, entonces el sistema muestra el nombre del cliente y la zona, y no muestra su teléfono ni su dirección.
- AC-015. Dado que dos productos tienen 10 unidades entregadas cada uno, cuando el administrador genera el reporte de ventas, entonces el de mayor valor vendido aparece primero y, si también empatan en valor, el que va primero en orden alfabético.
- AC-016. Dado un pedido anonimizado tras el año de conservación, cuando el administrador consulta el historial o los reportes, entonces el pedido aparece sin datos del cliente y su valor sigue sumando.
- AC-017. Dado un administrador que consulta el historial con fecha de inicio 2026-12-10 y fecha de fin 2026-12-01, cuando envía la consulta, entonces el sistema la rechaza e indica que el rango no es válido.
- AC-018. Dado un pedido entregado en el que el cliente respondió «No lo recibí», cuando el empleado consulta su trazabilidad o el historial, entonces ve «el cliente dice que no lo recibió» con la fecha y hora de la respuesta; dado otro sin respuesta, entonces ve «sin confirmar por el cliente».

### 12. Dependencias
- SPEC-003: Gestión del catálogo del negocio (definición de productos, precios y estado activo/desactivado).
- SPEC-004: Registro de pedidos por clientes y por el negocio (a domicilio o en el local, productos del catálogo o valor libre) y cálculo de tarifas por zona.
- SPEC-005: Asignación y gestión de domiciliarios.
- SPEC-006: Ciclo de vida del pedido, transiciones de estado (incluyendo «recogido») y registro de novedades/cancelaciones.

### 13. Restricciones
- Las operaciones se ejecutan a través de la interfaz del bot o interfaz de aplicación de Telegram integrada al flujo del negocio. Origen: contexto 3.1.
- El sistema concentra la lógica de autorización y persistencia; no se confían controles de acceso al bot. Origen: contexto 3.2.
- La información de cada negocio está separada; ningún usuario ve ni modifica datos de otro negocio. Origen: contexto 3.3.
- Protección de datos sensibles del cliente: nombre, teléfono, dirección e identificadores personales no deben exponerse salvo autorización expresa. Origen: contexto 3.3, Regla crítica 7.
- Restricciones generales del proyecto: proyecto individual, guiado por especificaciones (SDD). Origen: contexto 4.
- Solución independiente que no condiciona su funcionamiento básico a aplicativos externos. Origen: contexto 4.
- Cumplimiento de la Ley 1581 de 2012 y Decreto 1377 de 2013 de Colombia en el tratamiento y acceso a datos personales. Origen: contexto 6.

### 14. Fuera de alcance
- Funcionalidades de analítica predictiva o gráficos complejos exportables a formatos externos (PDF/Excel). Origen: contexto 3.9.
- Acceso a reportes o consolas administrativas para el Dueño de la plataforma sobre pedidos de los negocios. Origen: contexto 2.3, sección 5.
- Central de repartidores o visibilidad cruzada de domiciliarios entre negocios. Origen: sección 5.
- [Mecanismo de agregación y optimización de consultas de reportes]: tema para arquitectura. Origen: RF-004, RF-005, RF-006.

### 15. Preguntas abiertas
- OPEN-Q-001: Respondida (DEC-001).
- OPEN-Q-002: Respondida (DEC-002).
- OPEN-Q-003: Respondida (DEC-003).

### 16. Trazabilidad
- HU-33: RF-001, RF-002, RF-008, RF-009; BR-001, BR-006; AC-001, AC-002, AC-003, AC-004; CL-003, CL-005.
- HU-34: RF-002, RF-003, RF-009; BR-006, BR-007; AC-002, AC-005, AC-006; CL-001.
- HU-35: RF-004, RF-005, RF-008, RF-009; BR-002, BR-003, BR-004, BR-006, BR-007, BR-008; AC-004, AC-007, AC-008, AC-009, AC-010; CL-001.
- HU-36: RF-006, RF-007, RF-008, RF-009; BR-002, BR-003, BR-004, BR-005, BR-006, BR-007, BR-009; AC-011, AC-012, AC-013; CL-002, CL-004.
- RF-001: Origen: contexto 3.8, DEC-E33, DEC-E69, HU-33; verificado por AC-001.
- RF-002: Origen: contexto 3.3, Regla crítica 7, HU-33, HU-34; verificado por AC-002.
- RF-003: Origen: contexto 3.9, DEC-E33, DEC-E59, DEC-E66, DEC-001, HU-34; verificado por AC-005.
- RF-004: Origen: DEC-E18, DEC-E33, DEC-E59, DEC-E66, DEC-002, HU-35; verificado por AC-007.
- RF-005: Origen: DEC-E18, DEC-E33, DEC-E59, DEC-E66, DEC-001, HU-35; verificado por AC-008, AC-009.
- RF-006: Origen: DEC-E18, DEC-E33, DEC-E59, DEC-E66, DEC-003, HU-36; verificado por AC-011.
- RF-007: Origen: DEC-E28, HU-36; verificado por AC-012.
- RF-008: Origen: contexto 2.3, DEC-E33, HU-33, HU-35, HU-36; verificado por AC-010, AC-013.
- RF-009: Origen: contexto 3.2, contexto 3.3, Regla crítica 6, HU-33, HU-34, HU-35, HU-36; verificado por AC-003, AC-004.
- RNF-001: Origen: contexto 3.2, Regla crítica 6; verificado con: prueba de autorización en el sistema intentando consultar datos con usuarios no autorizados o de otros negocios.
- RNF-002: Origen: contexto 3.3, Regla crítica 7; verificado con: inspección automatizada de estructuras de respuesta y pruebas de interfaz.
- BR-001: Origen: contexto 3.8, DEC-E69; verificado por AC-001.
- BR-002: Origen: DEC-E33; verificado por AC-010.
- BR-003: Origen: DEC-E34; verificado por AC-008, AC-011.
- BR-004: Origen: DEC-E34, DEC-E69; verificado por AC-009.
- BR-005: Origen: DEC-E28; verificado por AC-012.
- BR-006: Origen: contexto 2.3, contexto 3.3; verificado por AC-003, AC-004, AC-006, AC-013.
- BR-007: Origen: DEC-E59, DEC-001, DEC-002, DEC-003; verificado por AC-005, AC-007, AC-011.
- BR-008: Origen: DEC-E66; verificado por AC-008.
- BR-009: Origen: DEC-E66; verificado por AC-011.
- CL-001: Origen: DEC-E59, DEC-001; verificado por AC-005.
- CL-002: Origen: DEC-E59, DEC-003; verificado por AC-011.
- CL-003: Origen: contexto 3.11, DEC-E26; verificado por AC-001.
- CL-004: Origen: DEC-E66; verificado por AC-011.
- CL-005: Origen: DEC-E69; verificado por AC-001.
- RF-002 y RNF-002 (datos por rol, DEC-E103): verificado por AC-002, AC-014.
- CL-002: verificado por AC-015.
- BR-010: Origen: DEC-E87; verificado por AC-016.
- CL-006: verificado por AC-017.
- RF-010: Origen: DEC-E128 a DEC-E130; verificado por AC-018.

### 17. Historial de cambios
- Versión 0.1: creación a partir de la necesidad y de las historias de usuario aprobadas HU-33 a HU-36 (EPIC-005).
- Versión 1.0: incorporación de decisiones DEC-001, DEC-002 y DEC-003 (basadas en DEC-E59) para resolver OPEN-Q-001, OPEN-Q-002 y OPEN-Q-003. Estado actualizado a Candidata.
- Versión 1.1: corrección manual de la revisión cruzada de las SPEC (2026-11-21), sin modelo, aprobada por la estudiante: se reemplaza «backend» por «el sistema» (14 menciones; la validación en el servidor es una restricción de arquitectura del contexto 3.2). Sin otros cambios de contenido.
- Versión 1.1 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.2: actualización por cambios solicitados por el equipo (DEC-E66 y DEC-E69; HU-33 a HU-36). Se incorpora el estado «recogido» a la trazabilidad y BR-001/BR-004; el filtro por origen del pedido en el historial (bot o negocio, domicilio o local); la inclusión de pedidos del negocio en el reporte por estado; la restricción exclusiva a pedidos a domicilio en el reporte de zonas (BR-008); y la inclusión de productos del catálogo de pedidos del negocio excluyendo los de valor libre en el reporte de ventas del catálogo (BR-009).
- Versión 1.2 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.3: correcciones de la revisión S1 (2026-11-27), aplicadas por el asistente Claude Code sin modelo con las decisiones de Camila; pendiente de su aprobación: datos del cliente visibles por rol (DEC-E103, H-001); pedidos anonimizados (H-002); AC del desempate (H-003); rango de fechas inválido (H-004).
- Versión 1.3 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.4: cambio pedido por Camila (2026-11-29), aplicado por el asistente Claude Code sin modelo; pendiente de su aprobación: confirmación de recibido por el cliente (DEC-E128, DEC-E129, DEC-E130).

## Verificación
- Completitud: cumple. Se actualizaron las 17 secciones reflejando los cambios solicitados sobre el estado «recogido» y los distintos orígenes de pedidos.
- Consistencia interna: cumple. Se verificaron y mantuvieron alineados los RF, BR, CL y AC con las decisiones DEC-E66, DEC-E69 y DEC-004.
- Consistencia con el contexto: cumple. Las reglas de visibilidad, segregación multi-inquilino y generación de reportes respetan las decisiones DEC-E18, DEC-E28, DEC-E33, DEC-E34, DEC-E59, DEC-E66, DEC-E69 y las secciones 2.3, 3.2, 3.3, 3.8 y 3.9 del contexto.
- No ambigüedad: cumple. No quedan preguntas abiertas ni textos inferidos sin confirmar.
- Verificabilidad: cumple. Cada criterio de aceptación está especificado en formato Dado/Cuando/Entonces con resultados directamente observables.
- Cobertura de actores: cumple. Se especifican HUs para Empleado y Administrador, y reglas/ACs de autorización explícitas para Cliente, Domiciliario y Dueño de la plataforma.
- Cobertura de AC: cumple. Todos los RF, RNF, BR y CL tienen al menos un AC o método de prueba que los verifica.
- Trazabilidad: cumple. Todos los elementos requeridos están indexados en la sección 16 con su origen y AC correspondiente.
- No invención: cumple. Se incorporaron exactamente las decisiones confirmadas por el equipo en DEC-E66 y DEC-E69 y las historias HU-33 a HU-36.
- Delimitación: cumple. Los aspectos de implementación técnica se registran en la sección 14 sin contaminar la especificación funcional ni nombrar proveedores o tecnologías.

## Siguiente paso
La SPEC-007 versión 1.3 quedó aprobada y congelada.
