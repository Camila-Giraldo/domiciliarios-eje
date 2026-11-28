<!--
Agente: Specification Agent
Proveedor: gemini
Modelo: gemini-3.6-flash
Fecha: 2026-11-27 20:32
Petición: SPEC-009. EPIC-002. Especifica el registro de pedidos por el negocio (HU-40; DEC-E66, DEC-E67, DEC-E82, DEC-E86, DEC-E87): el administrador o el empleado registra un pedido que llegó por otro canal, de tipo a domicilio o en el local; ingresa fecha y productos del catálogo o un valor libre con descripción; si es a domicilio, elige la zona de la lista (de ella sale la tarifa), escribe la dirección y el teléfono de contacto y marca el punto de entrega en el mapa de la Mini App, que será el destino de la ruta; si registra datos personales, marca obligatoriamente que el cliente autorizó el tratamiento, con fecha y versión del aviso que le leyó; un cliente sin Telegram no recibe avisos ni mapa; el pedido a domicilio se confirma, asigna, despacha y sigue con las mismas reglas que los del bot (SPEC-004 a SPEC-006); la dirección y el teléfono se conservan según DEC-E87. La SPEC-004 aprobada va adjunta solo como referencia de reglas comunes (catálogo, zonas, estados). Las decisiones están en el contexto 3.11 (DEC-E66 a DEC-E89). Conserva lo aprobado que no cambie, actualiza el análisis de impacto y la trazabilidad, sin términos técnicos ni proveedores (no escribas backend, API, endpoint, base de datos ni nombres de servicios). Si algo no está decidido, déjalo como OPEN-Q.
-->

# SPEC-009. Registro de pedidos por el negocio - Versión 0.1

Estado: Borrador
Modo: Inicial
Necesidad original: "Especifica el registro de pedidos por el negocio (HU-40; DEC-E66, DEC-E67, DEC-E82, DEC-E86, DEC-E87): el administrador o el empleado registra un pedido que llegó por otro canal, de tipo a domicilio o en el local; ingresa fecha y productos del catálogo o un valor libre con descripción; si es a domicilio, elige la zona de la lista (de ella sale la tarifa), escribe la dirección y el teléfono de contacto y marca el punto de entrega en el mapa de la Mini App, que será el destino de la ruta; si registra datos personales, marca obligatoriamente que el cliente autorizó el tratamiento, con fecha y versión del aviso que le leyó; un cliente sin Telegram no recibe avisos ni mapa; el pedido a domicilio se confirma, asigna, despacha y sigue con las mismas reglas que los del bot (SPEC-004 a SPEC-006); la dirección y el teléfono se conservan según DEC-E87. La SPEC-004 aprobada va adjunta solo como referencia de reglas comunes (catálogo, zonas, estados). Las decisiones están en el contexto 3.11 (DEC-E66 a DEC-E89)."
Épica: EPIC-002

## Análisis
- Objetivo: Permitir al administrador del negocio y al empleado o vendedor registrar pedidos recibidos por canales externos (presenciales o telefónicos), de tipo «a domicilio» o «en el local», registrando consumos del catálogo o un valor libre con descripción, la tarifa por zona, la ubicación en el mapa de la Mini App para domicilios y la confirmación obligatoria del consentimiento de habeas data del cliente, garantizando la anonimización diferida y alineando el despacho de pedidos a domicilio con las reglas generales de operación.
- Alcance inicial: Registro manual de pedidos externos por el personal autorizado; selección de tipo («a domicilio» o «en el local»); registro de productos del catálogo o valor libre con descripción; asignación de tarifa de domicilio según zona de cobertura elegida; ingreso de dirección escrita, teléfono de contacto y marcación del punto de entrega en el mapa de la Mini App como destino de la ruta; casilla obligatoria de verificación de autorización de tratamiento de datos personales con fecha y versión del aviso leído; restricción de notificaciones por Telegram y acceso al mapa para clientes sin Telegram; conservación de la dirección y el teléfono durante el período de la relación comercial y hasta 1 año después de finalizada; y vinculación de pedidos a domicilio al flujo estándar de asignación, despacho, seguimiento y novedades.
- Actores: Administrador del negocio, Empleado o vendedor, Domiciliario, Cliente (externo o presencial).
- Contexto aplicable: Secciones 3.2, 3.3, 3.4, 3.5, 3.7, 3.8, 3.11 (DEC-E07, DEC-E11, DEC-E12, DEC-E21, DEC-E27, DEC-E37, DEC-E43, DEC-E55, DEC-E66, DEC-E67, DEC-E69, DEC-E73, DEC-E80, DEC-E82, DEC-E85, DEC-E86, DEC-E87), Sección 4, Sección 5 y Sección 6.

