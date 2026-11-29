<!--
Agente: Specification Agent
Proveedor: ninguno
Modelo: ninguno (cambio manual sin modelo)
Fecha: 2026-11-28
Petición: Inventario por producto pedido por Camila tras las pruebas: cantidad obligatoria, reserva al enviar el pedido y descuento al entregar (DEC-E122 a DEC-E127).
-->

# SPEC-004. Registro de cliente y toma de pedido por el bot - Versión 1.4

Estado: Candidata
Modo: Cambio (pedido de Camila, sin modelo)
Necesidad original: "Cambio solicitado por el equipo sobre la SPEC-004 aprobada. El equipo aprobó tu propuesta de división (DEC-E86): esta SPEC-004 queda solo para el pedido del cliente por el bot; el registro de pedidos por el negocio (HU-40) va en la SPEC-009, no aquí. Cambios: 1) el cliente comparte, además de la dirección escrita, un pin de ubicación de Telegram obligatorio como punto de entrega (HU-42, HU-12, DEC-E74). 2) El cliente consulta el estado con «ver estado» si el negocio lo tiene activo; los avisos no dependen de esa opción (HU-41, DEC-E68). 3) Cliente y negocio cancelan solo antes de «recogido» (HU-17, HU-18, DEC-E69). 4) La autorización del cliente se puede leer completa antes de aceptarla, en el bot o en la Mini App, e incluye la declaración de ser mayor de 18 años (HU-47, DEC-E77, DEC-E81); los derechos del titular van en la SPEC-008. Las decisiones están en el contexto 3.11 (DEC-E66 a DEC-E89). Conserva lo approved que no cambie, actualiza el análisis de impacto y la trazabilidad, sin términos técnicos ni proveedores (no escribas backend, API, endpoint, base de datos ni nombres de servicios). Si algo no está decidido, déjalo como OPEN-Q."
Épica: EPIC-002

## Análisis
- Objetivo: Permitir la vinculación e identificación de clientes de un negocio en Telegram con consentimiento de datos informado (incluyendo opción de lectura previa y declaración explícita de mayoría de edad), y gestionar la composición, validación, registro inicial y control de estado de pedidos hechos por clientes mediante el bot (exigiendo pin de ubicación obligatorio, respetando los controles de horario, zonas, mínimo de compra y suscripción, ofreciendo consulta de estado a demanda según configuración del negocio y restringiendo cancelaciones estrictamente antes de pasar al estado recogido).
- Alcance inicial: Registro e identificación del cliente por enlace/QR exclusivo del negocio; autorización previa, expresa e informada de tratamiento de datos con opción de lectura previa (en chat o Mini App) y declaración explícita de ser mayor de 18 años; navegación del catálogo por categorías (chat o Mini App); armado de pedido con selección de productos activos, barrio de cobertura, dirección escrita, pin de ubicación nativo de Telegram obligatorio como punto de entrega, forma de pago aceptada y cumplimiento de compra mínima; validaciones operativas (suscripción al día, horario comercial, cobertura de zona y revalidación de disponibilidad al enviar); advertencia de pedido duplicado en 5 minutos; confirmación (a «en preparación») o rechazo del pedido por el personal del negocio; consulta opcional a demanda del estado con el comando «ver estado»; y cancelación del pedido por el cliente o el establecimiento permitida únicamente antes de que el pedido pase al estado «recogido».
- Actores: Persona que desea realizar un pedido, Cliente, Administrador del negocio, Empleado o vendedor, Domiciliario.
- Contexto aplicable: Secciones 3.1, 3.2, 3.3, 3.4, 3.5, 3.7, 3.8, 3.11 (DEC-E05, DEC-E06, DEC-E07, DEC-E08, DEC-E09, DEC-E10, DEC-E13, DEC-E17, DEC-E20, DEC-E21, DEC-E22, DEC-E25, DEC-E26, DEC-E29, DEC-E36, DEC-E37, DEC-E41, DEC-E42, DEC-E45, DEC-E46, DEC-E47, DEC-E50, DEC-E51, DEC-E52, DEC-E53, DEC-E68, DEC-E69, DEC-E74, DEC-E77, DEC-E81, DEC-E83, DEC-E86), Sección 4, Sección 5 y Sección 6.

## Modelo de dominio
- Negocio: pertenece a la Plataforma; cardinalidad uno a varios. Origen: contexto 2.4, 3.3.
- Cliente: pertenece a Negocio; cardinalidad uno a varios (un usuario de Telegram se vincula como cliente independientemente en cada negocio). Origen: contexto 3.11, DEC-E29.
- Pedido: pertenece a Negocio y a Cliente; cardinalidad uno a varios por cliente. Origen: contexto 2.4, 3.8.
- Producto (Catálogo): pertenece a Negocio; cardinalidad uno a varios. Origen: contexto 3.11, DEC-E06, DEC-E45.
- Zona de cobertura (Barrio): pertenece a Negocio; cardinalidad uno a varios. Origen: contexto 3.5, DEC-E07.
- Consentimiento de Privacidad: pertenece a Cliente y a Negocio; cardinalidad uno a uno por registro. Origen: contexto 3.11, DEC-E36, DEC-E37, DEC-E77, DEC-E81.

## Contradicciones detectadas
- Ninguna.

## Análisis de impacto
- DEC-006 (DEC-E86): Separa el registro de pedidos externos por el negocio (HU-40) a la SPEC-009. Se excluye del alcance de esta SPEC.
- DEC-007 (DEC-E74): Afecta a HU-12, RF-004, RF-018, paso 7 del flujo principal, AC-010, AC-021 y añade HU-42 y CL-007. Se exige el pin de ubicación nativo de Telegram como punto de entrega obligatorio junto con la dirección escrita.
- DEC-008 (DEC-E68): Afecta a RF-019, AC-022, AC-023 y añade HU-41. Permite la consulta del estado del pedido mediante el comando «ver estado» únicamente si el negocio habilitó dicha opción, manteniendo las notificaciones automáticas independientes de este ajuste.
- DEC-009 (DEC-E69, DEC-E83): Afecta a HU-17, HU-18, RF-013, RF-014, RF-015, BR-005, pasos de flujo A5, A6, E5, AC-017, AC-018 y CL-002. Ajusta el límite de cancelación: se permite únicamente antes de que el pedido pase al estado «recogido» (en «recibido», «en preparación» o «listo para recoger»).
- DEC-010 (DEC-E77, DEC-E81): Afecta a RF-002, BR-009, paso 2 del flujo principal, AC-001, AC-002. Exige que el consentimiento de tratamiento de datos incluya la opción de leer el texto completo antes de aceptar (en chat o Mini App) y la declaración explícita de ser mayor de 18 años.

## Preguntas de aclaración
No hay preguntas pendientes.

## Especificación

### 1. Objetivo
Registrar e identificar clientes en cada negocio respetando el habeas data (con opción de lectura previa de términos y declaración explícita de ser mayor de 18 años), permitir la consulta de catálogo por categorías y la creación de pedidos en el bot exigiendo la dirección escrita y el pin de ubicación de Telegram obligatorio, y gestionar el inicio del ciclo de vida del pedido (recibido, en preparación, rechazado, consulta a demanda si el negocio la activa y cancelación permitida únicamente antes del estado recogido).

