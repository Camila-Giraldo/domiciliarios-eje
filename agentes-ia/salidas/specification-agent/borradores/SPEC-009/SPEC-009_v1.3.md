<!--
Agente: Specification Agent
Proveedor: ninguno
Modelo: ninguno (cambio manual sin modelo)
Fecha: 2026-11-28
Petición: Inventario por producto pedido por Camila tras las pruebas: cantidad obligatoria, reserva al enviar el pedido y descuento al entregar (DEC-E122 a DEC-E127).
-->

# SPEC-009. Registro de pedidos por el negocio - Versión 1.3

Estado: Candidata
Modo: Cambio (pedido de Camila, sin modelo)
Necesidad original: "Especifica el registro de pedidos por el negocio (HU-40; DEC-E66, DEC-E67, DEC-E82, DEC-E86, DEC-E87): el administrador o el empleado registra un pedido que llegó por otro canal, de tipo a domicilio o en el local; ingresa fecha y productos del catálogo o un valor libre con descripción; si es a domicilio, elige la zona de la lista (de ella sale la tarifa), escribe la dirección y el teléfono de contacto y marca el punto de entrega en el mapa de la Mini App, que será el destino de la ruta; si registra datos personales, marca obligatoriamente que el cliente autorizó el tratamiento, con fecha y versión del aviso que le leyó; un cliente sin Telegram no recibe avisos ni mapa; el pedido a domicilio se confirma, asigna, despacha y sigue con las mismas reglas que los del bot (SPEC-004 a SPEC-006); la dirección y el teléfono se conservan según DEC-E87. La SPEC-004 aprobada va adjunta solo como referencia de reglas comunes (catálogo, zonas, estados). Las decisiones están en el contexto 3.11 (DEC-E66 a DEC-E89)."
Épica: EPIC-002

## Análisis
- Objetivo: Permitir al administrador del negocio y al empleado o vendedor registrar pedidos recibidos por canales externos (presenciales o telefónicos), de tipo «a domicilio» o «en el local», creando la orden directamente en estado «en preparación», registrando consumos del catálogo o un valor libre con descripción, seleccionando una forma de pago activa del negocio, aplicando la tarifa por zona sin restricción de horario ni monto mínimo, registrando la ubicación en el mapa de la Mini App para domicilios y la confirmación obligatoria de la autorización de tratamiento de datos personales, garantizando que clientes con cuenta registrada en Telegram reciban seguimiento mientras que clientes sin Telegram no reciban mensajes ni acceso al mapa, y conservando la dirección y teléfono durante 1 año tras finalizar la relación comercial.
- Alcance inicial: Registro manual de pedidos externos por el personal autorizado; selección de tipo («a domicilio» o «en el local»); ingreso directo al estado «en preparación» registrando al usuario como responsable; selección de productos del catálogo o valor libre con descripción; selección obligatoria de forma de pago activa; asignación de tarifa de domicilio según zona elegida omitiendo validaciones de horario y valor mínimo; captura de dirección escrita, teléfono y marcación del punto de entrega en el mapa de la Mini App como destino de la ruta; casilla obligatoria de verificación de autorización de tratamiento de datos personales; notificaciones por el bot de Telegram y acceso al mapa según coincidencia del teléfono de contacto con clientes registrados en Telegram en el negocio; conservación de dirección y teléfono por la duración de la relación comercial y hasta 1 año después de finalizada; y vinculación de pedidos a domicilio al flujo estándar de asignación, despacho, seguimiento y novedades.
- Actores: Administrador del negocio, Empleado o vendedor, Domiciliario, Cliente (externo o presencial).
- Contexto aplicable: Secciones 3.2, 3.3, 3.4, 3.5, 3.7, 3.8, 3.11 (DEC-E07, DEC-E11, DEC-E12, DEC-E21, DEC-E27, DEC-E37, DEC-E43, DEC-E51, DEC-E53, DEC-E55, DEC-E57, DEC-E66, DEC-E67, DEC-E69, DEC-E73, DEC-E80, DEC-E82, DEC-E85, DEC-E86, DEC-E87, DEC-E90, DEC-E91, DEC-E92, DEC-E93), Sección 4, Sección 5 y Sección 6.

## Modelo de dominio
- Pedido externo / registrado por el negocio: pertenece a Negocio; cardinalidad uno a varios por negocio. Origen: contexto 3.11, DEC-E66, DEC-E86, DEC-E90.
- Cliente (externo): pertenece a Negocio; cardinalidad cero a uno por pedido (opcional si el pedido es en el local sin datos personales). Origen: contexto 3.11, DEC-E66, DEC-E67, DEC-E93.
- Zona de cobertura: pertenece a Negocio; cardinalidad una por pedido a domicilio. Origen: contexto 3.5, DEC-E82, DEC-E92.
- Producto (Catálogo) o Ítem libre: pertenece a Pedido; cardinalidad uno a varios por pedido. Origen: contexto 3.11, DEC-E66.
- Forma de pago: pertenece a Negocio y Pedido; cardinalidad una por pedido. Origen: contexto 3.11, DEC-E51, DEC-E57, DEC-E91.
- Consentimiento de datos de cliente externo: pertenece a Pedido y a Cliente; cardinalidad una por registro con datos personales. Origen: contexto 3.11, DEC-E37, DEC-E67.