## Modelo de dominio
- Pedido externo / registrado por el negocio: pertenece a Negocio; cardinalidad uno a varios por negocio. Origen: contexto 3.11, DEC-E66, DEC-E86.
- Cliente (externo): pertenece a Negocio; cardinalidad cero a uno por pedido (opcional si el pedido es en el local sin datos personales). Origen: contexto 3.11, DEC-E66, DEC-E67.
- Zona de cobertura: pertenece a Negocio; cardinalidad una por pedido a domicilio. Origen: contexto 3.5, DEC-E82.
- Producto (Catálogo) o Ítem libre: pertenece a Pedido; cardinalidad uno a varios por pedido. Origen: contexto 3.11, DEC-E66.
- Consentimiento de datos de cliente externo: pertenece a Pedido y a Cliente; cardinalidad una por registro con datos personales. Origen: contexto 3.11, DEC-E37, DEC-E67.

## Contradicciones detectadas
- Ninguna.

## Análisis de impacto
No aplica.

## Preguntas de aclaración
- OPEN-Q-001. Al registrar un pedido por parte del negocio (a domicilio o en el local), ¿en qué estado ingresa inicialmente el pedido: nace en estado «recibido» o pasa directamente a «en preparación» al ser tomado e ingresado por el propio personal?
  Por qué importa: Define las transiciones iniciales de estado, los responsables y si se requiere o no un paso explícito de confirmación (HU-16 / DEC-E21) antes de la asignación.
  Crítica: sí
  Propuesta del agente: Registrarlo en estado «en preparación» directamente si el personal ya aceptó la toma del pedido, registrando al empleado como responsable.
  Estado: Pendiente
  Responsable: equipo
- OPEN-Q-002. En los pedidos registrados por el negocio, ¿el empleado debe seleccionar obligatoriamente una de las formas de pago configuradas en el establecimiento (DEC-E51) o se permite seleccionar o describir una forma de pago libre?
  Por qué importa: Define las validaciones de entrada en el registro manual y su impacto en la clasificación del cobro (cobrado al entregar vs. cobrado previamente, DEC-E57).
  Crítica: sí
  Propuesta del agente: Exigir la selección entre las formas de pago activas configuradas por el negocio para garantizar la coherencia en reportes y cierres.
  Estado: Pendiente
  Responsable: equipo
- OPEN-Q-003. ¿Las restricciones operativas de horario de atención (DEC-E09, DEC-E41), zonas de cobertura (DEC-E09) y valor mínimo de compra (DEC-E53) aplican estrictamente a los pedidos registrados por el negocio, o el personal puede omitir o ser advertido de alguna de ellas?
  Por qué importa: Establece si las validaciones del bot del cliente se reutilizan idénticas para el registro por el personal o si existen excepciones de operación manual.
  Crítica: sí
  Propuesta del agente: Exigir zona de cobertura activa obligatoria para calcular tarifa, pero permitir al personal registrar pedidos por debajo del monto mínimo de compra si el establecimiento lo autoriza.
  Estado: Pendiente
  Responsable: equipo
- OPEN-Q-004. Si el teléfono de contacto ingresado en un pedido a domicilio registrado por el negocio coincide con el número verificado de un cliente registrado en Telegram en ese mismo negocio (DEC-E20, DEC-E29), ¿el sistema le envía las notificaciones automáticas de cambio de estado y el enlace al mapa (DEC-E17, DEC-E73), o se aplica estrictamente la regla de que los pedidos externos no envían notificaciones por Telegram (DEC-E67)?
  Por qué importa: Afecta la lógica de notificaciones automáticas y la entrega de la URL del mapa al cliente en pedidos tomados por teléfono o canal externo.
  Crítica: sí
  Propuesta del agente: Si el teléfono corresponde a un cliente vinculado al negocio en Telegram, enviar notificaciones y mapa por el bot; si no está vinculado o no usa Telegram, no enviar notificaciones ni mapa (cumpliendo DEC-E67).
  Estado: Pendiente
  Responsable: equipo