### 2. Contexto
Cada negocio posee un acceso exclusivo para clientes (DEC-E42). Al ingresar por primera vez, la persona debe ser mayor de 18 años, contar con la opción de leer la autorización de datos completa (en el bot o en la Mini App) y otorgar su consentimiento expreso antes de compartir su contacto mediante el botón nativo de Telegram (DEC-E20, DEC-E36, DEC-E77, DEC-E81). Al armar el pedido, el cliente elige productos activos por categorías, indica el barrio de cobertura, escribe su dirección y adjunta de forma obligatoria el pin de ubicación nativo de Telegram como punto de entrega (DEC-E74). El sistema valida suscripción, horario, cobertura, monto mínimo, revalidador de catálogo y posible duplicidad en 5 minutos. Si el pedido es recibido, el personal del negocio lo confirma a «en preparación» o lo rechaza. El cliente o el negocio pueden cancelar la orden únicamente antes de que esta pase al estado «recogido» (DEC-E69). Adicionalmente, si el negocio habilita la opción de consulta manual, el cliente puede consultar el estado de su pedido activo enviando «ver estado» (DEC-E68).

Decisiones del equipo:
- DEC-001. Un posible duplicado es un pedido igual (mismos productos, cantidades y dirección) del mismo cliente al mismo negocio realizado dentro de los 5 minutos posteriores a un pedido anterior (Origen: DEC-E50).
- DEC-002. Cada negocio configura las formas de pago que acepta en su administración (SPEC-002); el cliente elige entre esas opciones al armar su pedido (Origen: DEC-E51).
- DEC-003. Al enviar el pedido se revalida el catálogo; si un producto seleccionado quedó agotado o desactivado, se rechaza la solicitud y se avisa al cliente para que lo quite o lo cambie (Origen: DEC-E52).
- DEC-004. Cada negocio puede fijar un valor mínimo de compra en productos en su configuración ($0 = sin mínimo); si la suma de los productos del pedido no alcanza dicho valor, el pedido no se puede enviar (Origen: DEC-E53).
- DEC-005. El cliente puede consultar el catálogo y armar su pedido navegando por categorías tanto a través del chat de Telegram como de la Mini App (Origen: DEC-E45, DEC-E47).
- DEC-006. El registro de pedidos recibidos por el negocio mediante canales externos (HU-40) se especifica en la SPEC-009. Esta SPEC-004 aplica únicamente a pedidos realizados por el cliente a través del bot (Origen: DEC-E86).
- DEC-007. El cliente debe adjuntar obligatoriamente el pin de ubicación nativo de Telegram como punto de entrega junto con la dirección escrita; no se usa geocodificación externa (Origen: DEC-E74).
- DEC-008. Cada negocio activa o desactiva la opción de consulta manual del estado del pedido («ver estado»). Las notificaciones automáticas por cambio de estado se envían siempre y no dependen de esta opción (Origen: DEC-E68).
- DEC-009. El cliente y el negocio pueden cancelar el pedido únicamente antes de que pase al estado «recogido». Desde «recogido» o «en camino» no se permite la cancelación (Origen: DEC-E69, DEC-E83).
- DEC-010. El consentimiento de tratamiento de datos incluye la declaración explícita «soy mayor de 18 años» y ofrece la opción «Leer autorización» para visualizar el texto completo en el bot o la Mini App antes de presionar «Acepto» (Origen: DEC-E77, DEC-E81).
- DEC-E123. Las unidades se apartan del inventario cuando el cliente envía el pedido confirmado; si no alcanzan, el pedido no se crea y se le informa cuántas quedan.
- DEC-E124. Las unidades apartadas se descuentan definitivamente al entregar el pedido (domiciliario o, en el local, el empleado o el administrador); si el pedido se cancela o se rechaza vuelven a disponibles; si termina con novedad se descuentan y el negocio ajusta la cantidad a mano si el producto regresó.

### 3. Alcance
- Registro e identificación de clientes por negocio mediante el enlace/QR de clientes y el botón nativo de Telegram.
- Visualización opcional del texto completo de autorización de datos personales (en el bot o en la Mini App) y registro del consentimiento con declaración explícita de ser mayor de 18 años.
- Consulta de catálogo activo por categorías desde el chat o la Mini App.
- Selección de productos, barrio de cobertura, dirección escrita, pin de ubicación nativo de Telegram obligatorio como punto de entrega y forma de pago configurada por el negocio.
- Validación de monto mínimo de compra en productos y cálculo automático del valor total con la tarifa de domicilio.
- Bloqueo de pedidos si la suscripción del negocio está vencida, si el negocio está cerrado por horario o festivo, o si el barrio no cuenta con cobertura.
- Revalidación de catálogo al formalizar el envío y advertencia de posible duplicado dentro de la ventana de 5 minutos.
- Cambio de estado por el negocio de «recibido» a «en preparación» (confirmar) o «rechazado».
- Consulta del estado del pedido por el cliente mediante el comando «ver estado», sujeta a la activación previa de dicha función por el negocio.
- Cancelación del pedido por el cliente o el negocio mientras el estado sea «recibido», «en preparación» o «listo para recoger» (estrictamente antes del estado «recogido»).
- Envió de notificaciones automáticas por Telegram ante cambios de estado y nuevos pedidos.

### 4. Actores e historias de usuario
Actores:
- Persona que desea realizar un pedido: usuario de Telegram que accede al negocio para vincularse como cliente.
- Cliente: persona registrada e identificada en el negocio (mayor de 18 años) que arma y gestiona sus pedidos por el bot.
- Administrador del negocio: gestiona la atención del negocio, confirma, rechaza o cancela pedidos de su establecimiento.
- Empleado o vendedor: atiende la operación, confirma, rechaza o cancela pedidos de su establecimiento.
- Domiciliario: repartidor vinculado al negocio (sin permisos para tomar, confirmar, rechazar o cancelar pedidos).

Historias de usuario:
- HU-011. Como Persona que desea realizar un pedido, quiero ingresar al bot a través del enlace o código QR propio del negocio, leer la autorización completa si lo deseo, declarar que soy mayor de 18 años y compartir mi contacto de Telegram, para realizar pedidos de forma verificada en ese establecimiento.
- HU-012. Como Cliente, quiero seleccionar productos por categorías, cantidades, barrio de entrega, dirección escrita, pin de ubicación de Telegram y forma de pago aceptada, para conocer el total a pagar y enviar la orden si cumple el valor mínimo de compra.
- HU-013. Como Cliente, quiero que el sistema me informe si mi barrio no tiene cobertura o si el negocio está cerrado, para saber de inmediato si el negocio puede atender mi pedido.
- HU-014. Como Cliente, quiero recibir una alerta de confirmación si envío un pedido idéntico al anterior en menos de 5 minutos, para evitar realizar por error duplicados no deseados.
- HU-015. Como Cliente, quiero que el sistema me prevenga de hacer pedidos en establecimientos no disponibles, para no realizar compras en negocios que no pueden procesar mi atención.
- HU-016. Como Empleado o vendedor, quiero revisar los pedidos en estado recibido para confirmarlos o rechazarlos, para iniciar la preparación de la orden o informar oportunamente al cliente en caso de no poder atenderla.
- HU-017. Como Cliente, quiero cancelar mi pedido mientras no haya pasado a estado recogido, para desistir de la compra de forma oportuna si se presenta algún imprevisto.
- HU-018. Como Administrador del negocio, quiero cancelar un pedido activo antes de que pase a estado recogido, para dar de baja solicitudes que no se pueden cumplir o que el cliente canceló por otros medios.
- HU-41. Como Cliente, quiero consultar el estado actual de mi pedido mediante el comando «ver estado», para conocer el avance de mi orden cuando el negocio tenga habilitada esta opción.
- HU-42. Como Cliente, quiero adjuntar un pin de ubicación de Telegram como punto de entrega junto con mi dirección escrita, para que el negocio y el domiciliario cuenten con la ubicación geográfica exacta.