## Contradicciones detectadas
- Ninguna.

## Análisis de impacto
- DEC-001 (DEC-E90): Afecta RF-001, BR-005, Flujo principal (paso 11), AC-001, AC-004, AC-006, AC-008. El pedido registrado por el negocio ingresa directamente en estado «en preparación», registrando como responsable al empleado o administrador que lo ingresó, sin pasar por «recibido» ni requerir confirmación posterior.
- DEC-002 (DEC-E91): Afecta RF-002, BR-006, Flujo principal (paso 4), AC-001, AC-004. Se exige seleccionar obligatoriamente una de las formas de pago activas configuradas en el negocio.
- DEC-003 (DEC-E92): Afecta RF-003, BR-007, Flujo alternativo A2, CL-003, AC-001, AC-008. Se excluyen las restricciones de horario de atención y de valor mínimo de compra para pedidos tomados por el negocio; la selección de zona sigue siendo obligatoria en pedidos a domicilio.
- DEC-004 (DEC-E93): Afecta RF-006, BR-003, Flujo alternativo A3, AC-003, AC-009. Si el teléfono ingresado coincide con un cliente registrado en Telegram en ese mismo negocio, dicho cliente recibe las notificaciones de cambio de estado y el enlace al mapa por el bot; si no coincide o no usa Telegram, el sistema no le envía mensajes ni acceso al mapa.

## Preguntas de aclaración
No hay preguntas pendientes.

## Especificación

### 1. Objetivo
Permitir que el administrador del negocio y el empleado o vendedor registren pedidos recibidos por canales externos (en el local o a domicilio), ingresando directamente la orden en estado «en preparación» con el responsable del ingreso, capturando productos del catálogo o un valor libre con descripción, seleccionando una forma de pago activa, calculando la tarifa de domicilio mediante la selección de zona de cobertura sin restricciones de horario ni valor mínimo y definiendo el punto de entrega en el mapa de la Mini App para pedidos a domicilio, registrando obligatoriamente la autorización de tratamiento de datos personales del cliente cuando se ingresen datos de contacto, garantizando que el seguimiento por el bot de Telegram aplique si el teléfono pertenece a un cliente registrado en el negocio o se inhiba si no lo está, conservando la dirección y teléfono durante 1 año tras finalizar la relación comercial y sometiendo los pedidos a domicilio al ciclo de vida, asignación y despacho estándar.

### 2. Contexto
Muchos establecimientos atienden solicitudes de compra directamente en su local presencial o a través de llamadas telefónicas y otros canales externos (DEC-E66). Para mantener un control unificado de la operación y del cuerpo de domiciliarios, el personal del negocio ingresa estos pedidos al sistema (DEC-E86) quedando de una vez en estado «en preparación» (DEC-E90). En este proceso, el negocio actúa directamente como Responsable de los datos personales del cliente (DEC-E37), por lo cual el empleado debe certificar formalmente que solicitó y obtuvo la autorización previa del titular antes de guardar la información de contacto (DEC-E67). Si el teléfono ingresado coincide con el de un cliente registrado en Telegram en ese negocio, este recibe las notificaciones de estado y el mapa en el bot; en caso contrario, no recibe notificaciones ni acceso al mapa (DEC-E93). La información de dirección y teléfono se conserva durante la relación comercial y hasta 1 año después de su finalización (DEC-E87).

Decisiones del equipo:
- DEC-001. El pedido registrado por el negocio entra directamente en el estado «en preparación», quedando registrado como responsable el empleado o administrador que lo ingresó (DEC-E90). Responde a OPEN-Q-001.
- DEC-002. La forma de pago en los pedidos registrados por el negocio se elige obligatoriamente entre las formas de pago activas configuradas en el negocio (DEC-E91). Responde a OPEN-Q-002.
- DEC-003. A los pedidos registrados por el negocio no se les aplican las restricciones de horario de atención ni de valor mínimo de compra. La zona de cobertura es obligatoria en pedidos a domicilio para determinar la tarifa (DEC-E92). Responde a OPEN-Q-003.
- DEC-004. Si el teléfono de contacto ingresado coincide con el de un cliente registrado en Telegram en el mismo negocio, ese cliente recibe los avisos de cambio de estado y el seguimiento en el mapa por el bot; si no coincide, no recibe notificaciones ni acceso al mapa (DEC-E93). Responde a OPEN-Q-004.
- DEC-E126. Los pedidos que registra el negocio apartan y descuentan unidades igual que los del bot; los valores libres no afectan el inventario.
- DEC-E124. Las unidades apartadas se descuentan definitivamente al entregar el pedido (domiciliario o, en el local, el empleado o el administrador); si el pedido se cancela o se rechaza vuelven a disponibles; si termina con novedad se descuentan y el negocio ajusta la cantidad a mano si el producto regresó.