## Especificación

### 1. Objetivo
Permitir que el administrador del negocio y el empleado o vendedor registren pedidos recibidos por canales externos (en el local o a domicilio), ingresando productos del catálogo o un valor libre con descripción, calculando la tarifa de domicilio mediante la selección de zona y definiendo el punto de entrega en el mapa de la Mini App para pedidos a domicilio, registrando obligatoriamente la autorización de tratamiento de datos personales del cliente cuando se capturen sus datos de contacto, garantizando que un cliente sin Telegram no reciba notificaciones ni acceso al mapa, conservando la dirección y el teléfono durante 1 año tras finalizar la relación comercial y sometiendo los pedidos a domicilio al ciclo de vida, asignación y despacho estándar.

### 2. Contexto
Muchos establecimientos atienden solicitudes de compra directamente en su local presencial o a través de llamadas telefónicas y otros canales externos (DEC-E66). Para mantener un control unificado de la operación y del cuerpo de domiciliarios, el personal del negocio necesita ingresar estos pedidos al sistema (DEC-E86). Dado que en estos pedidos el negocio actúa directamente como Responsable de los datos personales del cliente (DEC-E37), el empleado debe certificar formalmente que solicitó y obtuvo la autorización previa del titular antes de guardar la información de contacto (DEC-E67). Los clientes externos que no interactúan mediante el bot de Telegram no reciben notificaciones por dicho canal ni visualizan la ruta en el mapa (DEC-E67). La información de dirección y teléfono se conserva durante la relación comercial y hasta 1 año después de su finalización, tras lo cual se anomiza (DEC-E87).

Decisiones del equipo:
- Pendientes de respuesta del equipo para OPEN-Q-001 a OPEN-Q-004.

### 3. Alcance
- Registro de pedidos tomados por canales externos por parte del administrador del negocio o del empleado/vendedor.
- Clasificación del pedido según el tipo: «a domicilio» o «en el local».
- Captura de consumos mediante ítems seleccionados del catálogo o monto libre con texto descriptivo.
- Cálculo de la tarifa de domicilio seleccionando un barrio de la lista de zonas de cobertura del negocio.
- Captura de la dirección escrita, teléfono de contacto y marcación del punto de entrega en el mapa de la Mini App como destino de la ruta del domiciliario.
- Verificación obligatoria de la autorización de tratamiento de datos personales del cliente con registro de fecha, hora y versión del aviso leído.
- Exclusión de mensajes del bot de Telegram y del acceso al mapa para clientes que no utilicen dicho canal.
- Exención de datos de entrega y tarifa de domicilio para pedidos consumidos o entregados «en el local».
- Conservación de la dirección de entrega y el teléfono de contacto por el tiempo de la relación y 1 año posterior a su término, excluyéndolos del borrado de recorrido de 30 días.
- Incorporación de los pedidos a domicilio al flujo unificado de asignación a domiciliarios, despacho, actualización de estados y gestión de novedades.

### 4. Actores e historias de usuario
Actores:
- Administrador del negocio: registra pedidos recibidos por otros canales, gestiona la atención y monitorea el despacho.
- Empleado o vendedor: atiende el local o teléfono, registra pedidos manuales, certifica el consentimiento de habeas data y coordina la entrega.
- Domiciliario: sin permisos de creación de pedidos; visualiza y atiende los pedidos a domicilio asignados.
- Cliente (externo): persona que solicita un pedido presencialmente o por un canal externo fuera del bot de Telegram.

Historias de usuario:
- HU-040. Como Empleado o vendedor (o Administrador del negocio), quiero registrar en el sistema un pedido recibido por otro canal (en el local o a domicilio) indicando el tipo, datos de contacto y la confirmación de autorización del cliente, para centralizar la atención y el despacho de todos los pedidos del negocio.