### 5. Requisitos funcionales
- RF-001. El sistema debe permitir el ingreso de la persona mediante el enlace o código QR exclusivo de clientes del negocio y validar su estado de registro previo en ese establecimiento. Origen: contexto 3.11 (DEC-E05, DEC-E42).
- RF-002. El sistema debe solicitar y registrar la autorización previa, expresa e informada del tratamiento de datos personales ofreciendo la opción «Leer autorización» (para visualizar el texto completo en el bot o la Mini App) y exigiendo la aceptación con la declaración «soy mayor de 18 años» antes de permitir compartir el contacto, guardando fecha, hora y versión del texto. Origen: contexto 3.11 (DEC-E36, DEC-E37, DEC-E77, DEC-E81); DEC-010.
- RF-003. El sistema debe solicitar el contacto de la persona utilizando exclusivamente el botón nativo de Telegram, asociando su teléfono verificado e identificador de chat como cliente del negocio específico. Origen: contexto 3.11 (DEC-E20, DEC-E29).
- RF-004. El sistema debe permitir al cliente consultar el catálogo por categorías y armar su pedido (desde el chat de Telegram o la Mini App), seleccionando productos activos, cantidades, barrio de cobertura, dirección escrita, pin de ubicación nativo de Telegram como punto de entrega obligatorio y forma de pago configurada por el negocio, solicitando confirmación antes de registrar. Origen: contexto 3.7, 3.11 (DEC-E06, DEC-E07, DEC-E08, DEC-E45, DEC-E47, DEC-E51, DEC-E74); DEC-002, DEC-005, DEC-007.
- RF-005. El sistema debe calcular automáticamente el valor total del pedido sumando el precio de los productos seleccionados y la tarifa de domicilio configurada para el barrio elegido. Origen: contexto 3.5, 3.11 (DEC-E06).
- RF-006. El sistema debe verificar el estado de la suscripción del negocio y rechazar el inicio del pedido si la suscripción está en estado «vencida», notificando al cliente que el establecimiento no está recibiendo pedidos temporalmente. Origen: contexto 3.11 (DEC-E26).
- RF-007. El sistema debe verificar el horario de atención del negocio para el día actual (incluyendo festivos) e impedir el armado del pedido si el establecimiento está cerrado, mostrando el horario al cliente. Origen: contexto 3.11 (DEC-E09, DEC-E41).
- RF-008. El sistema debe validar que el barrio ingresado pertenezca a las zonas de cobertura activas del negocio, rechazando el registro de la orden e informando al cliente si no cuenta con cobertura. Origen: contexto 3.5, 3.11 (DEC-E09).
- RF-009. El sistema debe detectar pedidos potencialmente duplicados (mismo cliente, mismo negocio, mismos productos, cantidades, barrio y dirección de entrega registrados dentro de los 5 minutos posteriores a un pedido previo), solicitando confirmación explícita al cliente antes de registrarlo. Origen: contexto 3.7, 3.11 (DEC-E10, DEC-E50); DEC-001.
- RF-010. Al confirmarse el pedido por parte del cliente, el sistema debe crearlo en estado «recibido», registrar fecha, hora y cliente como responsable, e igual asociar las coordenadas del pin de ubicación de Telegram como punto de entrega, enviando una notificación automática al personal del negocio. Origen: contexto 3.8, 3.11 (DEC-E21, DEC-E25, DEC-E74).
- RF-011. El sistema debe permitir al administrador del negocio y al empleado o vendedor confirmar un pedido en estado «recibido», previa confirmación, cambiando su estado a «en preparación», registrando fecha, hora y usuario responsable, y notificando al cliente. Origen: contexto 3.2, 3.8, 3.11 (DEC-E21, DEC-E22, DEC-E25).
- RF-012. El sistema debe permitir al administrador del negocio y al empleado o vendedor rechazar un pedido en estado «recibido», previa confirmación, cambiando su estado a «rechazado» (estado final), registrando fecha, hora y usuario responsable, y notificando al cliente. Origen: contexto 3.2, 3.8, 3.11 (DEC-E21, DEC-E22, DEC-E25).
- RF-013. El sistema debe permitir al cliente cancelar su pedido si se encuentra en estado «recibido», «en preparación» o «listo para recoger», previa confirmación, registrando el estado «cancelado» (estado final), fecha, hora y cliente como responsable, y notificando al personal del negocio. Origen: contexto 3.8, 3.11 (DEC-E13, DEC-E21, DEC-E25, DEC-E69); DEC-009.
- RF-014. El sistema debe permitir al administrador del negocio y al empleado o vendedor cancelar un pedido en estado «recibido», «en preparación» o «listo para recoger», previa confirmación, registrando el estado «cancelado» (estado final), fecha, hora y usuario responsable, y notificando al cliente. Origen: contexto 3.8, 3.11 (DEC-E13, DEC-E21, DEC-E25, DEC-E69); DEC-009.
- RF-015. El sistema debe impedir la cancelación del pedido por parte del cliente, administrador o empleado si el pedido ya se encuentra en estado «recogido», «en camino» o posterior. Origen: contexto 3.8, 3.11 (DEC-E13, DEC-E22, DEC-E69, DEC-E83); DEC-009.
- RF-016. El sistema debe revalidar el catálogo al momento de formalizar el pedido y rechazar la creación si un producto seleccionado cambió a estado agotado o desactivado, notificando al cliente para que modifique o retire el producto. Origen: contexto 3.11 (DEC-E46, DEC-E52); DEC-003.
- RF-017. El sistema debe verificar que la suma de los productos alcance o supere el valor mínimo de compra configurado por el negocio ($0 = sin mínimo) antes de permitir el envío del pedido, impidiendo el registro si no se alcanza. Origen: contexto 3.11 (DEC-E53); DEC-004.
- RF-018. El sistema debe requerir que el cliente envíe de forma obligatoria un pin de ubicación nativo de Telegram para ser registrado como punto de entrega de la orden, denegando el avance de la solicitud hasta recibir dicho pin de ubicación. Origen: contexto 3.11 (DEC-E74); DEC-007.
- RF-019. El sistema debe responder al comando «ver estado» enviado por un cliente con el estado actual y el resumen de cada uno de sus pedidos activos en el negocio (DEC-E100), únicamente si el negocio tiene habilitada la opción de consulta manual; si está inhabilitada, debe informarle que la consulta manual no se encuentra activa. Origen: contexto 3.11 (DEC-E68); DEC-008.
- RF-020. Al enviar el cliente su pedido confirmado, por el chat o completado desde la Mini App, el sistema debe apartar en una sola operación las unidades de cada producto; si alguno no alcanza, no crea el pedido e informa cuántas unidades quedan para que el cliente ajuste su pedido. Origen: DEC-E123 (amplía DEC-E52).
- RF-021. Al rechazar el negocio un pedido, o al cancelarlo el cliente o el negocio, el sistema debe devolver sus unidades apartadas a disponibles. Origen: DEC-E124.

### 6. Requisitos no funcionales
- RNF-001. Seguridad y autorización. El sistema debe verificar la identidad del usuario, el rol, el negocio al que pertenece y los permisos específicos para cada operación de consulta, creación o cambio de estado. Se verifica mediante: inspección de código y pruebas de penetración de roles. Origen: contexto 3.2.
- RNF-002. Separación de información. Los usuarios de un negocio no deben acceder, consultar ni modificar datos, catálogos, zonas ni pedidos de otros negocios. Se verifica mediante: pruebas automatizadas de aislamiento de datos entre negocios. Origen: contexto 3.3.
- RNF-003. Concurrencia y atomicidad. Las actualizaciones de estado del pedido deben ejecutarse de manera atómica en el sistema para evitar estados inconsistentes o dobles cambios simultáneos. Se verifica mediante: pruebas de carga y concurrencia simultánea sobre el mismo pedido. Origen: contexto 3.8.
- RNF-004. Trazabilidad de operaciones. Cada cambio de estado debe registrar de manera inmutable fecha, hora exacta, nuevo estado y usuario responsable. Se verifica mediante: auditoría de registros tras la ejecución de flujos de pedido. Origen: contexto 3.8.