### 3. Alcance
- Registro de pedidos tomados por canales externos por parte del administrador del negocio o del empleado/vendedor.
- Clasificación del pedido según el tipo: «a domicilio» o «en el local».
- Creación del pedido directamente en estado «en preparación», registrando al empleado o administrador ingresante como responsable del inicio de la orden.
- Captura de consumos mediante ítems seleccionados del catálogo o monto libre con texto descriptivo.
- Selección obligatoria de una forma de pago activa de las configuradas por el negocio.
- Cálculo de la tarifa de domicilio seleccionando un barrio de la lista de zonas de cobertura del negocio, omitiendo restricciones de horario de atención y valor mínimo de compra.
- Captura de la dirección escrita, teléfono de contacto y marcación del punto de entrega en el mapa de la Mini App como destino de la ruta del domiciliario.
- Verificación obligatoria de la autorización de tratamiento de datos personales del cliente con registro de fecha, hora y versión del aviso leído.
- Envío de notificaciones automáticas de cambio de estado y acceso al mapa por el bot de Telegram condicionado a que el teléfono de contacto coincida con un cliente registrado en Telegram en ese negocio.
- Exención de datos de entrega y tarifa de domicilio para pedidos consumidos o entregados «en el local».
- Conservación de la dirección de entrega y el teléfono de contacto por el tiempo de la relación comercial y hasta 1 año posterior a su término, excluyéndolos del borrado del recorrido de 30 días.
- Incorporación de los pedidos a domicilio al flujo unificado de asignación a domiciliarios, despacho, actualización de estados y gestión de novedades.

### 4. Actores e historias de usuario
Actores:
- Administrador del negocio: registra pedidos recibidos por otros canales, gestiona la atención y monitorea el despacho.
- Empleado o vendedor: atiende el local o teléfono, registra pedidos manuales, certifica el consentimiento de habeas data y coordina la entrega.
- Domiciliario: sin permisos de creación de pedidos; visualiza y atiende los pedidos a domicilio asignados.
- Cliente (externo): persona que solicita un pedido presencialmente o por un canal externo fuera del bot de Telegram.

Historias de usuario:
- HU-040. Como Empleado o vendedor (o Administrador del negocio), quiero registrar en el sistema un pedido recibido por otro canal (en el local o a domicilio) indicando el tipo, datos de consumo, forma de pago y la confirmación de autorización del cliente, para centralizar la atención en estado «en preparación» y el despacho de todos los pedidos del negocio.