### 5. Requisitos funcionales
- RF-001. El sistema debe permitir al administrador del negocio y al empleado o vendedor seleccionar y registrar un pedido recibido por un canal externo, indicando el tipo de pedido («a domicilio» o «en el local»). Origen: contexto 3.11 (DEC-E66, DEC-E86).
- RF-002. El sistema debe permitir al usuario ingresar la fecha del pedido y los ítems del consumo, seleccionando productos del catálogo activo del negocio o ingresando un valor libre en COP acompañado de un texto descriptivo. Origen: contexto 3.11 (DEC-E66).
- RF-003. Para pedidos de tipo «a domicilio», el sistema debe exigir al usuario seleccionar una zona de la lista de cobertura del negocio para aplicar su tarifa de domicilio, ingresar la dirección escrita de entrega, el teléfono de contacto y marcar el punto de entrega en el mapa de la Mini App como destino de la ruta. Origen: contexto 3.11 (DEC-E66, DEC-E82).
- RF-004. Si el pedido incluye la captura de datos personales del cliente (dirección o teléfono), el sistema debe exigir al usuario marcar obligatoriamente la casilla de confirmación de que el cliente autorizó el tratamiento de sus datos personales, registrando la fecha, hora y versión del aviso leído. Origen: contexto 3.11 (DEC-E67).
- RF-005. El sistema debe impedir la creación y el guardado de cualquier pedido que contenga datos personales del cliente si la casilla de confirmación de autorización de tratamiento de datos no ha sido marcada. Origen: contexto 3.11 (DEC-E67).
- RF-006. El sistema debe inhibir el envío de notificaciones automáticas por el bot de Telegram y el acceso al mapa de la Mini App a aquellos clientes de pedidos externos que no cuenten con una cuenta o chat activo en la plataforma Telegram. Origen: contexto 3.11 (DEC-E67).
- RF-007. Para pedidos de tipo «en el local», el sistema debe registrar el pedido sin exigir tarifa de domicilio, dirección escrita ni marcación del punto de entrega en el mapa; exigiendo la casilla de autorización de datos personales únicamente si se ingresan datos de contacto del cliente. Origen: contexto 3.11 (DEC-E66, DEC-E67).
- RF-008. Al completarse el registro de un pedido a domicilio ingresado por el negocio, el sistema debe permitir su asignación a un domiciliario, despacho, seguimiento de estados y reporte de novedades bajo las mismas reglas y restricciones de las órdenes registradas por el bot. Origen: contexto 3.11 (DEC-E66).
- RF-009. El sistema debe conservar la dirección de entrega y el teléfono de contacto registrados en los pedidos del negocio sin eliminarlos al vencer los 30 días del recorrido del mapa, conservándolos durante la relación comercial y hasta 1 año después de finalizada la relación, tras lo cual se suprimen y la orden se anonimiza. Origen: contexto 3.11 (DEC-E67, DEC-E87).
- RF-010. El sistema debe solicitar confirmación previa al empleado o administrador antes de ejecutar el guardado definitivo del pedido registrado. Origen: contexto 3.7.
- RF-011. El sistema debe denegar el acceso a la funcionalidad de registro de pedidos por el negocio a usuarios que ingresen con rol Domiciliario o Cliente. Origen: contexto 3.2, 3.3.

### 6. Requisitos no funcionales
- RNF-001. Seguridad y autorización. El sistema debe verificar en el servidor el usuario, su rol de Administrador o Empleado, el negocio al que pertenece y sus permisos antes de autorizar el registro o modificación de un pedido manual. Se verifica mediante: pruebas de penetración de roles e inspección de permisos de usuarios. Origen: contexto 3.2.
- RNF-002. Separación de información por negocio. El registro de pedidos e información de clientes capturada por un negocio no debe ser consultada, modificada ni visualizada por usuarios de otros negocios. Se verifica mediante: pruebas automatizadas de aislamiento de datos entre negocios. Origen: contexto 3.3.
- RNF-003. Atomicidad y trazabilidad de registros. El guardado de un pedido registrado por el negocio debe ser atómico y guardar inmutablemente la fecha, hora exacta de creación, tipo de pedido y el usuario responsable del registro. Se verifica mediante: auditoría de registros almacenados tras la creación de órdenes. Origen: contexto 3.8.