### 7. Reglas de negocio
- BR-001. Registro independiente por negocio. La vinculación de una persona como cliente aplica únicamente para el negocio cuyo enlace o QR utilizó. Si interactúa con otro negocio, debe aceptar la autorización de datos de ese negocio y compartir su contacto con el botón nativo (DEC-E29). Origen: contexto 3.11 (DEC-E29).
- BR-002. Restricción de visibilidad de datos al cliente. Durante la creación del pedido (por chat o Mini App), el cliente solo puede consultar y seleccionar categorías, productos activos y zonas pertenecientes al negocio específico en el que interactúa. Origen: contexto 3.3, 3.11 (DEC-E06, DEC-E07, DEC-E28, DEC-E45, DEC-E47); DEC-005.
- BR-003. Formas de pago aceptadas. El cobro del pedido se efectúa fuera del sistema. El pedido únicamente almacena la forma de pago seleccionada por el cliente entre las opciones previamente habilitadas por el negocio (SPEC-002). Origen: contexto 3.11 (DEC-E08, DEC-E51); DEC-002.
- BR-004. Detección de duplicados. Se considera un pedido potencialmente duplicado cuando un mismo cliente registra una orden con los mismos productos, cantidades, barrio y dirección en un mismo negocio en un intervalo menor o igual a 5 minutos desde un pedido previo, exigiendo confirmación explícita. Origen: contexto 3.7, 3.11 (DEC-E10, DEC-E50); DEC-001.
- BR-005. Transiciones permitidas del estado del pedido en esta SPEC.
  - Recibido → En preparación (provocado por Admin/Empleado).
  - Recibido → Rechazado (provocado por Admin/Empleado, estado final).
  - Recibido / En preparación / Listo para recoger → Cancelado (provocado por Cliente o Admin/Empleado, estado final).
  - El rol Domiciliario no tiene permiso para confirmar, rechazar o cancelar pedidos. Origen: contexto 3.8, 3.11 (DEC-E21, DEC-E22, DEC-E69); DEC-009.
- BR-006. Protección de datos de contacto. Ningún mensaje de notificación pública o grupal expone el número de teléfono, dirección exacta o nombre del cliente a usuarios no autorizados de acuerdo con la sección 3.3 y la regla crítica 7. Origen: contexto 3.3 y Regla Crítica 7.
- BR-007. Valor mínimo de compra. El negocio establece un valor mínimo de compra en productos ($0 = sin mínimo). El pedido no puede ser enviado si la suma de los productos es inferior a dicho monto. La tarifa de domicilio se calcula aparte y no suma para el monto mínimo. Origen: contexto 3.11 (DEC-E53); DEC-004.
- BR-008. Revalidación de catálogo al enviar. Al confirmar el envío del pedido, el sistema verifica que los productos sigan en estado activo. Si un producto cambió a agotado o desactivado, la orden no se crea en «recibido» y se notifica al cliente para que modifique el carrito. Origen: contexto 3.11 (DEC-E46, DEC-E52); DEC-003.
- BR-009. Requisitos de la autorización de tratamiento de datos. El texto de autorización debe estar disponible para lectura completa previa mediante la opción «Leer autorización» (en chat o Mini App) e incluir la declaración explícita de mayoría de edad (18 años). Quien no acepte explícitamente no puede registrarse como cliente ni hacer pedidos. Origen: contexto 3.11 (DEC-E36, DEC-E77, DEC-E81); DEC-010.
- BR-010. Consulta manual de estado del pedido. El comando «ver estado» únicamente responde con el detalle del pedido si la configuración del negocio tiene activa la consulta manual de estado. Los mensajes automáticos de notificación por cambios de estado se envían de forma independiente. Origen: contexto 3.11 (DEC-E68); DEC-008.
- BR-011. Reserva de inventario: un pedido enviado aparta sus unidades; mientras no se entregue, esas unidades no se pueden vender a otro cliente. Origen: DEC-E123, DEC-E124.

### 8. Flujo principal
1. La persona ingresa al bot mediante el enlace o código QR exclusivo para clientes del negocio (DEC-E42).
2. El sistema verifica si la persona ya aceptó los términos en este negocio. Si no lo ha hecho, le presenta la opción de seleccionar «Leer autorización» (para consultar el texto legal completo en el bot o la Mini App) y el botón de aceptación que declara «soy mayor de 18 años» (DEC-E36, DEC-E77, DEC-E81).
3. Al aceptar, el sistema solicita compartir el contacto exclusivamente con el botón nativo de Telegram (DEC-E20). La persona presiona el botón y el sistema la registra como cliente del negocio.
4. El sistema valida el estado de la suscripción del negocio (DEC-E26) y su horario de atención (DEC-E41). Al estar al día y abierto, presenta el catálogo activo por categorías para navegarlo por chat o Mini App (DEC-E45, DEC-E47).
5. El cliente selecciona los productos y cantidades.
6. El cliente selecciona el barrio de entrega de la lista de zonas de cobertura (DEC-E07). El sistema asigna la tarifa de domicilio correspondiente.
7. El cliente ingresa la dirección escrita con observaciones de referencia y envía obligatoriamente el pin de ubicación nativo de Telegram como punto de entrega (DEC-E74).
8. El cliente selecciona la forma de pago entre las configuradas por el negocio (DEC-E51).
9. El sistema verifica que la suma de los productos alcance o supere el valor mínimo de compra configurado por el negocio (DEC-E53).
10. El sistema calcula el total (productos + tarifa de domicilio) y presenta el resumen pidiendo confirmación (DEC-E06, DEC-E07).
11. El cliente confirma el envío del pedido.
12. El sistema revalida la disponibilidad activa de los productos (DEC-E52) y verifica que no sea un pedido duplicado registrado dentro de los últimos 5 minutos (DEC-E50).
13. El sistema guarda el pedido en estado «recibido» vinculando las coordenadas del pin de ubicación de Telegram como punto de entrega, registra fecha, hora y cliente como responsable, y notifica al administrador y empleados del negocio (DEC-E21, DEC-E25, DEC-E74).
14. Un empleado o administrador consulta el pedido en estado «recibido» y elige la opción de confirmar.
15. El sistema pide confirmación de la operación (contexto 3.7). El usuario confirma.
16. El sistema actualiza atómicamente el estado a «en preparación», guarda fecha, hora y responsable, y notifica automáticamente al cliente confirmando la orden y el total a pagar (DEC-E17, DEC-E21, DEC-E22).

### 9. Flujos alternativos y de excepción
- A1. Reintento de registro de cliente ya vinculado:
  1. En el paso 2 del flujo principal, el sistema detecta que el cliente ya aceptó la autorización y compartió su contacto en este negocio previamente.
  2. El sistema omite la solicitud de privacidad y pasa directamente a verificar suscripción y horario (paso 4).
- A2. Cliente rechaza pedido potencialmente duplicado:
  1. En el paso 12 del flujo principal, el sistema detecta un pedido con los mismos productos, cantidades y dirección en los últimos 5 minutos (DEC-E50).
  2. El sistema muestra la advertencia y solicita confirmar si desea realizar un nuevo pedido o cancelar.
  3. El cliente selecciona cancelar la operación.
  4. El sistema descarta la orden en borrador sin guardar nada y notifica al cliente.