### 5. Requisitos funcionales
- RF-001. El sistema debe permitir al administrador del negocio y al empleado o vendedor seleccionar y registrar un pedido recibido por un canal externo («a domicilio» o «en el local»), creándolo directamente en estado «en preparación» y registrando como responsable al usuario que lo ingresó. Origen: contexto 3.11 (DEC-E66, DEC-E86, DEC-E90; DEC-001).
- RF-002. El sistema debe registrar como fecha del pedido la del momento del registro, automática y no editable (DEC-E108), y permitir al usuario ingresar los ítems del consumo (productos del catálogo activo o valor libre en COP con texto descriptivo) y seleccionar obligatoriamente una de las formas de pago activas configuradas en el negocio. Origen: contexto 3.11 (DEC-E66, DEC-E91; DEC-002).
- RF-003. Para pedidos de tipo «a domicilio», el sistema debe exigir al usuario seleccionar una zona de la lista de cobertura del negocio para aplicar su tarifa de domicilio, ingresar la dirección escrita de entrega, el teléfono de contacto y marcar el punto de entrega en el mapa de la Mini App como destino de la ruta, sin validar restricciones de horario de atención ni valor mínimo de compra del negocio. Origen: contexto 3.11 (DEC-E66, DEC-E82, DEC-E92; DEC-003).
- RF-004. Si el pedido incluye la captura de datos personales del cliente (dirección o teléfono), el sistema debe exigir al usuario marcar obligatoriamente la casilla de confirmación de que el cliente autorizó el tratamiento de sus datos personales, registrando la fecha, hora y versión del aviso leído. Origen: contexto 3.11 (DEC-E67).
- RF-005. El sistema debe impedir la creación y el guardado de cualquier pedido que contenga datos personales del cliente si la casilla de confirmación de autorización de tratamiento de datos no ha sido marcada. Origen: contexto 3.11 (DEC-E67).
- RF-006. El sistema debe validar el teléfono de contacto del cliente del pedido externo contra los clientes registrados en Telegram en ese mismo negocio: si coincide, el sistema le envía los avisos de cambio de estado y el enlace al mapa por el bot de Telegram; si no coincide o el cliente no usa Telegram, el sistema inhibe el envío de notificaciones y el acceso al mapa. Origen: contexto 3.11 (DEC-E67, DEC-E93; DEC-004).
- RF-007. Para pedidos de tipo «en el local», el sistema debe registrar el pedido sin exigir tarifa de domicilio, dirección escrita ni marcación del punto de entrega en el mapa; exigiendo la casilla de autorización de datos personales únicamente si se ingresan datos de contacto del cliente. Origen: contexto 3.11 (DEC-E66, DEC-E67).
- RF-008. Al completarse el registro de un pedido a domicilio ingresado por el negocio en estado «en preparación», el sistema debe permitir su asignación a un domiciliario, despacho, seguimiento de estados y reporte de novedades bajo las mismas reglas y restricciones de las órdenes del bot. Origen: contexto 3.11 (DEC-E66, DEC-E90; DEC-001).
- RF-009. El sistema debe conservar la dirección de entrega y el teléfono de contacto registrados en los pedidos del negocio sin eliminarlos al vencer los 30 días del recorrido del mapa, conservándolos durante la relación comercial y hasta 1 año después de finalizada la relación, tras lo cual se suprimen y la orden se anonimiza. Origen: contexto 3.11 (DEC-E67, DEC-E87).
- RF-010. El sistema debe solicitar confirmación previa al empleado o administrador antes de ejecutar el guardado definitivo del pedido registrado. Origen: contexto 3.7.
- RF-011. El sistema debe denegar el acceso a la funcionalidad de registro de pedidos por el negocio a usuarios que ingresen con rol Domiciliario o Cliente. Origen: contexto 3.2, 3.3.
- RF-012. El sistema debe permitir al empleado o al administrador del negocio pasar un pedido «en el local» de «en preparación» a «entregado», previa confirmación y registrando fecha, hora y responsable, o cancelarlo; estos pedidos no pasan por «listo para recoger», «recogido» ni «en camino». Origen: DEC-E94.
- RF-013. El sistema debe impedir el registro de pedidos por el negocio cuando su suscripción esté vencida, informando el motivo al usuario. Origen: DEC-E107, DEC-E26.
- RF-014. Al registrar un pedido con productos del catálogo, el sistema debe apartar sus unidades igual que en los pedidos del bot; si alguno no alcanza, rechaza el registro e informa las unidades disponibles. Los valores libres no afectan el inventario. Origen: DEC-E126.
- RF-015. Al marcar «entregado» un pedido en el local, el sistema debe descontar definitivamente sus unidades apartadas; al cancelarlo, devolverlas a disponibles. Los pedidos a domicilio del negocio se descuentan al entregarlos como los del bot. Origen: DEC-E124, DEC-E126.

### 6. Requisitos no funcionales
- RNF-001. Seguridad y autorización. El sistema debe verificar el usuario, su rol de Administrador o Empleado, el negocio al que pertenece y sus permisos antes de autorizar el registro o modificación de un pedido manual. Se verifica mediante: pruebas de penetración de roles e inspección de permisos de usuarios. Origen: contexto 3.2.
- RNF-002. Separación de información por negocio. El registro de pedidos e información de clientes capturada por un negocio no debe ser consultada, modificada ni visualizada por usuarios de otros negocios. Se verifica mediante: pruebas automatizadas de aislamiento de datos entre negocios. Origen: contexto 3.3.
- RNF-003. Atomicidad y trazabilidad de registros. El guardado de un pedido registrado por el negocio debe ser atómico y guardar inmutablemente la fecha, hora exacta de creación, estado inicial «en preparación», tipo de pedido y el usuario responsable del registro. Se verifica mediante: auditoría de registros almacenados tras la creación de órdenes. Origen: contexto 3.8.