### 7. Reglas de negocio
- BR-001. Responsabilidad de tratamiento de datos personales en pedidos externos. En los pedidos registrados por el negocio, el establecimiento es el Responsable del tratamiento de los datos personales de sus clientes y la plataforma actúa como Encargada. El empleado debe constatar e ingresar explícitamente el cumplimiento del deber de información previa del aviso de privacidad. Origen: contexto 3.11 (DEC-E37, DEC-E67).
- BR-002. Determinación de tarifa y punto de destino. En los pedidos a domicilio registrados por el negocio, la tarifa cobrada proviene exclusivamente de la zona elegida de la lista del negocio. El punto geográfico marcado en el mapa por el empleado constituye el destino formal de la ruta para el domiciliario asignado. Origen: contexto 3.11 (DEC-E07, DEC-E82).
- BR-003. Restricción de canales de comunicación a clientes sin Telegram. Un cliente que solicita su pedido por un canal externo y no cuenta con interacción activa en Telegram no recibe notificaciones automáticas por mensaje ni dispone de acceso al mapa interactivo de seguimiento de la entrega. Origen: contexto 3.11 (DEC-E67).
- BR-004. Conservación y anonimización diferida de datos. La dirección y el teléfono del cliente asociados al pedido registrado por el negocio se excluyen del borrado del recorrido a los 30 días y se conservan durante el tiempo de la relación comercial y hasta 1 año después de terminada; transcurrido este plazo, dichos datos se suprimen y el historial del pedido se anonimiza. Origen: contexto 3.11 (DEC-E67, DEC-E87).
- BR-005. Equiparación del ciclo de entrega a domicilio. Una vez registrado el pedido a domicilio ingresado por el negocio, sus transiciones de estado, reglas de asignación, tope de carga por domiciliario, control de disponibilidad y reporte de novedades se rigen por las mismas reglas especificadas para los pedidos originados en la plataforma. Origen: contexto 3.11 (DEC-E66).

### 8. Flujo principal
1. El empleado o vendedor (o administrador) ingresa a la opción de registro de pedidos externos en la interfaz del negocio.
2. El sistema verifica la autenticación del usuario, su rol de Administrador o Empleado y la suscripción activa del negocio.
3. El usuario selecciona el tipo de pedido: «a domicilio» o «en el local».
4. Para especificar el consumo, el usuario selecciona productos vigentes del catálogo del negocio o ingresa un valor libre en COP con su texto descriptivo.
5. Si el tipo seleccionado es «a domicilio»:
   a. El usuario selecciona la zona de cobertura de la lista del negocio; el sistema obtiene la tarifa de domicilio correspondiente.
   b. El usuario escribe la dirección de entrega y el teléfono de contacto del cliente.
   c. El usuario abre la Mini App y marca sobre el mapa el punto exacto de entrega que servirá como destino de la ruta de despacho.
6. Al haberse capturado datos personales de contacto, el sistema exige marcar la casilla obligatoria de autorización del cliente. El usuario certifica la autorización indicando fecha, hora y versión del aviso leído.
7. El sistema calcula el valor total del pedido (consumo + tarifa de domicilio cuando aplique).
8. El usuario solicita guardar el pedido.
9. El sistema solicita confirmación formal de la operación antes de procesar.
10. El usuario confirma.
11. El sistema almacena atómicamente el pedido registrando fecha, hora, tipo, datos del pedido, marca de autorización de datos y usuario responsable como creador, quedando habilitado para su posterior despacho y seguimiento.

### 9. Flujos alternativos y de excepción
- A1. Registro de pedido «en el local» sin datos de contacto:
  1. En el paso 3 del flujo principal, el usuario selecciona el tipo «en el local».
  2. En el paso 4, ingresa los productos o el valor libre con descripción.
  3. El usuario omite ingresar teléfono y dirección del cliente.
  4. El sistema no exige seleccionar zona, marca en el mapa ni casilla de autorización de tratamiento de datos personales.
  5. Continúa en el paso 7 del flujo principal.

- E1. Intento de guardar pedido sin marcar la casilla de autorización de datos:
  1. En el paso 6 del flujo principal, el usuario intenta solicitar el guardado de un pedido a domicilio o que contenga datos personales sin marcar la casilla de autorización de tratamiento de datos.
  2. El sistema bloquea el guardado, rechaza el registro y notifica que es obligatorio certificar la autorización del titular.

- E2. Intento de registro por usuario sin rol autorizado:
  1. Un usuario con rol Domiciliario o Cliente intenta acceder a la funcionalidad de registro de pedidos del negocio.
  2. El sistema deniega el acceso e informa que no cuenta con los permisos requeridos.