- A3. Cliente confirma pedido potencialmente duplicado:
  1. En el paso 2 de A2, el cliente confirma repetidamente el registro del pedido.
  2. El sistema continúa en el paso 13 del flujo principal guardando el pedido como una orden independiente.
- A4. Rechazo del pedido por el negocio:
  1. En el paso 14 del flujo principal, el empleado o administrador selecciona la opción de rechazar el pedido.
  2. El sistema solicita confirmación del rechazo.
  3. El usuario confirma.
  4. El sistema cambia el estado a «rechazado» (estado final), guarda fecha, hora y responsable, y notifica al cliente el rechazo (DEC-E17, DEC-E22).
- A5. Cancelación del pedido por el cliente antes del estado «recogido»:
  1. En cualquier momento mientras el pedido esté en estado «recibido», «en preparación» o «listo para recoger», el cliente solicita cancelar su pedido.
  2. El sistema solicita confirmación explícita.
  3. El cliente confirma.
  4. El sistema actualiza el estado a «cancelado» (estado final), guarda fecha, hora y el cliente como responsable, y notifica al personal del negocio (DEC-E13, DEC-E25, DEC-E69).
- A6. Cancelación del pedido por el negocio antes del estado «recogido»:
  1. Mientras el pedido está en estado «recibido», «en preparación» o «listo para recoger», el administrador o empleado selecciona cancelar el pedido.
  2. El sistema solicita confirmación explícita.
  3. El usuario confirma.
  4. El sistema actualiza el estado a «cancelado» (estado final), guarda fecha, hora y responsable, y notifica al cliente (DEC-E13, DEC-E17, DEC-E69).
- A7. Consulta del estado del pedido por el cliente («ver estado»):
  1. En cualquier momento, un cliente con un pedido activo envía el comando «ver estado».
  2. El sistema verifica la configuración del negocio (DEC-E68).
  3. Si la consulta manual está activa, presenta el estado actual, resumen de productos y total a pagar. Si está inhabilitada, informa al cliente que la consulta manual de pedidos está desactivada en el negocio.

- E1. Intento de enviar número por texto manual:
  1. En el paso 3 del flujo principal, la persona escribe su número de teléfono en texto.
  2. El sistema rechaza el mensaje e informa que debe presionar obligatoriamente el botón nativo de Telegram (DEC-E20).
- E2. Negocio con suscripción vencida:
  1. En el paso 4 del flujo principal, el sistema verifica que la suscripción del negocio está «vencida» (DEC-E26).
  2. El sistema bloquea el flujo y muestra un mensaje informando que el negocio no está recibiendo pedidos temporalmente.
- E3. Negocio cerrado por horario o festivo:
  1. En el paso 4 del flujo principal, el sistema verifica que la hora actual está fuera del horario comercial o en un festivo sin atención (DEC-E09, DEC-E41).
  2. El sistema rechaza la solicitud de pedido, informa el horario de atención y no permite continuar.
- E4. Barrio sin cobertura de domicilio:
  1. En el paso 6 del flujo principal, el cliente selecciona un barrio que no está en la lista de cobertura del negocio.
  2. El sistema rechaza la selección e informa que no realiza entregas en esa ubicación (DEC-E09).
- E5. Intento de cancelación en estado «recogido» o posterior:
  1. En el paso 1 de A5 o A6, el pedido ya cambió al estado «recogido», «en camino» o posterior (DEC-E69, DEC-E83).
  2. El sistema deniega la cancelación e informa que el pedido ya fue recogido o despachado y que cualquier novedad debe tratarse directamente con el negocio o con el repartidor.
- E6. Domiciliario intenta confirmar, rechazar o cancelar un pedido:
  1. Un usuario con rol Domiciliario intenta ejecutar la confirmación, rechazo o cancelación de un pedido.
  2. El sistema deniega la operación enviando un mensaje de falta de permisos (RNF-001).
- E7. Producto agotado o desactivado al enviar el pedido:
  1. En el paso 12 del flujo principal, la revalidación del sistema detecta que un producto del pedido pasó a estar agotado o desactivado (DEC-E52).
  2. El sistema detiene la creación del pedido en «recibido» e informa al cliente qué producto ya no está disponible para que lo modifique.
- E8. Pedido no alcanza el valor mínimo de compra:
  1. En el paso 9 del flujo principal, la suma de los productos no alcanza el valor mínimo de compra fijado por el negocio (DEC-E53).
  2. El sistema bloquea el avance del pedido e informa el monto mínimo requerido y el faltante en productos.
- E9. Intento de confirmar pedido sin adjuntar el pin de ubicación de Telegram:
  1. En el paso 7 del flujo principal, el cliente intenta continuar habiendo ingresado solo la dirección escrita sin adjuntar el pin de ubicación nativo de Telegram.
  2. El sistema solicita obligatoriamente el envío del pin de ubicación para completar el punto de entrega de la orden (DEC-E74).

### 10. Casos límite
- CL-001. Intento de registrar pedido en el exacto minuto de cierre del negocio: se evalúa la hora de confirmación final en el sistema; si es igual o posterior al límite de cierre, el pedido es rechazado por horario (DEC-E09, DEC-E41). Origen: contexto 3.11 (DEC-E09, DEC-E41).
- CL-002. Intento de cancelación por el cliente cuando el negocio o repartidor acaba de pasar el pedido al estado «recogido» de forma simultánea: la actualización atómica del sistema rechaza la cancelación por haber cambiado previamente de estado (DEC-E13, DEC-E69, RNF-003). Origen: contexto 3.8, 3.11 (DEC-E13, DEC-E69).
- CL-003. Cliente intenta ingresar texto manual de teléfono reiteradamente: el bot no avanza ni genera registro de cliente hasta que se presione el botón nativo de Telegram (DEC-E20). Origen: contexto 3.11 (DEC-E20).
- CL-004. Cliente registrado en el negocio A intenta hacer un pedido en el negocio B con el enlace de B: el sistema detecta que no tiene registro en B, le pide aceptar el aviso de privacidad de B (con opción de lectura completa y mayoría de edad) y compartir nuevamente su contacto para B (DEC-E29, DEC-E77, DEC-E81). Origen: contexto 3.11 (DEC-E29, DEC-E77, DEC-E81).
- CL-005. Cliente envía un pedido idéntico a los 4 minutos y 59 segundos de haber registrado el pedido anterior: el sistema lo detecta como posible duplicado y exige confirmación explícita antes de guardarlo (DEC-E50). Origen: contexto 3.11 (DEC-E50); DEC-001.
- CL-006. Cliente intenta enviar un pedido cuyo valor de productos es de $9.999 COP en un negocio con compra mínima de $10.000 COP y domicilio de $3.000 COP (total $12.999 COP): el sistema bloquea el envío indicando que el subtotal en productos no alcanza el mínimo (DEC-E53). Origen: contexto 3.11 (DEC-E53); DEC-004.
- CL-007. Cliente envía una dirección escrita válida pero se niega a enviar el pin de ubicación nativo de Telegram: el sistema no crea el pedido en estado «recibido» y permanece a la espera del pin de ubicación (DEC-E74). Origen: contexto 3.11 (DEC-E74); DEC-007.
- CL-008. Dos clientes envían al mismo tiempo pedidos por la última unidad de un producto: solo uno la aparta y el otro recibe el aviso de que no hay unidades suficientes, sin crearse su pedido. Origen: DEC-E123.