### 7. Reglas de negocio
- BR-001. Responsabilidad de tratamiento de datos personales en pedidos externos. En los pedidos registrados por el negocio, el establecimiento es el Responsable del tratamiento de los datos personales de sus clientes y la plataforma actúa como Encargada. El empleado debe constatar e ingresar explícitamente el cumplimiento del deber de información previa del aviso de privacidad. Origen: contexto 3.11 (DEC-E37, DEC-E67).
- BR-002. Determinación de tarifa y punto de destino. En los pedidos a domicilio registrados por el negocio, la tarifa cobrada proviene exclusivamente de la zona elegida de la lista del negocio. El punto geográfico marcado en el mapa por el empleado constituye el destino formal de la ruta para el domiciliario asignado. Origen: contexto 3.11 (DEC-E07, DEC-E82).
- BR-003. Notificaciones y seguimiento según coincidencia de contacto. Si el teléfono del pedido coincide con el de un cliente registrado en Telegram en ese negocio, el cliente recibe notificaciones automáticas de cambio de estado y el enlace al mapa por el bot de Telegram; si el cliente no usa Telegram o su número no está registrado en el negocio, no recibe notificaciones ni acceso al mapa. Origen: contexto 3.11 (DEC-E67, DEC-E93; DEC-004).
- BR-004. Conservación y anonimización diferida de datos. La dirección y el teléfono del cliente asociados al pedido registrado por el negocio se excluyen del borrado del recorrido a los 30 días y se conservan durante el tiempo de la relación comercial y hasta 1 año después de terminada; transcurrido este plazo, dichos datos se suprimen y el historial del pedido se anonimiza. Origen: contexto 3.11 (DEC-E67, DEC-E87).
- BR-005. Estado inicial y equiparación del ciclo de entrega a domicilio. El pedido ingresado por el negocio entra directamente en el estado «en preparación», registrando como responsable al usuario que lo ingresó. Una vez en preparación, la asignación, tope de carga por domiciliario, control de disponibilidad, despacho y gestión de novedades se rigen por las mismas reglas especificadas para los pedidos originados en la plataforma. Origen: contexto 3.11 (DEC-E66, DEC-E90; DEC-001).
- BR-006. Selección de forma de pago activa. La forma de pago elegida para el pedido registrado por el negocio debe corresponder a una de las formas de pago activas configuradas en el establecimiento. Origen: contexto 3.11 (DEC-E51, DEC-E57, DEC-E91; DEC-002).
- BR-007. Exención de horario y valor mínimo. Los pedidos registrados por el negocio no validan el horario de atención ni el monto mínimo de compra del negocio, pero exigen la selección de una zona de cobertura activa en los pedidos a domicilio para determinar la tarifa. Origen: contexto 3.11 (DEC-E09, DEC-E53, DEC-E92; DEC-003).
- BR-008. Cierre de pedidos en el local. Un pedido «en el local» termina cuando el empleado o el administrador lo marca «entregado» desde «en preparación», o cuando lo cancela; solo los entregados cuentan en reportes y ventas (DEC-E34). Origen: DEC-E94.
- BR-009. Derechos del cliente sin Telegram: el cliente de un pedido registrado por el negocio que no usa Telegram ejerce sus derechos por el correo de atención del negocio; el administrador registra el trámite en el sistema (SPEC-008 RF-020). Origen: DEC-E109, DEC-E39.
- BR-010. Inventario en pedidos del negocio: apartan al registrarse y se descuentan al entregarse o terminar con novedad; cancelar devuelve las unidades; los valores libres no cuentan. Origen: DEC-E124, DEC-E126.

### 8. Flujo principal
1. El empleado o vendedor (o administrador) ingresa a la opción de registro de pedidos externos en la interfaz del negocio.
2. El sistema verifica la autenticación del usuario, su rol de Administrador o Empleado y la suscripción activa del negocio.
3. El usuario selecciona el tipo de pedido: «a domicilio» o «en el local».
4. El usuario especifica el consumo seleccionando productos vigentes del catálogo del negocio o ingresando un valor libre en COP con su texto descriptivo, y selecciona una de las formas de pago activas configuradas en el negocio.
5. Si el tipo seleccionado es «a domicilio»:
   a. El usuario selecciona la zona de cobertura de la lista del negocio; el sistema obtiene la tarifa de domicilio correspondiente sin validar horario de atención ni valor mínimo de compra.
   b. El usuario escribe la dirección de entrega y el teléfono de contacto del cliente.
   c. El usuario abre la Mini App y marca sobre el mapa el punto exacto de entrega que servirá como destino de la ruta de despacho.
6. Al haberse capturado datos personales de contacto, el sistema exige marcar la casilla obligatoria de autorización del cliente. El usuario certifica la autorización indicando fecha, hora y versión del aviso leído.
7. El sistema calcula el valor total del pedido (consumo + tarifa de domicilio cuando aplique).
8. El usuario solicita guardar el pedido.
9. El sistema solicita confirmación previa de la operación antes de procesar.
10. El usuario confirma.
11. El sistema almacena atómicamente el pedido directamente en estado «en preparación», registrando la fecha, hora, tipo, datos del pedido, forma de pago, marca de autorización de datos y al usuario ingresante como responsable del registro.

### 9. Flujos alternativos y de excepción
- A1. Registro de pedido «en el local» sin datos de contacto:
  1. En el paso 3 del flujo principal, el usuario selecciona el tipo «en el local».
  2. En el paso 4, ingresa los productos o el valor libre con descripción y selecciona la forma de pago activa.
  3. El usuario omite ingresar teléfono y dirección del cliente.
  4. El sistema no exige seleccionar zona, marca en el mapa ni casilla de autorización de tratamiento de datos personales.
  5. Continúa en el paso 7 del flujo principal.

- A2. Registro de pedido «a domicilio» fuera del horario de atención o por debajo del valor mínimo de compra:
  1. En el paso 5a del flujo principal, el usuario selecciona una zona de cobertura con el negocio cerrado según horario o con un total inferior al monto mínimo del establecimiento.
  2. El sistema permite seleccionar la zona de cobertura y calcular la tarifa correspondiente sin emitir bloqueos por horario ni por valor mínimo.
  3. Continúa en el paso 5b del flujo principal.