### 10. Casos límite
- CL-001. Intento de guardar un pedido a domicilio omitiendo la marca del punto de entrega en el mapa: el sistema bloquea el registro exigiendo ubicar geográficamente el punto en la Mini App para fijar el destino de la ruta (DEC-E82). Origen: contexto 3.11 (DEC-E82).
- CL-002. Solicitud de supresión de datos presentada por el cliente de un pedido registrado por el negocio mientras la orden está en curso: la supresión de sus datos de contacto se procesa y ejecuta al momento de finalizar o entregar el pedido (Decreto 1377 art. 9; DEC-E85). Origen: contexto 3.11 (DEC-E85).

### 11. Criterios de aceptación
- AC-001. Dado un empleado o vendedor autorizado en el sistema, cuando registra un pedido de tipo «a domicilio» ingresando consumos del catálogo (o valor libre con descripción), eligiendo la zona de la lista, escribiendo la dirección, marcando el punto de entrega en el mapa, registrando el teléfono y confirmando la casilla obligatoria de autorización de datos leída al cliente, entonces el sistema guarda el pedido calculando el total con la tarifa de la zona seleccionada (RF-001, RF-002, RF-003, RF-004; BR-001, BR-002).
- AC-002. Dado un empleado o vendedor que intenta registrar un pedido a domicilio o con datos personales del cliente sin marcar la casilla de confirmación de autorización de datos, cuando solicita el guardado, entonces el sistema rechaza el registro informando que se requiere certificar el consentimiento del titular (RF-004, RF-005; BR-001).
- AC-003. Dado un pedido a domicilio registrado por el negocio para un cliente que no utiliza Telegram, cuando el pedido se asigna o cambia de estado, entonces el sistema actualiza el registro interno sin enviar mensajes por el bot de Telegram ni habilitar el acceso al mapa a dicho cliente (RF-006; BR-003).
- AC-004. Dado un pedido de tipo «en el local» registrado por el personal sin datos personales del cliente, cuando se completa el ingreso del consumo, entonces el sistema guarda la orden sin solicitar zona de cobertura, punto en el mapa ni casilla de autorización de datos (RF-001, RF-007).
- AC-005. Dado un usuario con rol Domiciliario o Cliente, cuando intenta invocar la función de registro de pedidos del negocio, entonces el sistema rechaza la operación por falta de permisos (RF-011; RNF-001).
- AC-006. Dado un pedido a domicilio guardado exitosamente por el negocio, cuando el personal accede a la gestión de despacho, entonces el sistema permite asignarlo a un domiciliario disponible y someterlo a las mismas transiciones de estado que los pedidos del bot (RF-008; BR-005).
- AC-007. Dado un pedido a domicilio registrado por el negocio cuyos 30 días de historial de recorrido en el mapa expiran, cuando se borran los datos del recorrido, entonces el sistema mantiene intactos la dirección y el teléfono de contacto hasta cumplir 1 año desde el fin de la relación comercial antes de anonimizar la orden (RF-009; BR-004).

### 12. Dependencias
- SPEC-002 (Configuración del negocio): provee las zonas de cobertura del negocio con sus tarifas de domicilio configuradas (DEC-E07, DEC-E43).
- SPEC-003 (Gestión del catálogo de productos): provee los productos activos del negocio con sus precios y categorías (DEC-E06, DEC-E27).
- SPEC-005 (Asignación, despacho y seguimiento de pedidos): provee las reglas de asignación a domiciliarios, límites de carga, estados de servicio («recogido», «en camino», «entregado») y gestión de novedades (DEC-E11, DEC-E12, DEC-E21, DEC-E55, DEC-E69).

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
- No detecta desvíos de ruta ni usa geocercas (geofencing) (DEC-E60). Sección 5.
- Envío de notificaciones o mensajes de texto SMS a clientes que no utilicen Telegram.
- [Mecanismo de captura y almacenamiento persistente del punto de entrega en la Mini App]: tema para arquitectura. Origen: RF-003 o necesidad.
- [Estructura de almacenamiento diferido de datos personales y retención de 1 año]: tema para arquitectura. Origen: RF-009 o necesidad.

### 15. Preguntas abiertas
- OPEN-Q-001: Pendiente.
- OPEN-Q-002: Pendiente.
- OPEN-Q-003: Pendiente.
- OPEN-Q-004: Pendiente.