### 11. Criterios de aceptación
- AC-001. Dado que una persona no registrada accede mediante el enlace o QR de clientes del negocio, cuando inicia la interacción, entonces el sistema le presenta la opción «Leer autorización» (para visualizar el texto legal completo en el bot o Mini App) y le exige la aceptación explícita declarando «soy mayor de 18 años» antes de permitir compartir datos (RF-001, RF-002; BR-001, BR-009).
- AC-002. Dado que la persona presiona el botón de aceptar la autorización con la declaración de ser mayor de 18 años, cuando el sistema guarda el registro, entonces almacena la fecha, hora exacta y versión del texto aceptado (RF-002; BR-009).
- AC-003. Dado que la persona intenta registrar su contacto enviando un texto manual en el chat de Telegram, cuando se procesa el mensaje, entonces el sistema rechaza el texto y exige presionar el botón nativo de Telegram (RF-003).
- AC-004. Dado que la persona presiona el botón nativo de Telegram para compartir contacto, cuando el sistema lo recibe, entonces registra el número telefónico verificado y vincula a la persona como cliente exclusivo de ese negocio (RF-003; BR-001).
- AC-005. Dado que un cliente registrado en el negocio A entra por el enlace del negocio B, cuando inicia interacción en B, entonces el sistema le solicita aceptar la autorización de privacidad (con lectura completa y mayoría de edad) y compartir su contacto nuevamente para el negocio B (RF-001, RF-003; BR-001, BR-009; CL-004).
- AC-006. Dado que un cliente inicia un pedido en un negocio con suscripción vencida, cuando ingresa al flujo de compra, entonces el sistema le impide continuar e informa que el negocio no está recibiendo pedidos temporalmente (RF-006).
- AC-007. Dado que un cliente intenta hacer un pedido fuera del horario de atención o en un día festivo no laboral del negocio, cuando inicia la solicitud, entonces el sistema le informa que el negocio está cerrado, le muestra sus horarios y no permite continuar (RF-007; CL-001).
- AC-008. Dado que un cliente selecciona un barrio que no está en la lista de cobertura del negocio, cuando intenta avanzar en el pedido, entonces el sistema rechaza la solicitud e informa que no hay entregas en esa ubicación (RF-008).
- AC-009. Dado que un cliente navega por categorías de productos activos y selecciona una zona con tarifa de $5.000 COP, cuando avanza al resumen, entonces el sistema calcula el valor total sumando el monto de los productos seleccionados más los $5.000 COP de domicilio (RF-004, RF-005; BR-002).
- AC-010. Dado que un cliente completa la selección de productos, barrio, dirección escrita, pin de ubicación nativo de Telegram y forma de pago configurada por el negocio, cuando presiona enviar pedido, entonces el sistema le muestra el resumen total y le exige confirmación antes de formalizar la solicitud (RF-004; BR-003).
- AC-011. Dado que el cliente confirma el resumen de su pedido y cumple todas las validaciones, cuando el sistema lo procesa, entonces crea el pedido en estado «recibido» vinculando las coordenadas del pin de ubicación como punto de entrega, registra fecha, hora y cliente como responsable, y notifica al administrador y a los empleados del negocio (RF-010, RF-018).
- AC-012. Dado un cliente que envía un pedido idéntico al anterior en el mismo negocio en un lapso menor o igual a 5 minutos, cuando el sistema procesa la orden, entonces detiene el registro y muestra un aviso de posible duplicidad exigiendo confirmación (RF-009; BR-004; CL-005).
- AC-013. Dado un aviso de posible duplicado por ventana de 5 minutos, cuando el cliente elige cancelar la orden, entonces el sistema descarta la nueva solicitud sin alterar los pedidos ya registrados (RF-009; BR-004).
- AC-014. Dado un pedido en estado «recibido», cuando el administrador o empleado selecciona confirmar el pedido y responde afirmativamente a la confirmación previa, entonces el sistema cambia el estado a «en preparación», guarda fecha, hora y responsable, y notifica al cliente con el total a pagar (RF-011; BR-005).
- AC-015. Dado un pedido en estado «recibido», cuando el administrador o empleado selecciona rechazar el pedido y confirma la acción, entonces el sistema cambia el estado a «rechazado», guarda fecha, hora y responsable, y notifica al cliente el rechazo (RF-012; BR-005).
- AC-016. Dado un usuario con rol Domiciliario, cuando intenta confirmar, rechazar o cancelar un pedido, entonces el sistema deniega la acción por falta de permisos (RNF-001; BR-005).
- AC-017. Dado un pedido en estado «recibido», «en preparación» o «listo para recoger», cuando el cliente o un empleado/administrador solicita cancelar y confirma la acción antes de que pase al estado «recogido», entonces el sistema cambia el estado a «cancelado», registra fecha, hora y responsable, y notifica a la otra parte (RF-013, RF-014; BR-005).
- AC-018. Dado un pedido que pasó al estado «recogido» o «en camino», cuando el cliente, administrador o empleado intenta cancelarlo, entonces el sistema deniega la acción e informa que debe tratarse directamente como novedad o entregarse normalmente (RF-015; BR-005; CL-002).
- AC-019. Dado un cliente que envía un pedido cuyos productos seleccionados cambiaron a agotado o desactivado durante el armado, cuando confirma el envío, entonces el sistema detiene el registro en «recibido» y notifica al cliente para que modifique el carrito (RF-016; BR-008).
- AC-020. Dado un cliente en un negocio con valor mínimo de compra de $10.000 COP, cuando intenta enviar un pedido cuyos productos suman $9.999 COP, entonces el sistema bloquea el envío e informa que no se alcanza la compra mínima (RF-017; BR-007; CL-006).
- AC-021. Dado un cliente en el proceso de armado del pedido, cuando intenta enviar la solicitud sin adjuntar el pin de ubicación de Telegram, entonces el sistema detiene el registro e informa que el pin de ubicación es obligatorio (RF-018; CL-007).
- AC-022. Dado un cliente con un pedido activo en un negocio que tiene habilitada la consulta de estado, cuando envía el comando «ver estado», entonces el sistema responde mostrando el estado actual y resumen de la orden (RF-019; BR-010).
- AC-023. Dado un cliente con un pedido activo en un negocio que tiene inhabilitada la consulta de estado, cuando envía el comando «ver estado», entonces el sistema responde informando que la consulta manual de pedidos no está activa en este establecimiento (RF-019; BR-010).
- AC-024. Dado un pedido del negocio N1, cuando el sistema envía cualquier notificación de ese pedido a un usuario distinto del cliente y del domiciliario asignado (administrador, empleados u otro), entonces el mensaje no contiene el teléfono, la dirección exacta ni el nombre del cliente.
- AC-025. Dado un cliente con dos pedidos activos en el negocio N1 que tiene habilitada la consulta, cuando envía «ver estado», entonces el sistema lista los dos pedidos con el estado de cada uno.
- AC-026. Dado un cliente que envía un pedido idéntico a los 5 minutos y 1 segundo del anterior, cuando el sistema lo procesa, entonces no lo marca como posible duplicado y lo registra.
- AC-027. Dado un negocio con valor mínimo de $10.000 COP, cuando el cliente envía un pedido cuyos productos suman exactamente $10.000 COP, entonces el sistema permite el envío.
- AC-028. Dado un negocio que abre a las 08:00, cuando un cliente inicia un pedido a las 07:59, entonces el sistema le informa que está cerrado; cuando lo inicia a las 08:00, entonces le permite continuar.
- AC-029. Dada «Arepa» con 3 disponibles, cuando el cliente C1 envía y confirma un pedido de 2, entonces el pedido se crea y «Arepa» queda con 1 disponible y 2 apartadas.
- AC-030. Dada «Arepa» con 1 disponible, cuando el cliente C1 envía un pedido de 2, entonces el sistema no crea el pedido e informa que solo queda 1.
- AC-031. Dado un pedido con 2 «Arepa» apartadas, cuando el negocio lo rechaza o el pedido se cancela, entonces las 2 unidades vuelven a disponibles.