- A3. Coincidencia del teléfono de contacto con un cliente registrado en Telegram:
  1. Al guardarse el pedido en el paso 11 del flujo principal, el sistema verifica que el teléfono de contacto pertenece a un cliente registrado en Telegram en ese negocio.
  2. Al avanzar el pedido de estado (por ejemplo, a «listo para recoger» o «en camino»), el sistema le envía las notificaciones de cambio de estado y el acceso al mapa por el bot de Telegram.

- E1. Intento de guardar pedido sin marcar la casilla de autorización de datos:
  1. En el paso 6 del flujo principal, el usuario intenta solicitar el guardado de un pedido a domicilio o que contenga datos personales sin marcar la casilla de autorización de tratamiento de datos.
  2. El sistema bloquea el guardado, rechaza el registro y notifica que es obligatorio certificar la autorización del titular.

- E2. Intento de registro por usuario sin rol autorizado:
  1. Un usuario con rol Domiciliario o Cliente intenta acceder a la funcionalidad de registro de pedidos del negocio.
  2. El sistema deniega el acceso e informa que no cuenta con los permisos requeridos.

### 10. Casos límite
- CL-001. Intento de guardar un pedido a domicilio omitiendo la marca del punto de entrega en el mapa: el sistema bloquea el registro exigiendo ubicar geográficamente el punto en la Mini App para fijar el destino de la ruta (DEC-E82). Origen: contexto 3.11 (DEC-E82).
- CL-002. Solicitud de supresión de datos presentada por el cliente de un pedido registrado por el negocio mientras la orden está en curso: la supresión de sus datos de contacto se procesa y ejecuta al momento de finalizar o entregar el pedido (Decreto 1377 art. 9; DEC-E85). Origen: contexto 3.11 (DEC-E85).
- CL-003. Registro de pedido a domicilio sin zonas de cobertura configuradas en el negocio: el sistema bloquea la creación del pedido a domicilio e informa que el negocio debe configurar al menos una zona de cobertura activa para calcular la tarifa (DEC-E82, DEC-E92). Origen: contexto 3.11 (DEC-E82, DEC-E92; DEC-003).

### 11. Criterios de aceptación
- AC-001. Dado un empleado o vendedor autorizado en el sistema, cuando registra un pedido de tipo «a domicilio» ingresando consumos del catálogo (o valor libre con descripción), seleccionando una forma de pago activa, eligiendo la zona de la lista, escribiendo la dirección, marcando el punto de entrega en el mapa, registrando el teléfono y confirmando la casilla obligatoria de autorización de datos leída al cliente, entonces el sistema guarda el pedido directamente en estado «en preparación» registrando al usuario como responsable y calculando el total con la tarifa de la zona seleccionada (RF-001, RF-002, RF-003, RF-004; BR-001, BR-002, BR-005, BR-006; DEC-E90, DEC-E91).
- AC-002. Dado un empleado o vendedor que intenta registrar un pedido a domicilio o con datos personales del cliente sin marcar la casilla de confirmación de autorización de datos, cuando solicita el guardado, entonces el sistema rechaza el registro informando que se requiere certificar el consentimiento del titular (RF-004, RF-005; BR-001).
- AC-003. Dado un pedido a domicilio registrado por el negocio cuyo teléfono de contacto no coincide con ningún cliente registrado en Telegram en ese negocio, cuando el pedido avanza de estado, entonces el sistema actualiza el registro interno sin enviar mensajes por el bot de Telegram ni habilitar el acceso al mapa a dicho cliente (RF-006; BR-003; DEC-E93).
- AC-004. Dado un pedido de tipo «en el local» registrado por el personal sin datos personales del cliente, cuando se completa el ingreso del consumo y la selección de la forma de pago activa, entonces el sistema guarda la orden en estado «en preparación» sin solicitar zona de cobertura, punto en el mapa ni casilla de autorización de datos (RF-001, RF-002, RF-007; BR-005, BR-006).
- AC-005. Dado un usuario con rol Domiciliario o Cliente, cuando intenta invocar la función de registro de pedidos del negocio, entonces el sistema rechaza la operación por falta de permisos (RF-011; RNF-001).
- AC-006. Dado un pedido a domicilio guardado exitosamente por el negocio en estado «en preparación», cuando el personal accede a la gestión de despacho, entonces el sistema permite asignarlo a un domiciliario disponible y someterlo a las mismas transiciones de estado que los pedidos del bot (RF-008; BR-005).
- AC-007. Dado un pedido a domicilio registrado por el negocio cuyos 30 días de historial de recorrido en el mapa expiran, cuando se borran los datos del recorrido, entonces el sistema mantiene intactos la dirección y el teléfono de contacto hasta cumplir 1 año desde el fin de la relación comercial antes de anonimizar la orden (RF-009; BR-004).
- AC-008. Dado un empleado o vendedor registrando un pedido manual a domicilio fuera del horario de atención del negocio o con un monto inferior al valor mínimo de compra, cuando solicita guardar el pedido con su zona de cobertura elegida, entonces el sistema permite guardar el pedido en estado «en preparación» sin rechazarlo por horario ni valor mínimo (RF-003; BR-007; DEC-E92).
- AC-009. Dado un pedido a domicilio registrado por el negocio cuyo teléfono coincide con el número verificado de un cliente registrado en Telegram en el mismo negocio, cuando el pedido pasa a «en camino», entonces el sistema envía la notificación de cambio de estado y el acceso al mapa por el bot de Telegram a dicho cliente (RF-006; BR-003; DEC-E93).
- AC-010. Dado un pedido «en el local» en estado «en preparación», cuando el empleado lo marca «entregado» y confirma, entonces el sistema lo pasa a «entregado», registra fecha, hora y responsable, y lo cuenta en los reportes; un domiciliario o un cliente no puede hacerlo (Verifica RF-012, BR-008).
- AC-011. Dado un negocio con la suscripción vencida, cuando un empleado intenta registrar un pedido a domicilio o en el local, entonces el sistema lo rechaza e informa que el negocio tiene la suscripción vencida.
- AC-012. Dado un empleado que registra un pedido el 2026-12-05 a las 18:40, cuando lo guarda, entonces el pedido queda con esa fecha y hora y el sistema no permite cambiarlas.
- AC-013. Dada «Arepa» con 2 disponibles, cuando el empleado registra un pedido en el local con 2 «Arepa» y un valor libre, entonces quedan 0 disponibles y 2 apartadas; si intenta registrar 3, el sistema lo rechaza e informa que solo hay 2.
- AC-014. Dado un pedido en el local con 2 «Arepa» apartadas, cuando el empleado lo marca entregado, entonces las 2 se descuentan definitivamente; si en cambio lo cancela, vuelven a disponibles.