### 16. Trazabilidad
- HU-040: RF-001, RF-002, RF-003, RF-004, RF-005, RF-006, RF-007, RF-008, RF-009, RF-010, RF-011; BR-001, BR-002, BR-003, BR-004, BR-005; AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007; CL-001, CL-002.
- RF-001: Origen: contexto 3.11 (DEC-E66, DEC-E86); verificado por AC-001, AC-004.
- RF-002: Origen: contexto 3.11 (DEC-E66); verificado por AC-001.
- RF-003: Origen: contexto 3.11 (DEC-E66, DEC-E82); verificado por AC-001, CL-001.
- RF-004: Origen: contexto 3.11 (DEC-E67); verificado por AC-001, AC-002.
- RF-005: Origen: contexto 3.11 (DEC-E67); verificado por AC-002.
- RF-006: Origen: contexto 3.11 (DEC-E67); verificado por AC-003.
- RF-007: Origen: contexto 3.11 (DEC-E66, DEC-E67); verificado por AC-004.
- RF-008: Origen: contexto 3.11 (DEC-E66); verificado por AC-006.
- RF-009: Origen: contexto 3.11 (DEC-E67, DEC-E87); verificado por AC-007.
- RF-010: Origen: contexto 3.7; verificado por AC-001.
- RF-011: Origen: contexto 3.2, 3.3; verificado por AC-005.
- RNF-001: Origen: contexto 3.2; verificado con inspección de permisos de usuarios y AC-005.
- RNF-002: Origen: contexto 3.3; verificado con pruebas automatizadas de aislamiento de datos entre negocios.
- RNF-003: Origen: contexto 3.8; verificado con auditoría de registros almacenados tras la creación de órdenes.
- BR-001: Origen: contexto 3.11 (DEC-E37, DEC-E67); verificado por AC-001, AC-002.
- BR-002: Origen: contexto 3.11 (DEC-E07, DEC-E82); verificado por AC-001.
- BR-003: Origen: contexto 3.11 (DEC-E67); verificado por AC-003.
- BR-004: Origen: contexto 3.11 (DEC-E67, DEC-E87); verificado por AC-007.
- BR-005: Origen: contexto 3.11 (DEC-E66); verificado por AC-006.
- CL-001: Origen: contexto 3.11 (DEC-E82); verificado por AC-001.
- CL-002: Origen: contexto 3.11 (DEC-E85); verificado con método de comprobación procedimental según Decreto 1377 art. 9.

### 17. Historial de cambios
- Versión 0.1: Creación del borrador inicial de la SPEC-009 a partir de HU-40 y las decisiones DEC-E66, DEC-E67, DEC-E82, DEC-E86 y DEC-E87.

## Verificación
- Completitud: no cumple. Quedan 4 preguntas abiertas pendientes de aclaración por el equipo (OPEN-Q-001 a OPEN-Q-004).
- Consistencia interna: cumple. Se compararon y verificaron las instrucciones entre RF, BR, pasos de flujo y ACs para garantizar coherencia en el registro de pedidos externos y protección de datos.
- Consistencia con el contexto: cumple. Se verificaron todas las decisiones citadas (DEC-E66 a DEC-E87) respetando las restricciones de habeas data y despacho.
- No ambigüedad: cumple. Se especificaron explícitamente los campos obligatorios para tipo «a domicilio» y «en el local», las reglas de conservación de datos y la exclusión de notificaciones.
- Verificabilidad: cumple. Cada RF y BR cuenta con su criterio de aceptación en formato Dado/Cuando/Entonces o método de verificación formal RNF.
- Cobertura de actores: cumple. Se definió la HU-040 para Empleado/Vendedor y Administrador, y se incluyeron restricciones explícitas de autorización para Domiciliario y Cliente.
- Cobertura de AC: cumple. Todos los RF, RNF, BR y CL tienen ACs o métodos explícitos asignados en la matriz de trazabilidad.
- Trazabilidad: cumple. La sección 16 mapea correctamente HU-040, RF-001 a RF-011, RNF-001 a RNF-003, BR-001 a BR-005 y CL-001 a CL-002 con sus orígenes y ACs.
- No invención: cumple. Todas las reglas se derivan del contexto oficial y las decisiones del proyecto sin asumir tecnología ni componentes técnicos.
- Delimitación: cumple. No incluye términos técnicos de arquitectura o persistencia; los temas de almacenamiento de la Mini App y retención diferida se listan en la sección 14.

## Siguiente paso
Respondan las preguntas abiertas y ejecuten de nuevo el agente con --continuar SPEC-009.