### 12. Dependencias
- SPEC-001 (Gestión de negocios, suscripción de plataforma y términos legales): provee el estado de suscripción del negocio (DEC-E26) y las políticas generales de datos (DEC-E36, DEC-E37).
- SPEC-002 (Configuración del negocio): provee las formas de pago aceptadas (DEC-E51), el valor mínimo de compra (DEC-E53), la lista de barrios con tarifa de domicilio, la opción de activar/desactivar la consulta manual de estado («ver estado», DEC-E68) y el horario de atención por día/festivo (DEC-E07, DEC-E09, DEC-E41).
- SPEC-003 (Gestión de catálogo de productos): provee las categorías, productos activos, precios y estado agotado/desactivado (DEC-E06, DEC-E27, DEC-E28, DEC-E45, DEC-E46).

### 13. Restricciones
- Proyecto individual, guiado por especificaciones (SDD): comprensión del problema, especificación funcional, especificación técnica, planificación, desarrollo guiado por especificaciones, pruebas y validación, documentación y demostración. Sección 4.
- Se reutilizan los agentes de IA del primer proyecto, con evidencia de su uso: agente, tarea, instrucciones o contexto, resultado y validación de la estudiante. Sección 4.
- La solución funciona de manera independiente. Las integraciones con otros aplicativos son complementarias, nunca condición para operar. Sección 4.
- Entregables: especificación funcional y criterios de aceptación; especificación técnica y arquitectura; modelo de datos y componentes; evidencias de uso de los agentes; código fuente organizado y ejecutable; plan y evidencias de pruebas funcionales; manual breve de uso y documentación técnica; demostración de los flujos principales. Sección 4.
- Criterios de valoración: calidad, claridad y trazabilidad de las especificaciones; correspondencia entre requisitos, implementación y criterios de aceptación; funcionamiento de los procesos principales y reglas de negocio; calidad técnica y mantenibilidad; uso crítico, documentado y verificable de los agentes; pruebas, documentación y demostración. Sección 4.
- Plazo: sin fecha exacta; todo lo especificado debe quedar construido (DEC-E80). Sección 4.
- Despliegue público obligatorio, en el plan gratuito de Vercel (DEC-E78). Sección 4.
- El enunciado exige protección de datos personales y acceso únicamente a la información autorizada (3.3). Sección 6.
- Colombia: artículo 15 de la Constitución (habeas data), Ley 1581 de 2012 y Decreto 1377 de 2013, compilado en el Decreto 1074 de 2015 (autorización previa, expresa e informada; aviso de privacidad; política de tratamiento; derechos de los titulares; transmisión y transferencia de datos). Autoridad: Superintendencia de Industria y Comercio. Sección 6.
- Referencia internacional de buenas prácticas: principios del Reglamento General de Protección de Datos de la Unión Europea (minimización, limitación de finalidad y de plazo de conservación, transparencia). Sección 6.

### 14. Fuera de alcance
- No es una central de repartidores. Sección 5.
- No es un marketplace. Sección 5.
- No cobra comisión por pedido ni por entrega. Sección 5.
- No depende de otro aplicativo para su funcionamiento básico. Sección 5.
- Registro de pedidos a domicilio o presenciales ingresados por el negocio / canal externo (especificado en SPEC-009 / HU-40).
- Trámite de peticiones de actualización, rectificación o supresión de datos de clientes (especificado en SPEC-008 / HU-48, HU-49).
- Administración del catálogo de productos (especificado en SPEC-003 / HU-10).
- Asignación de domiciliarios, registro del estado recogido y seguimiento en camino / entregado (especificado en SPEC-005 / EPIC-003).
- Integración con pasarelas de pago electrónico en línea (el cobro ocurre fuera del sistema).
- [Estructura de arreglos o colecciones para almacenamiento de pedidos y coordenadas de ubicación]: tema para arquitectura. Origen: HU-12, HU-42.

### 15. Preguntas abiertas
- OPEN-Q-001: Respondida (DEC-001).
- OPEN-Q-002: Respondida (DEC-002).
- OPEN-Q-003: Respondida (DEC-003).
- OPEN-Q-004: Respondida (DEC-004).