### 12. Dependencias
- SPEC-002 (Configuración del negocio): provee las zonas de cobertura del negocio con sus tarifas de domicilio y las formas de pago activas configuradas (DEC-E07, DEC-E43, DEC-E51).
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
- OPEN-Q-001: Respondida (DEC-001).
- OPEN-Q-002: Respondida (DEC-002).
- OPEN-Q-003: Respondida (DEC-003).
- OPEN-Q-004: Respondida (DEC-004).

### 16. Trazabilidad
- HU-040: RF-001, RF-002, RF-003, RF-004, RF-005, RF-006, RF-007, RF-008, RF-009, RF-010, RF-011, RF-012; BR-001, BR-002, BR-003, BR-004, BR-005, BR-006, BR-007; AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009; CL-001, CL-002, CL-003.
- RF-001: Origen: contexto 3.11 (DEC-E66, DEC-E86, DEC-E90; DEC-001); verificado por AC-001, AC-004.
- RF-002: Origen: contexto 3.11 (DEC-E66, DEC-E91; DEC-002); verificado por AC-001, AC-004.
- RF-003: Origen: contexto 3.11 (DEC-E66, DEC-E82, DEC-E92; DEC-003); verificado por AC-001, AC-008, CL-001, CL-003.
- RF-004: Origen: contexto 3.11 (DEC-E67); verificado por AC-001, AC-002.
- RF-005: Origen: contexto 3.11 (DEC-E67); verificado por AC-002.
- RF-006: Origen: contexto 3.11 (DEC-E67, DEC-E93; DEC-004); verificado por AC-003, AC-009.
- RF-007: Origen: contexto 3.11 (DEC-E66, DEC-E67); verificado por AC-004.
- RF-008: Origen: contexto 3.11 (DEC-E66, DEC-E90; DEC-001); verificado por AC-006.
- RF-009: Origen: contexto 3.11 (DEC-E67, DEC-E87); verificado por AC-007.
- RF-010: Origen: contexto 3.7; verificado por AC-001.
- RF-011: Origen: contexto 3.2, 3.3; verificado por AC-005.
- RF-012: Origen: DEC-E94; verificado por AC-010.
- BR-008: Origen: DEC-E94, DEC-E34; verificado por AC-010.
- RNF-001: Origen: contexto 3.2; verificado con inspección de permisos de usuarios y AC-005.
- RNF-002: Origen: contexto 3.3; verificado con pruebas automatizadas de aislamiento de datos entre negocios.
- RNF-003: Origen: contexto 3.8; verificado con auditoría de registros almacenados tras la creación de órdenes.
- BR-001: Origen: contexto 3.11 (DEC-E37, DEC-E67); verificado por AC-001, AC-002.
- BR-002: Origen: contexto 3.11 (DEC-E07, DEC-E82); verificado por AC-001.
- BR-003: Origen: contexto 3.11 (DEC-E67, DEC-E93; DEC-004); verificado por AC-003, AC-009.
- BR-004: Origen: contexto 3.11 (DEC-E67, DEC-E87); verificado por AC-007.
- BR-005: Origen: contexto 3.11 (DEC-E66, DEC-E90; DEC-001); verificado por AC-001, AC-004, AC-006.
- BR-006: Origen: contexto 3.11 (DEC-E51, DEC-E57, DEC-E91; DEC-002); verificado por AC-001, AC-004.
- BR-007: Origen: contexto 3.11 (DEC-E09, DEC-E53, DEC-E92; DEC-003); verificado por AC-008.
- CL-001: Origen: contexto 3.11 (DEC-E82); verificado por AC-001.
- CL-002: Origen: contexto 3.11 (DEC-E85); verificado con método de comprobación procedimental según Decreto 1377 art. 9.
- CL-003: Origen: contexto 3.11 (DEC-E82, DEC-E92; DEC-003); verificado por la regla de validación de zonas activas del negocio.
- RF-013: Origen: DEC-E107; verificado por AC-011.
- RF-002 (fecha automática, DEC-E108): verificado por AC-012.
- BR-009: Origen: DEC-E109; verificado en SPEC-008 AC-019.
- RF-014, RF-015, BR-010: Origen: DEC-E124, DEC-E126; verificado por AC-013, AC-014.