### 16. Trazabilidad
- HU-011: RF-001, RF-002, RF-003; BR-001, BR-009; AC-001, AC-002, AC-003, AC-004, AC-005; CL-003, CL-004.
- HU-012: RF-004, RF-005, RF-010, RF-016, RF-017, RF-018; BR-002, BR-003, BR-007, BR-008; AC-009, AC-010, AC-011, AC-019, AC-020, AC-021; CL-006, CL-007.
- HU-013: RF-007, RF-008; AC-007, AC-008; CL-001.
- HU-014: RF-009; BR-004; AC-012, AC-013; CL-005.
- HU-015: RF-006; AC-006.
- HU-016: RF-011, RF-012; BR-005; AC-014, AC-015, AC-016.
- HU-017: RF-013, RF-015; BR-005; AC-017, AC-018; CL-002.
- HU-018: RF-014, RF-015; BR-005; AC-017, AC-018; CL-002.
- HU-41: RF-019; BR-010; AC-022, AC-023.
- HU-42: RF-004, RF-010, RF-018; AC-010, AC-011, AC-021; CL-007.
- RF-001: Origen: contexto 3.11 (DEC-E05, DEC-E42); verificado por AC-001, AC-005.
- RF-002: Origen: contexto 3.11 (DEC-E36, DEC-E37, DEC-E77, DEC-E81); DEC-010; verificado por AC-001, AC-002, AC-005.
- RF-003: Origen: contexto 3.11 (DEC-E20, DEC-E29); verificado por AC-003, AC-004, AC-005.
- RF-004: Origen: contexto 3.7, 3.11 (DEC-E06, DEC-E07, DEC-E08, DEC-E45, DEC-E47, DEC-E51, DEC-E74); DEC-002, DEC-005, DEC-007; verificado por AC-009, AC-010.
- RF-005: Origen: contexto 3.5, 3.11 (DEC-E06); verificado por AC-009.
- RF-006: Origen: contexto 3.11 (DEC-E26); verificado por AC-006.
- RF-007: Origen: contexto 3.11 (DEC-E09, DEC-E41); verificado por AC-007.
- RF-008: Origen: contexto 3.5, 3.11 (DEC-E09); verificado por AC-008.
- RF-009: Origen: contexto 3.7, 3.11 (DEC-E10, DEC-E50); DEC-001; verificado por AC-012, AC-013.
- RF-010: Origen: contexto 3.8, 3.11 (DEC-E21, DEC-E25, DEC-E74); verificado por AC-011.
- RF-011: Origen: contexto 3.2, 3.8, 3.11 (DEC-E21, DEC-E22, DEC-E25); verificado por AC-014.
- RF-012: Origen: contexto 3.2, 3.8, 3.11 (DEC-E21, DEC-E22, DEC-E25); verificado por AC-015.
- RF-013: Origen: contexto 3.8, 3.11 (DEC-E13, DEC-E21, DEC-E25, DEC-E69); DEC-009; verificado por AC-017.
- RF-014: Origen: contexto 3.8, 3.11 (DEC-E13, DEC-E21, DEC-E25, DEC-E69); DEC-009; verificado por AC-017.
- RF-015: Origen: contexto 3.8, 3.11 (DEC-E13, DEC-E22, DEC-E69, DEC-E83); DEC-009; verificado por AC-018.
- RF-016: Origen: contexto 3.11 (DEC-E46, DEC-E52); DEC-003; verificado por AC-019.
- RF-017: Origen: contexto 3.11 (DEC-E53); DEC-004; verificado por AC-020.
- RF-018: Origen: contexto 3.11 (DEC-E74); DEC-007; verificado por AC-011, AC-021.
- RF-019: Origen: contexto 3.11 (DEC-E68); DEC-008; verificado por AC-022, AC-023.
- RNF-001: Origen: contexto 3.2; verificado con pruebas de penetración de roles y AC-016.
- RNF-002: Origen: contexto 3.3; verificado con pruebas automatizadas de aislamiento de datos entre negocios.
- RNF-003: Origen: contexto 3.8; verificado con pruebas de carga y concurrencia simultánea sobre el mismo pedido.
- RNF-004: Origen: contexto 3.8; verificado con auditoría de registros tras la ejecución de flujos de pedido.
- BR-001: Origen: contexto 3.11 (DEC-E29); verificado por AC-001, AC-004, AC-005.
- BR-002: Origen: contexto 3.3, 3.11 (DEC-E06, DEC-E07, DEC-E28, DEC-E45, DEC-E47); DEC-005; verificado por AC-009.
- BR-003: Origen: contexto 3.11 (DEC-E08, DEC-E51); DEC-002; verificado por AC-010.
- BR-004: Origen: contexto 3.7, 3.11 (DEC-E10, DEC-E50); DEC-001; verificado por AC-012, AC-013.
- BR-005: Origen: contexto 3.8, 3.11 (DEC-E21, DEC-E22, DEC-E69); DEC-009; verificado por AC-014, AC-015, AC-016, AC-017, AC-018.
- BR-006: Origen: contexto 3.3 y Regla Crítica 7; verificado con inspección de plantillas de notificación.
- BR-007: Origen: contexto 3.11 (DEC-E53); DEC-004; verificado por AC-020.
- BR-008: Origen: contexto 3.11 (DEC-E46, DEC-E52); DEC-003; verificado por AC-019.
- BR-009: Origen: contexto 3.11 (DEC-E36, DEC-E77, DEC-E81); DEC-010; verificado por AC-001, AC-002, AC-005.
- BR-010: Origen: contexto 3.11 (DEC-E68); DEC-008; verificado por AC-022, AC-023.
- CL-001: Origen: contexto 3.11 (DEC-E09, DEC-E41); verificado por AC-007.
- CL-002: Origen: contexto 3.8, 3.11 (DEC-E13, DEC-E69); DEC-009; verificado por AC-018.
- CL-003: Origen: contexto 3.11 (DEC-E20); verificado por AC-003.
- CL-004: Origen: contexto 3.11 (DEC-E29, DEC-E77, DEC-E81); DEC-010; verificado por AC-005.
- CL-005: Origen: contexto 3.11 (DEC-E50); DEC-001; verificado por AC-012.
- CL-006: Origen: contexto 3.11 (DEC-E53); DEC-004; verificado por AC-020.
- CL-007: Origen: contexto 3.11 (DEC-E74); DEC-007; verificado por AC-021.
- BR-006: Origen: contexto 3.3, regla crítica 7; verificado por AC-024.
- RF-019 y BR-010 (varios pedidos activos, DEC-E100): verificado por AC-025.
- RF-009 y BR-004 (límite de 5 minutos): verificado por AC-012, AC-026.
- RF-017 y BR-007 (valor mínimo en el límite): verificado por AC-020, AC-027.
- RF-007 (apertura): verificado por AC-028.
- RF-020, BR-011, CL-008: Origen: DEC-E123; verificado por AC-029, AC-030.
- RF-021: Origen: DEC-E124; verificado por AC-031.

### 17. Historial de cambios
- Versión 0.1: Creación inicial del borrador de la SPEC-004 a partir de las historias HU-11 a HU-18 de la EPIC-002 y decisiones del contexto.
- Versión 1.0: Incorporación de decisiones del equipo (DEC-001 a DEC-005: ventana de 5 min para duplicados, formas de pago configuradas en SPEC-002, revalidación de catálogo al enviar, valor mínimo de compra, navegación por catálogo/Mini App por categorías). Cambio de estado a Candidata.
- Versión 1.1: Corrección manual de la revisión cruzada de las SPEC (2026-11-21), aprobada por la estudiante: reemplazo de terminología técnica por «el sistema». Aprobada y congelada.
- Versión 1.2: Actualización por cambio solicitado (DEC-E66 a DEC-E89): 1) Exclusión de la toma de pedidos externos por el negocio (HU-40) a la SPEC-009 (DEC-E86); 2) Adición del pin de ubicación nativo de Telegram obligatorio como punto de entrega (HU-42, DEC-E74); 3) Adición de la consulta a demanda del estado por el comando «ver estado» según configuración del negocio (HU-41, DEC-E68); 4) Restricción de cancelaciones únicamente antes del estado «recogido» (HU-17, HU-18, DEC-E69); 5) Inclusión de la opción de lectura completa de la autorización de datos y declaración de mayoría de edad (DEC-E77, DEC-E81). Cambio a estado Candidata.
- Versión 1.2 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.3: correcciones de la revisión S1 (2026-11-27), aplicadas por el asistente Claude Code sin modelo con las decisiones de Camila; pendiente de su aprobación: AC de BR-006 para notificaciones sin datos del cliente (H-001, bloqueante); «ver estado» con varios pedidos (DEC-E100, H-003); barrio en RF-009 (H-004); límites de duplicado, valor mínimo y apertura (H-005 a H-007). El pin pasa al incremento 1 del MVP (DEC-E101, H-002).
- Versión 1.3 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.4: cambio pedido por Camila (2026-11-28), aplicado por el asistente Claude Code sin modelo; pendiente de su aprobación: inventario por producto (DEC-E123, DEC-E124).

## Verificación
- Completitud: cumple. Se abordaron todos los requerimientos y decisiones solicitadas por el equipo sin dejar vacíos funcionales ni términos ambiguos.
- Consistencia interna: cumple. Todos los RF, BR, flujos, casos límite y AC están alineados con las reglas del ciclo de vida del pedido, pin de ubicación, autorización previa y cancelaciones permitidas hasta antes de «recogido».
- Consistencia con el contexto: cumple. Se verificaron todas las decisiones aplicables (DEC-E05 a DEC-E89) y las reglas críticas del proyecto (autorización del backend, aislamiento por negocio, confirmación de operaciones e inviolabilidad de datos sensibles).
- No ambigüedad: cumple. Se eliminaron términos técnicos de infraestructura/proveedores y se fijaron reglas numéricas y de estado explícitas.
- Verificabilidad: cumple. Todos los RF, BR y CL disponen de sus respectivos AC en formato Dado/Cuando/Entonces o método de verificación formal RNF.
- Cobertura de actores: cumple. Se definieron HUs explícitas para Persona que desea realizar un pedido, Cliente, Administrador y Empleado/Vendedor, y se incluyeron las denegaciones correspondientes para el rol Domiciliario.
- Cobertura de AC: cumple. Todos los RF y BR cuentan con al menos un AC que los valida en la matriz de trazabilidad.
- Trazabilidad: cumple. La matriz de la sección 16 mapea en su totalidad HU, RF, RNF, BR y CL con sus orígenes y criterios de verificación.
- No invención: cumple. No se inventaron reglas ni parámetros fuera de lo indicado en el contexto del producto y decisiones del equipo.
- Delimitación: cumple. No se incluyeron decisiones de tecnología ni arquitectura, y el único tema pendiente de diseño técnico quedó adecuadamente registrado en la sección 14.

## Siguiente paso
La SPEC-004 versión 1.3 quedó aprobada y congelada.