### 17. Historial de cambios
- Versión 0.1: Creación del borrador inicial de la SPEC-009 a partir de HU-40 y las decisiones DEC-E66, DEC-E67, DEC-E82, DEC-E86 y DEC-E87.
- Versión 1.0: Versión candidata tras incorporar las respuestas del equipo a las preguntas OPEN-Q-001 a OPEN-Q-004 (DEC-001 a DEC-004, DEC-E90 a DEC-E93), definiendo el estado inicial «en preparación», la selección obligatoria de forma de pago activa, la exención de horario y valor mínimo, y la lógica de coincidencia de notificaciones por Telegram.
- Versión 1.1: corrección manual de la revisión cruzada de las SPEC (2026-11-27), aplicada por el asistente Claude Code sin modelo y aprobada por Camila: un pedido «en el local» lo cierra el empleado o el administrador pasándolo de «en preparación» a «entregado», o lo cancela (DEC-E94).
- Versión 1.1 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.2: correcciones de la revisión S1 (2026-11-27), aplicadas por el asistente Claude Code sin modelo con las decisiones de Camila; pendiente de su aprobación: bloqueo con suscripción vencida (DEC-E107, H-001); fecha automática del pedido (DEC-E108, H-002); derechos del cliente sin Telegram por correo (DEC-E109, H-003).
- Versión 1.2 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.3: cambio pedido por Camila (2026-11-28), aplicado por el asistente Claude Code sin modelo; pendiente de su aprobación: inventario por producto (DEC-E124, DEC-E126).

## Verificación
- Completitud: cumple. Se respondieron todas las preguntas abiertas (OPEN-Q-001 a OPEN-Q-004) convirtiéndolas en DEC-001 a DEC-004. No quedan vacíos ni inferencias sin confirmar.
- Consistencia interna: cumple. Se compararon minuciosamente los requisitos funcionales, las reglas de negocio, los pasos de flujo y los criterios de aceptación garantizando plena coherencia en el estado inicial «en preparación», la selección de forma de pago activa y las exenciones operativas.
- Consistencia con el contexto: cumple. Todas las decisiones registradas (DEC-E90, DEC-E91, DEC-E92, DEC-E93) fueron verificadas contra la sección 3.11 del contexto sin presentar contradicciones.
- No ambigüedad: cumple. Los comportamientos esperados para clientes registrados y no registrados en Telegram, así como el tratamiento diferido de habeas data, quedaron definidos sin ambigüedades.
- Verificabilidad: cumple. Cada RF, RNF, BR y CL cuenta con criterios de aceptación verificables en formato Dado/Cuando/Entonces o métodos explícitos de auditoría.
- Cobertura de actores: cumple. Se definió la historia de usuario HU-040 para Empleado/Vendedor y Administrador del negocio, estableciendo controles explícitos de permisos para Domiciliario y Cliente.
- Cobertura de AC: cumple. Todos los RF y BR poseen al menos un criterio de aceptación que los respalda.
- Trazabilidad: cumple. La sección 16 correlaciona exactamente la HU-040, RF-001 a RF-011, RNF-001 a RNF-003, BR-001 a BR-007 y CL-001 a CL-003 con sus orígenes y ACs.
- No invención: cumple. Todas las reglas corresponden estrictamente a las respuestas del equipo y a la sección 3.11 del contexto.
- Delimitación: cumple. No se incluyeron términos técnicos ni decisiones de arquitectura o persistencia; los temas de almacenamiento de la Mini App y estructura de retención se asignaron correctamente a la sección 14.

## Siguiente paso
La SPEC-009 versión 1.2 quedó aprobada y congelada.
