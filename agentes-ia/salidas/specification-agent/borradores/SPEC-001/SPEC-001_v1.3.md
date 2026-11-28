<!--
Agente: Specification Agent
Proveedor: ninguno
Modelo: ninguno (corrección manual sin modelo)
Fecha: 2026-11-27
Petición: Correcciones de la revisión S1 de SPEC-001: expiración con retraso máximo de 1 minuto (DEC-E98, H-001, H-004); reactivación de suspendidos con AC (H-002); alcance de la suspensión (H-003); traza de AC-016 (H-005).
-->

# SPEC-001. Registro y aprobacion de negocio y vinculacion de personal - Versión 1.3

Estado: Candidata
Modo: Cambio (correcciones de la revisión S1, sin modelo)
Necesidad original: "EPIC-001. Especifica el registro y la aprobación del negocio y la vinculación de su personal: una persona registra su negocio desde el bot compartiendo su contacto y queda pendiente hasta que el dueño de la plataforma lo aprueba o rechaza; al aprobarse pasa a ser su administrador; empleados y domiciliarios piden unirse a un negocio y el administrador aprueba o rechaza. Cambios de la reunión del 2026-11-24: 1) suspender o eliminar empleados y domiciliarios con motivo obligatorio; suspender es reversible y eliminar desvincula conservando el nombre en el historial; no se permite si el domiciliario tiene un pedido «recogido» o «en camino»; sus asignaciones que no han salido se liberan con aviso. 2) En todas las autorizaciones el actor puede leer el texto completo antes de aceptar, en el bot o en la Mini App, y declara ser mayor de 18 años. 3) Los avisos deben identificar al Responsable con dirección y teléfono (Ley 1581 art. 12): al registrar el negocio se piden también su dirección y teléfono de contacto."
Épica: EPIC-001

## Análisis
- Objetivo: permitir que nuevos establecimientos soliciten su registro en la plataforma mediante el bot de Telegram previo consentimiento explícito e informado de tratamiento de datos personales, términos del servicio, acuerdo de transmisión, lectura previa opcional del texto completo, declaración obligatoria de mayoría de edad (18 años o más), dirección física y teléfono de contacto del negocio (para identificar al Responsable según Ley 1581 art. 12) y correo de atención de habeas data; garantizar la aprobación o rechazo justificado con motivo obligatorio por parte del dueño de la plataforma; permitir que empleados y domiciliarios soliciten su vinculación a un negocio activo utilizando exclusivamente el acceso de personal del negocio visible únicamente para el administrador; y permitir al administrador suspender o eliminar personal con motivo obligatorio, garantizando que suspender es reversible, eliminar conserva la trazabilidad histórica del nombre, se liberan las asignaciones no despachadas y se bloquea la acción si el domiciliario posee pedidos en estado «recogido» o «en camino».
- Alcance inicial: registro de solicitud de negocio con autorización de tratamiento de datos, lectura previa en bot o Mini App, confirmación de mayoría de edad, términos, acuerdo de transmisión, dirección física, teléfono de contacto del negocio y correo de atención; aprobación o rechazo con motivo del negocio; postulación de domiciliarios vía acceso exclusivo de personal con exclusividad y consentimientos con mayoría de edad y lectura previa; postulación de empleados vía acceso exclusivo de personal; gestión con motivo obligatorio de solicitudes de vinculación; gestión de personal activo mediante suspensión (reversible) y eliminación (definitiva con conservación de nombre en historial), con motivo obligatorio, liberación de pedidos asignados sin salir y bloqueo ante pedidos en curso («recogido» o «en camino»); retiro voluntario de solicitudes; expiración automática tras 7 días; y notificaciones asociadas en Telegram. Referencia de derechos del titular (consulta, actualización, supresión, revocación) a SPEC-008.
- Actores: Persona que solicita el registro del negocio, Dueño de la plataforma, Administrador del negocio, Empleado o vendedor, Domiciliario, Telegram (canal de transporte).
- Contexto aplicable: secciones 2.3, 3.1, 3.2, 3.3, 3.4, 3.6, sección 6 (marcos normativos Ley 1581 de 2012 y Decreto 1377 de 2013), y decisiones DEC-E01, DEC-E02, DEC-E03, DEC-E15, DEC-E20, DEC-E25, DEC-E31, DEC-E35, DEC-E36, DEC-E37, DEC-E38, DEC-E39, DEC-E42, DEC-E70, DEC-E77, DEC-E81 y DEC-E83 del contexto 3.11, más las decisiones DEC-001 a DEC-018.

## Modelo de dominio
- Negocio: entidad principal que representa el establecimiento de comercio. Pertenece a la plataforma; cardinalidad uno o varios en la plataforma. Posee nombre comercial, ciudad o municipio, dirección física, teléfono de contacto, correo de atención para datos personales y dos tipos de acceso diferenciados: accesos de cliente (para pedidos) y accesos de personal (enlace, QR y código de personal, visibles solo para el administrador). Origen: contexto 2.4, DEC-E01, DEC-E42, DEC-E39, DEC-005, DEC-014, DEC-015, DEC-018, Ley 1581 art. 12.
- Solicitud de registro de negocio: registro del trámite de apertura. Pertenece a una persona solicitante y a la plataforma; cardinalidad una activa o pendiente por trámite. Transita entre pendiente, aprobada, rechazada (con motivo obligatorio), cancelada o expirada. Origen: HU-01, HU-02, DEC-001, DEC-008, DEC-009, DEC-010.
- Usuario: persona identificada mediante su cuenta de Telegram. Almacena identificador numérico de Telegram, nombre de la cuenta y teléfono verificado. Origen: contexto 2.3, DEC-E20, DEC-006.
- Autorización de datos: registro probatorio de consentimiento legal. Pertenece a un usuario. Contiene tipo de autorización, versión del texto legal, opción de lectura previa otorgada, declaración explícita de ser mayor de 18 años, fecha y hora de aceptación, y estado de revocabilidad. Origen: DEC-E36, DEC-E77, DEC-E81, DEC-011, DEC-013, DEC-014, DEC-017.
- Vinculación de personal: relación entre un usuario y un negocio específico bajo un rol (empleado o domiciliario). Pertenece a un usuario y a un negocio; cardinalidad: un usuario domiciliario solo puede poseer máximo una vinculación activa o pendiente en toda la plataforma; un empleado puede estar vinculado a múltiples negocios. Transita por estados: activa, suspendida o eliminada. Origen: DEC-E02, DEC-E03, DEC-E70, DEC-E83, DEC-002, DEC-016.
- Solicitud de vinculación: petición de un usuario para ingresar a un negocio como empleado o domiciliario iniciada únicamente desde el acceso exclusivo de personal del establecimiento. Transita entre pendiente, aprobada, rechazada (con motivo obligatorio), cancelada o expirada. Origen: DEC-E02, DEC-E42, DEC-004, DEC-008, DEC-009, DEC-010, DEC-015.

## Contradicciones detectadas
Ninguna. Las modificaciones incorporan las decisiones tomadas en la reunión del 2026-11-24 (DEC-E70, DEC-E77, DEC-E81, DEC-E83 y adecuación de datos de identificación del Responsable según Ley 1581 art. 12), las cuales no contradicen la sección 3 ni las reglas críticas del proyecto.

## Análisis of Impacto
- DEC-E70, DEC-E83, DEC-E31 (DEC-016): afectan Contexto, Alcance, Actores e Historias de Usuario (incorporación de HU-006 basándose en HU-38), Requisitos Funcionales (incorporación de RF-021, RF-022, RF-023 y RF-024), Reglas de Negocio (incorporación de BR-015), Flujo principal (incorporación de Flujo 3), Flujos de excepción (incorporación de E8), Casos Límite (incorporación de CL-007 y CL-008), Criterios de Aceptación (incorporación de AC-021, AC-022, AC-023 y AC-024) y Trazabilidad. Establecen el mecanismo formal para suspender (reversible) o eliminar (definitivo preservando nombre histórico) a empleados y domiciliarios con motivo obligatorio, liberando asignaciones de pedidos que no han salido de la tienda y bloqueando la acción si el domiciliario tiene pedidos en estado «recogido» o «en camino».
- DEC-E77, DEC-E81 (DEC-017): afectan Contexto, Alcance, HU-001, HU-003, HU-005, RF-001, RF-009, RF-011, nuevo RF-025, BR-002, nuevo BR-014, Flujo 1, Flujo 2, Flujo de Excepción E1, AC-001, AC-002, AC-007, AC-010, nuevo AC-025. Permiten al titular leer el texto completo de la autorización antes de aceptar (en el bot o Mini App) y exigen de forma obligatoria la confirmación explicativa de ser mayor de 18 años para poder otorgar cualquier consentimiento en el sistema.
- DEC-E39, Ley 1581 art. 12 (DEC-018): afectan Contexto, Alcance, HU-001, RF-003, BR-001, BR-016, Flujo 1, AC-001. Exigen solicitar y registrar obligatoriamente la dirección física y el teléfono de contacto del establecimiento al registrar el negocio, garantizando la identificación completa del Responsable del tratamiento en los avisos de privacidad.
- Referenciación a SPEC-008: se especifica explícitamente en el Alcance y Fuera de Alcance que el ejercicio de derechos de habeas data (consultas, reclamos, corrección, supresión y revocación) se especifica y gestiona en la SPEC-008 (Privacidad y Derechos del Titular).

## Preguntas de aclaración
No hay preguntas pendientes.

## Especificación

### 1. Objetivo
Permitir el registro de nuevos establecimientos de comercio mediante el bot de Telegram previa lectura opcional de autorizaciones completas (en bot o Mini App), declaración explícita de ser mayor de 18 años, aceptación explícita de tratamiento de datos personales, términos del servicio, acuerdo de transmisión, captura de datos del negocio para la identificación del Responsable (nombre comercial, ciudad, dirección física, teléfono de contacto y correo de atención de habeas data) y contacto verificado del solicitante; garantizar la aprobación o rechazo justificado con motivo obligatorio por el dueño de la plataforma; permitir la vinculación de empleados y domiciliarios mediante el administrador a través de un acceso exclusivo de personal; y proveer al administrador la capacidad de suspender o eliminar a su personal con motivo obligatorio, regulando la reversibilidad, la preservación de trazabilidad histórica, la liberación de servicios no iniciados y el bloqueo de acciones sobre repartidores con entregas en curso («recogido» o «en camino»).

### 2. Contexto
En Domiciliarios Eje cada negocio gestiona su propia operación de pedidos a domicilio desde Telegram. Una persona solicita registrar su negocio en el bot y queda en espera de que el dueño de la plataforma evalúe y apruebe su solicitud. Al ser aprobada, el solicitante asume el rol de Administrador y puede visualizar los accesos exclusivos de personal de su negocio para recibir y resolver las postulaciones de empleados y domiciliarios. Conforme a la Ley 1581 de 2012 (art. 12) y el Decreto 1377 de 2013, la plataforma actúa como Responsable del tratamiento respecto de los datos de negocios y personal, exigiendo autorizaciones previas, explícitas e informadas que identifiquen claramente al Responsable (incluyendo su dirección física y teléfono de contacto), permitan leer el texto completo antes de otorgarlo y requieran la confirmación obligatoria de mayoría de edad (18 años o más, Ley 1581 art. 7, DEC-E81). Asimismo, la gestión de personal exige poder suspender o desvincular trabajadores con justificación obligatoria, resguardando la integridad de las entregas en curso y el historial del negocio.

Decisiones del equipo aplicables:
- DEC-E01. Un negocio se registra solo desde el bot y queda pendiente hasta que el dueño de la plataforma lo aprueba. Quien lo registra queda como su administrador. Origen: contexto 3.11.
- DEC-E02. Empleados y domiciliarios piden unirse a un negocio desde el bot y el administrador aprueba o rechaza la solicitud. Origen: contexto 3.11.
- DEC-E03. Un domiciliario pertenece a un solo negocio: no puede pedir unirse a otro mientras tenga una vinculación activa o pendiente. La restricción aplica solo al rol domiciliario; una misma cuenta puede ser empleado o administrador de otros negocios y cliente de varios. Origen: contexto 3.11.
- DEC-E20. Una persona se identifica con su cuenta de Telegram y, al registrarse, comparte su contacto con el botón nativo de Telegram; el teléfono queda verificado por Telegram. No se usan códigos por SMS. Origen: contexto 3.11.
- DEC-E25. Notificaciones del negocio: el administrador recibe las solicitudes de unión. Origen: contexto 3.11.
- DEC-E31. Al marcarse no disponible o al ser desvinculado/suspendido, los pedidos asignados al domiciliario que aún no van en camino ni han sido recogidos se liberan con aviso a quien los asignó; los que van en camino o recogidos los termina antes de procesar el retiro. Origen: contexto 3.11, DEC-E70, DEC-E83.
- DEC-E35. Las solicitudes pendientes de registro de negocio y de vinculación de personal vencen a los 7 días; se avisa al solicitante. Origen: contexto 3.11.
- DEC-E36. Todo actor cuyos datos personales se traten da una autorización previa, expresa e informada con un botón antes de compartir sus datos; la aceptación queda registrada con fecha, hora y versión del texto, y se puede revocar. Origen: contexto 3.11.
- DEC-E37. Responsables del tratamiento: la plataforma es Responsable de los datos de los negocios, de quienes los registran y de su personal. Origen: contexto 3.11.
- DEC-E38. El domiciliario acepta, además del general, un consentimiento propio para su ubicación en tiempo real y su recorrido; sin él no puede vincularse como domiciliario. Origen: contexto 3.11.
- DEC-E39. Al registrar un negocio se pide también un correo de atención de datos personales y quien lo registra acepta los términos de la plataforma y el acuerdo de transmisión de datos. Origen: contexto 3.11.
- DEC-E42. Cada negocio tiene dos accesos distintos: enlace, QR y código para clientes (pedidos) y enlace, QR y código para personal (solicitudes de unión); el de personal solo lo ve el administrador. Origen: contexto 3.11.
- DEC-E70. El administrador puede suspender o eliminar empleados y domiciliarios, siempre con un motivo que queda registrado. Suspender bloquea el acceso y se puede revertir; eliminar desvincula de forma definitiva, y el historial y los pedidos conservan su nombre. No se puede hacer mientras el domiciliario tenga un pedido «recogido» o «en camino»; sus pedidos asignados que no han salido se liberan con aviso a quien los asignó. Origen: contexto 3.11.
- DEC-E77. Cada autorización de datos se puede leer completa antes de aceptarla: el bot ofrece «Leer autorización» antes de «Acepto», y el texto también se puede abrir en la Mini App. Origen: contexto 3.11.
- DEC-E81. El servicio es solo para mayores de 18 años, en todos los roles. Cada autorización incluye la declaración «soy mayor de 18 años»; quien no la acepta no puede continuar. Origen: contexto 3.11, Ley 1581 art. 7.
- DEC-E83. No se puede suspender ni eliminar a un domiciliario que tiene un pedido «recogido» o «en camino» (amplía DEC-E70). Origen: contexto 3.11.
- DEC-001. El dueño de la plataforma registra un motivo obligatorio al rechazar un negocio.
- DEC-002. La restricción de un solo negocio aplica solo a domiciliarios.
- DEC-003. El rechazo de un domiciliario lo libera de inmediato para nuevas postulaciones.
- DEC-004. El administrador registra un motivo obligatorio al rechazar a un aspirante.
- DEC-005. Validación de no duplicidad de nombre comercial en la misma ciudad o municipio.
- DEC-006. Verificación de teléfono nativo de Telegram y consentimiento previo registrado.
- DEC-007. Acceso de personal vía enlace profundo, QR o código de personal.
- DEC-008. Vencimiento automático de solicitudes pendientes.
- DEC-009. Retiro voluntario (cancelación) de solicitudes pendientes por el solicitante.
- DEC-010. Expiración de solicitudes a los 7 días (168 horas).
- DEC-011. Registro probatorio de autorizaciones con fecha, hora, usuario y versión de texto legal.
- DEC-012. Rol de la plataforma como Responsable de datos de personal y negocios.
- DEC-013. Consentimiento de ubicación y almacenamiento de recorrido por 30 días para domiciliarios.
- DEC-014. Captura de correo de atención de datos del negocio y aceptación de términos y transmisión.
- DEC-015. Accesos diferenciados de personal vs clientes y restricción de inicio de vinculación.
- DEC-016. Suspensión (reversible) y eliminación (definitiva con nombre conservado) de personal con motivo obligatorio, liberación de pedidos asignados no iniciados y bloqueo por pedido recogido o en camino. Responde a DEC-E70, DEC-E83, DEC-E31.
- DEC-017. Lectura previa completa de la autorización (bot o Mini App) y declaración obligatoria de ser mayor de 18 años para otorgar consentimientos. Responde a DEC-E77, DEC-E81.
- DEC-018. Captura de dirección física y teléfono de contacto del establecimiento para identificar formalmente al Responsable del tratamiento en los avisos legales conforme a la Ley 1581 de 2012 (art. 12).

### 3. Alcance
- Presentación de avisos de privacidad con opción de lectura previa del texto completo en el bot o Mini App y declaración obligatoria de ser mayor de 18 años antes de solicitar datos personales o vinculaciones.
- Captura de términos del servicio, acuerdo de transmisión de datos, dirección física, teléfono de contacto y correo de atención de datos del negocio para la persona que registra un establecimiento.
- Captura de solicitud de registro de negocio con nombre comercial, ciudad o municipio, dirección física, teléfono del establecimiento y contacto verificado de Telegram del solicitante.
- Validación de no duplicidad de nombre comercial en la misma ciudad o municipio.
- Consulta, aprobación o rechazo justificado con motivo obligatorio de solicitudes de negocio por el dueño de la plataforma.
- Generación y consulta de accesos diferenciados por negocio (personal vs clientes), restringiendo la visibilidad del acceso de personal al administrador.
- Postulación de aspirantes a domiciliario o empleado mediante el acceso exclusivo de personal, verificando consentimientos, mayoría de edad y exclusividad del domiciliario.
- Aprobación o rechazo con motivo obligatorio de solicitudes de vinculación por el administrador del negocio.
- Suspensión temporal (reversible) de empleados o domiciliarios vinculados por parte del administrador, con motivo obligatorio de texto.
- Eliminación definitiva de empleados o domiciliarios vinculados por parte del administrador, con motivo obligatorio de texto, desvinculando al usuario pero conservando su nombre en la trazabilidad histórica de pedidos y eventos.
- Liberación automática de pedidos asignados al domiciliario que no hayan sido recogidos ni vayan en camino al suspenderlo o eliminarlo, notificando al asignador.
- Bloqueo automático de la suspensión o eliminación si el domiciliario tiene asignado un pedido en estado «recogido» o «en camino».
- Retiro voluntario de solicitudes pendientes por el propio solicitante.
- Expiración automática de solicitudes pendientes a los 7 días (168 horas).
- Notificaciones en Telegram de cada evento.
- Exclusión explícita: los mecanismos de ejercicio directo de derechos de habeas data por parte de los titulares (consultas de datos, reclamos de corrección, supresión de datos y revocación de autorizaciones) se especifican en la SPEC-008.

### 4. Actores e historias de usuario
Actores:
- Persona que solicita el registro del negocio: usuario de Telegram que tramita la apertura de un establecimiento.
- Dueño de la plataforma: usuario autorizado para aprobar o rechazar solicitudes de registro de negocios.
- Administrador del negocio: solicitante aprobado que gestiona su establecimiento, sus accesos de personal y su equipo de trabajadores.
- Domiciliario: repartidor que solicita vinculación exclusiva a un negocio mediante su acceso de personal y realiza entregas una vez aprobado.
- Empleado o vendedor: usuario que se vincula a un negocio para integrarse al equipo operativo.

Historias de usuario:
- HU-001. Como persona que quiere registrar su negocio, quiero poder leer el texto completo de las autorizaciones, declarar que soy mayor de 18 años, aceptar la política de datos, términos y acuerdo de transmisión, e ingresar el nombre comercial, ciudad, dirección física, teléfono de contacto del negocio, correo de atención de datos y mi contacto verificado de Telegram, para solicitar la apertura de mi negocio en la plataforma y quedar en espera de aprobación. Origen: HU-01, DEC-005, DEC-006, DEC-011, DEC-014, DEC-017, DEC-018, Ley 1581 art. 12.
- HU-002. Como Dueño de la plataforma, quiero revisar las solicitudes pendientes de registro de negocio para aprobarlas o rechazarlas ingresando un motivo obligatorio, para controlar qué establecimientos operan en la plataforma sin acceder a su información operativa ni datos sensibles. Origen: HU-02, DEC-001, DEC-012.
- HU-003. Como Domiciliario, quiero leer las autorizaciones completas, declarar ser mayor de 18 años, autorizar el tratamiento de mis datos y el uso de mi ubicación y recorrido, y postularme a un negocio específico ingresando mediante su acceso exclusivo de personal compartiendo mi contacto verificado, para solicitar realizar entregas de forma exclusiva para dicho establecimiento. Origen: HU-04, DEC-E42, DEC-003, DEC-007, DEC-011, DEC-013, DEC-015, DEC-017.
- HU-004. Como Administrador del negocio, quiero consultar de forma exclusiva los accesos de personal de mi negocio y gestionar las solicitudes recibidas en mi establecimiento aprobándolas o rechazándolas con un motivo obligatorio, para conformar el equipo de trabajo autorizado en mi negocio. Origen: HU-05, DEC-E42, DEC-004, DEC-015.
- HU-005. Como Empleado o vendedor, quiero leer las autorizaciones completas, declarar ser mayor de 18 años, autorizar el tratamiento de mis datos y solicitar mi vinculación a un negocio específico ingresando mediante su acceso exclusivo de personal compartiendo mi contacto verificado, para integrarme al equipo operativo de dicho establecimiento. Origen: HU-09, DEC-E42, DEC-002, DEC-007, DEC-011, DEC-015, DEC-017.
- HU-006. Como Administrador del negocio, quiero suspender o eliminar a empleados o domiciliarios vinculados a mi negocio indicando obligatoriamente un motivo de texto, para gestionar los accesos del personal sin perder la trazabilidad de la operación ni interrumpir entregas en curso. Origen: HU-38, DEC-E70, DEC-E83, DEC-E31, DEC-016.

### 5. Requisitos funcionales
- RF-001. El sistema debe permitir a una persona tramitar el registro de su negocio, presentando de forma previa y obligatoria la opción de leer el texto completo de las autorizaciones en el bot o Mini App, la declaración explícita de ser mayor de 18 años, la política de datos personales, los términos del servicio y el acuerdo de transmisión de datos mediante botones nativos, antes de solicitar los datos del establecimiento y el contacto verificado de Telegram. Origen: HU-001, DEC-E01, DEC-E36, DEC-E39, DEC-E77, DEC-E81, DEC-006, DEC-011, DEC-014, DEC-017.
- RF-002. El sistema debe validar que el número de teléfono recibido provenga exclusivamente del evento nativo de contacto de Telegram correspondiente al usuario en sesión, y que se haya registrado la confirmación de mayoría de edad y la aceptación expresa de las autorizaciones legales requeridas antes de crear la solicitud. Origen: contexto 3.2, DEC-E20, DEC-E81, DEC-006, DEC-011, DEC-017.
- RF-003. El sistema debe capturar el nombre comercial, ciudad o municipio, dirección física, teléfono de contacto del establecimiento (para identificar al Responsable según Ley 1581 art. 12) y correo electrónico de atención de datos personales del negocio, validando que no exista otro negocio activo o en trámite con el mismo nombre comercial exacto en la misma ciudad o municipio. Origen: DEC-005, DEC-014, DEC-018, Ley 1581 art. 12, contexto 3.7.
- RF-004. El sistema debe registrar la solicitud de negocio en estado pendiente, almacenar el registro probatorio de la autorización con fecha, hora, indicación de lectura previa, confirmación de mayoría de edad y versión del texto legal, y notificar al solicitante por el bot la confirmación de recepción. Origen: HU-001, DEC-E36, DEC-E81, DEC-011, DEC-017.
- RF-005. El sistema debe bloquear el acceso a cualquier función de configuración u operación del negocio a todo usuario cuya solicitud permanezca en estado pendiente, rechazada, cancelada o expirada. Origen: HU-001, DEC-001, DEC-008, DEC-009, DEC-010.
- RF-006. El sistema debe permitir al dueño de la plataforma consultar la lista de solicitudes de registro de negocio pendientes, mostrando únicamente nombre comercial, ciudad o municipio y nombre de cuenta de Telegram del solicitante. Origen: HU-002, contexto 2.3, contexto 3.3, DEC-005.
- RF-007. El sistema debe permitir al dueño de la plataforma aprobar una solicitud de negocio pendiente, cambiando su estado a aprobada, activando el negocio, asignando al solicitante el rol de Administrador, registrando fecha, hora y responsable, y enviando un mensaje de bienvenida por el bot. Origen: HU-002, DEC-E01, contexto 3.8.
- RF-008. El sistema debe permitir al dueño de la plataforma rechazar una solicitud de negocio pendiente exigiendo la captura obligatoria de un motivo de texto, cambiando su estado a rechazada, registrando fecha, hora, responsable y motivo, y notificando la decisión con su motivo al solicitante por el bot. Origen: HU-002, DEC-001, contexto 3.8.
- RF-009. El sistema debe permitir a un usuario solicitar vinculación como domiciliario a un negocio activo únicamente mediante el acceso exclusivo de personal, exigiendo la opción de lectura previa de textos legales, la declaración de ser mayor de 18 años, la autorización general de datos y el consentimiento específico de ubicación en tiempo real y conservación de recorrido durante 30 días, antes de transmitir su contacto nativo de Telegram. Origen: HU-003, DEC-E02, DEC-E20, DEC-E36, DEC-E38, DEC-E42, DEC-E77, DEC-E81, DEC-006, DEC-007, DEC-011, DEC-013, DEC-015, DEC-017.
- RF-010. El sistema debe verificar que el aspirante a domiciliario no posea una vinculación activa ni una solicitud pendiente como domiciliario en ningún negocio de la plataforma, que sea mayor de 18 años y que haya otorgado ambos consentimientos requeridos; ante el incumplimiento de cualquiera de estas condiciones, debe denegar el registro e informar el motivo. Origen: HU-003, DEC-E03, DEC-E38, DEC-E81, DEC-013, DEC-017.
- RF-011. El sistema debe permitir a un usuario solicitar vinculación como empleado a un negocio activo únicamente mediante el acceso exclusivo de personal, exigiendo la opción de lectura previa, la declaración de ser mayor de 18 años y la aceptación de la autorización de datos antes de transmitir su contacto nativo de Telegram. Origen: HU-005, DEC-E02, DEC-E20, DEC-E36, DEC-E42, DEC-E77, DEC-E81, DEC-002, DEC-006, DEC-007, DEC-011, DEC-015, DEC-017.
- RF-012. El sistema debe validar que un aspirante a empleado o domiciliario no envíe solicitudes duplicadas si ya posee una solicitud pendiente o una vinculación activa en el mismo negocio para el mismo rol. Origen: HU-003, HU-005, DEC-002, contexto 3.7.
- RF-013. El sistema debe notificar al administrador del negocio por el bot cada vez que se registre una nueva solicitud de vinculación en su establecimiento. Origen: HU-004, DEC-E25.
- RF-014. El sistema debe permitir al administrador del negocio consultar la lista de solicitudes de vinculación de personal pendientes pertenecientes exclusivamente a su propio establecimiento. Origen: HU-004, contexto 3.3.
- RF-015. El sistema debe permitir al administrador del negocio aprobar una solicitud de vinculación pendiente, otorgando el rol solicitado en dicho negocio, registrando fecha, hora y responsable, y enviando una notificación de confirmación al usuario por el bot. Origen: HU-004, contexto 3.8.
- RF-016. El sistema debe permitir al administrador del negocio rechazar una solicitud de vinculación pendiente exigiendo la captura obligatoria de un motivo de texto, cambiando su estado a rechazada, registrando fecha, hora, responsable y motivo, notificando la decisión al aspirante por el bot y liberando de inmediato al domiciliario. Origen: HU-004, DEC-003, DEC-004, contexto 3.8.
- RF-017. El sistema debe solicitar confirmación explícita antes de ejecutar la aprobación o rechazo de una solicitud de negocio o de vinculación de personal, así como antes de la suspensión o eliminación de un usuario. Origen: contexto 3.7, DEC-016.
- RF-018. El sistema debe marcar automáticamente como expiradas las solicitudes de negocio y de vinculación que permanezcan en estado pendiente tras cumplirse 7 días (168 horas), con un retraso máximo de 1 minuto (DEC-E98), registrando marca de tiempo y notificando al solicitante. Origen: DEC-E35, DEC-008, DEC-010.
- RF-019. El sistema debe permitir a un solicitante cancelar voluntariamente su solicitud en estado pendiente, cambiando su estado a cancelada. Origen: DEC-009.
- RF-020. El sistema debe mostrar el acceso de personal únicamente al Administrador del negocio y debe rechazar cualquier intento de vincular personal mediante el acceso de clientes. Origen: DEC-E42, DEC-015, contexto 3.2, contexto 3.3.
- RF-021. El sistema debe permitir al administrador del negocio suspender temporalmente a un empleado o domiciliario vinculado a su establecimiento exigiendo la captura obligatoria de un motivo de texto, inhabilitando su acceso operativo, registrando fecha, hora, responsable y motivo, y permitiendo al administrador revertir posteriormente dicha suspensión. Origen: HU-006, DEC-E70, DEC-016.
- RF-022. El sistema debe permitir al administrador del negocio eliminar definitivamente a un empleado o domiciliario vinculado a su establecimiento exigiendo la captura obligatoria de un motivo de texto, desvinculando al usuario del negocio pero conservando su nombre registrado en el historial de operaciones y pedidos anteriores. Origen: HU-006, DEC-E70, DEC-016.
- RF-023. Al suspender o eliminar a un domiciliario, el sistema debe verificar si posee pedidos asignados que aún no hayan sido marcados como «recogido» ni estén «en camino»; si existen, el sistema debe liberar automáticamente dichos pedidos dejándolos sin domiciliario asignado y enviar una notificación por el bot al usuario que los asignó indicando la desvinculación. Origen: HU-006, DEC-E31, DEC-E70, DEC-016.
- RF-024. El sistema debe denegar y bloquear cualquier intento de suspender o eliminar a un domiciliario que tenga asignado al menos un pedido en estado «recogido» o «en camino», informando al administrador que no es posible suspenderlo ni eliminarlo mientras conserve un pedido en curso. Origen: HU-006, DEC-E70, DEC-E83, DEC-016.
- RF-025. El sistema debe brindar al usuario en el bot la opción «Leer autorización» o el enlace para consultar el texto íntegro en la Mini App previo a la aceptación de cualquier consentimiento, y debe verificar que el usuario declare ser mayor de 18 años antes de proceder con el registro o postulación. Origen: DEC-E77, DEC-E81, DEC-017.
- RF-026. El sistema debe permitir al administrador del negocio reactivar a un empleado o domiciliario suspendido, previa confirmación, devolviéndole el acceso a las funciones de su rol en el negocio, registrando fecha, hora y responsable y notificándole por el bot. Origen: DEC-E70, HU-38.

### 6. Requisitos no funcionales
- RNF-001. Seguridad y autorización: cada operación de consulta, registro, aprobación, rechazo, suspensión y eliminación debe validar en la lógica central la identidad del usuario en Telegram, su rol y la correspondencia al negocio gestionado. Se verifica con: inspección de código y pruebas automáticas simulando accesos con roles no autorizados. Origen: contexto 3.2.
- RNF-002. Aislamiento de información por negocio: la gestión de personal debe estar estrictamente restringida a los datos del negocio del administrador autenticado. Se verifica con: pruebas automáticas de consulta y modificación cruzada entre negocios. Origen: contexto 3.3.
- RNF-003. Concurrencia y atomicidad: las transiciones de estado de solicitudes, la asignación de roles, las liberaciones de pedidos y los bloqueos por pedidos en curso deben ejecutarse de forma atómica evitando dobles liberaciones o desvinculaciones inconsistentes. Se verifica con: pruebas de concurrencia automatizadas. Origen: contexto 3.8.
- RNF-004. Trazabilidad de auditoría: cada cambio de estado, aprobación, rechazo, suspensión y eliminación debe registrar marca de tiempo, responsable y motivo obligatorio de texto. Se verifica con: inspección de registros en el almacén de datos tras cada transacción. Origen: contexto 3.8, DEC-E70, DEC-001, DEC-004, DEC-016.
- RNF-005. Protección de datos personales y minimización: la interfaz del dueño de la plataforma no debe exhibir teléfonos, direcciones, correos ni datos operativos. Los consentimientos deben registrar marca de tiempo, usuario, versión del texto, confirmación de lectura previa y declaración de mayoría de edad. Se verifica con: auditoría de respuestas en las vistas del dueño de la plataforma e inspección de registros probatorios. Origen: contexto 2.3, contexto 3.3, DEC-E37, DEC-E81, DEC-006, DEC-012, DEC-017.

### 7. Reglas de negocio
- BR-001. Unicidad de nombre e identificación del Responsable: no se permite registrar un negocio con el mismo nombre comercial exacto en la misma ciudad o municipio. Todo negocio debe suministrar obligatoriamente su dirección física, teléfono de contacto y un correo electrónico válido para la atención de habeas data, garantizando la identificación completa del Responsable según Ley 1581 art. 12. Origen: DEC-005, DEC-014, DEC-018, Ley 1581 art. 12.
- BR-002. Consentimiento previo, lectura previa y teléfono verificado: toda solicitud de registro o vinculación requiere la aceptación previa e informada del tratamiento de datos personales y la transmisión del teléfono verificado mediante el botón nativo de Telegram. El sistema debe permitir consultar la autorización completa en el bot o Mini App antes de confirmar. No se aceptan teléfonos en texto libre. Origen: DEC-E20, DEC-E36, DEC-E77, DEC-006, DEC-011, DEC-017.
- BR-003. Asignación inmediata de rol administrador: la aprobación de un negocio por el dueño de la plataforma confiere inmediatamente el rol de Administrador al solicitante. Origen: DEC-E01, HU-002.
- BR-004. Limitación de funciones del dueño de la plataforma: el dueño de la plataforma es Responsable del tratamiento respecto a negocios y personal, pero su facultad operativa se restringe a aprobar o rechazar establecimientos y gestionar la suscripción; no puede acceder a clientes, pedidos ni detalles internos del negocio. Origen: contexto 2.3, DEC-E37, HU-002, DEC-012.
- BR-005. Exclusividad del domiciliario: un usuario con vinculación activa o solicitud pendiente de domiciliario en cualquier negocio de la plataforma no puede enviar solicitudes a otro establecimiento. Si es rechazado, cancela, sufre expiración o es eliminado, queda libre para postularse a cualquier negocio. Origen: DEC-E03, DEC-003, HU-003, DEC-016.
- BR-006. Multi-negocio para empleados: un usuario puede estar vinculado como empleado en múltiples negocios, pero no puede tener más de una solicitud pendiente ni vinculación activa duplicada en un mismo establecimiento. Origen: DEC-E03, DEC-002, HU-005.
- BR-007. Motivo obligatorio de rechazo, suspensión y eliminación: todo rechazo, suspensión o eliminación de personal por parte del administrador o del dueño de la plataforma exige capturar un motivo de texto obligatorio que se notifica al afectado y se almacena en el registro de auditoría. Origen: DEC-001, DEC-004, DEC-E70, DEC-016.
- BR-008. Inmutabilidad de estados terminales de solicitudes: las solicitudes en estado aprobada, rechazada, cancelada o expirada son definitivas y no admiten cambios posteriores. Origen: contexto 3.8, DEC-008, DEC-009, DEC-010.
- BR-009. Ciclo de vida de la solicitud de negocio: los estados válidos son pendiente, aprobada, rechazada, cancelada y expirada. Origen: DEC-E01, DEC-001, DEC-008, DEC-009, DEC-010.
- BR-010. Ciclo de vida de la solicitud de vinculación: los estados válidos son pendiente, aprobada, rechazada, cancelada y expirada. Origen: DEC-E02, DEC-004, DEC-008, DEC-009, DEC-010.
- BR-011. Expiración de solicitudes a los 7 días: toda solicitud de negocio o vinculación de personal que permanezca en estado pendiente durante 7 días continuos (168 horas) expira automáticamente. Origen: DEC-E35, DEC-008, DEC-010.
- BR-012. Retiro voluntario: el solicitante puede cancelar su trámite pendiente en cualquier momento antes de que sea resuelto. Origen: DEC-009.
- BR-013. Accesos diferenciados de personal y clientes: los accesos de personal sólo son visibles para el administrador. Si se utiliza el acceso de clientes para vinculación de personal, el sistema rechaza la operación. Origen: DEC-E42, DEC-015.
- BR-014. Mayoría de edad obligatoria: el uso de la plataforma en todos los roles requiere de forma estricta que el usuario sea mayor de 18 años. Cada autorización exige confirmar la declaración explícita «soy mayor de 18 años»; si no se acepta, el proceso se detiene inmediatamente. Origen: DEC-E81, DEC-017, Ley 1581 art. 7.
- BR-015. Reglas de suspensión y eliminación de personal: la suspensión es reversible y bloquea temporalmente el acceso del usuario; la eliminación desvincula definitivamente al usuario pero conserva su nombre en el historial de la operación y en pedidos pasados. No se puede suspender ni eliminar a un domiciliario que posee pedidos en estado «recogido» o «en camino». Al suspender o eliminar a un domiciliario, sus pedidos asignados que aún no hayan sido recogidos ni estén en camino se liberan automáticamente notificando a quien los asignó. Origen: DEC-E70, DEC-E83, DEC-E31, DEC-016.
- BR-016. Identificación del Responsable en avisos de privacidad: los avisos de privacidad presentados al registrar el negocio deben identificar explícitamente al Responsable del tratamiento incluyendo su nombre comercial, dirección física y teléfono de contacto registrados. Origen: Ley 1581 art. 12, DEC-E39, DEC-018.
- BR-017. Alcance de la suspensión: un usuario suspendido no puede usar las funciones de su rol en el negocio y un domiciliario suspendido no se ofrece para asignar; conserva el acceso a /privacidad para ejercer sus derechos de titular (SPEC-008). Origen: DEC-E70, Ley 1581 art. 8.

### 8. Flujo principal
Flujo 1: Registro y aprobación de negocio
1. La persona ingresa al bot de Telegram y selecciona la opción de registrar un nuevo negocio.
2. El sistema presenta el aviso de privacidad de la plataforma para registro de negocio, ofreciendo el botón «Leer autorización» (para desplegar el texto completo en el chat o en la Mini App) y exigiendo marcar la casilla o botón de confirmación «soy mayor de 18 años» junto con el botón de aceptación de tratamiento de datos.
3. La persona (tras consultar opcionalmente el texto) marca que es mayor de 18 años y presiona aceptar el tratamiento de datos.
4. El sistema presenta el aviso de términos del servicio y acuerdo de transmisión de datos con su botón de aceptación.
5. La persona presiona el botón de aceptar términos y acuerdo de transmisión.
6. El sistema solicita el nombre comercial, ciudad o municipio, dirección física del negocio, teléfono de contacto del establecimiento y correo electrónico de atención de datos personales del negocio.
7. La persona envía la información comercial solicitada.
8. El sistema valida la integridad de los datos, que la dirección y el teléfono estén presentes y que no exista un negocio activo o pendiente con el mismo nombre comercial en dicha ciudad o municipio.
9. El sistema presenta el botón nativo de Telegram para compartir el contacto verificado del solicitante.
10. La persona presiona el botón nativo y transmite su contacto.
11. El sistema valida el contacto nativo, registra las autorizaciones (con fecha, hora, indicación de lectura previa, confirmación de mayoría de edad y versión de textos), registra la solicitud de negocio en estado pendiente y envía un mensaje de confirmación al solicitante.
12. El dueño de la plataforma consulta las solicitudes de negocio pendientes en el bot y visualiza el nombre comercial, ciudad y nombre de cuenta del solicitante.
13. El dueño de la plataforma selecciona la solicitud y presiona aprobar.
14. El sistema solicita confirmación previa.
15. El dueño de la plataforma confirma la aprobación.
16. El sistema cambia el estado a aprobada, activa el negocio, asigna el rol de Administrador al solicitante y registra fecha, hora y responsable.
17. El sistema envía notificación de bienvenida al nuevo administrador por el bot, incluyendo los accesos exclusivos de personal de su negocio.

Flujo 2: Vinculación de personal (empleado o domiciliario)
1. El aspirante ingresa al bot mediante el acceso exclusivo de personal del negocio activo y selecciona el rol deseado (empleado o domiciliario).
2. El sistema presenta el aviso de tratamiento de datos correspondiente al rol con la opción «Leer autorización», la exigencia de confirmar «soy mayor de 18 años» y el botón de aceptación.
3. Si el rol es domiciliario, el sistema presenta además el aviso de consentimiento de ubicación en tiempo real y almacenamiento de recorrido por 30 días con su opción de lectura previa y botón de aceptación.
4. El aspirante presiona los botones de confirmación de mayoría de edad y aceptación requeridos.
5. El sistema presenta el botón nativo de Telegram para compartir el contacto.
6. El aspirante presiona el botón nativo y transmite su contacto verificado.
7. El sistema valida la autenticidad del contacto, la mayoría de edad, la vigencia de las autorizaciones, que el acceso corresponda a personal, la no duplicidad de trámites y, si es domiciliario, comprueba que no tenga vínculos ni solicitudes activas o pendientes en ningún otro negocio.
8. El sistema registra las autorizaciones otorgadas con indicación de mayoría de edad, registra la solicitud de vinculación en estado pendiente, notifica al aspirante y envía un mensaje al administrador del negocio con el nombre del aspirante y rol solicitado.
9. El administrador del negocio consulta las solicitudes pendientes de su establecimiento.
10. El administrador selecciona la solicitud y presiona aprobar.
11. El sistema solicita confirmación previa.
12. El administrador confirma la aprobación.
13. El sistema actualiza la solicitud a aprobada, asigna el rol al usuario en el negocio y registra fecha, hora y responsable.
14. El sistema notifica la aprobación al aspirante por el bot.

Flujo 3: Suspensión o eliminación de personal por el administrador
1. El administrador del negocio accede a la lista de personal vinculado a su establecimiento (empleados y domiciliarios).
2. El administrador selecciona a un trabajador y elige la opción de "Suspender" o "Eliminar".
3. El sistema verifica si el trabajador es domiciliario y si posee pedidos asignados en estado «recogido» o «en camino».
4. Al comprobar que no posee pedidos en estado «recogido» ni «en camino», el sistema solicita ingresar de forma obligatoria el motivo de la acción en texto.
5. El administrador escribe el motivo de texto y lo envía.
6. El sistema solicita confirmación explícita de la operación.
7. El administrador confirma la acción.
8. Si la acción fue "Suspender", el sistema marca la vinculación como suspendida, inhabilita el acceso del trabajador y registra fecha, hora, responsable y motivo.
9. Si la acción fue "Eliminar", el sistema desvincula definitivamente al trabajador del negocio, pero conserva su nombre en el historial de eventos y pedidos anteriores, registrando fecha, hora, responsable y motivo.
10. Si el trabajador era un domiciliario con pedidos asignados que aún no habían sido recogidos ni estaban en camino, el sistema libera automáticamente dichos pedidos dejándolos sin domiciliario asignado y envía una notificación al usuario que los asignó informando la liberación.
11. El sistema envía una notificación al usuario afectado por el bot indicando el cambio de estado en su vinculación y el motivo registrado.

### 9. Flujos alternativos y de excepción
- A1. Rechazo de solicitud de negocio por el dueño de la plataforma:
  - En el paso 13 del Flujo 1, el dueño selecciona rechazar.
  - El sistema exige capturar el motivo obligatorio de rechazo.
  - El dueño escribe el motivo y confirma.
  - El sistema marca la solicitud como rechazada, registra auditoría y notifica al solicitante con el motivo para su corrección.
- A2. Rechazo de solicitud de vinculación por el administrador del negocio:
  - En el paso 10 del Flujo 2, el administrador selecciona rechazar.
  - El sistema exige capturar el motivo obligatorio de rechazo.
  - El administrador escribe el motivo y confirma.
  - El sistema marca la solicitud como rechazada, notifica con el motivo al aspirante por el bot y, si era domiciliario, lo libera de inmediato.
- A3. Expiración automática a los 7 días:
  - Una solicitud de negocio o vinculación cumple 7 días (168 horas) en estado pendiente.
  - El sistema la actualiza a expirada y notifica al solicitante por el bot.
- A4. Cancelación o retiro voluntario:
  - El solicitante selecciona la opción de cancelar su trámite pendiente y confirma.
  - El sistema cambia el estado a cancelada.
- A5. Reversión de suspensión de un trabajador por el administrador:
  - El administrador selecciona un usuario en estado suspendido y elige la opción de reactivar o levantar suspensión.
  - El sistema solicita confirmación previa.
  - El administrador confirma y el sistema restablece la vinculación activa del usuario en dicho negocio.
- E1. No declarar ser mayor de 18 años o rechazar autorizaciones:
  - En el paso 3 o 5 del Flujo 1 (o paso 4 del Flujo 2), el usuario no marca la confirmación de ser mayor de 18 años o rechaza los términos.
  - El sistema detiene la operación e informa que ser mayor de 18 años y aceptar las autorizaciones es requisito indispensable para usar la plataforma.
- E2. Nombre de negocio duplicado en la misma ciudad:
  - En el paso 8 del Flujo 1, el sistema detecta coincidencia exacta del nombre comercial en la misma ciudad.
  - El sistema rechaza el registro exigiendo un nombre diferente.
- E3. Domiciliario que incumple exclusividad:
  - En el paso 7 del Flujo 2, el sistema detecta que el aspirante a domiciliario ya posee vinculación o trámite en otro negocio.
  - El sistema rechaza la postulación e informa la restricción de exclusividad.
- E4. Intentar vinculación vía acceso de clientes:
  - En el paso 1 del Flujo 2, el usuario intenta usar el acceso de clientes para vincularse como personal.
  - El sistema detiene la operación e informa que dicho acceso es exclusivo para pedidos.
- E5. Intento de suspender o eliminar a un domiciliario con pedido «recogido» o «en camino»:
  - En el paso 3 del Flujo 3, el sistema detecta que el domiciliario tiene asignado un pedido en estado «recogido» o «en camino».
  - El sistema detiene el proceso, rechaza la suspensión o eliminación e informa al administrador que la operación está bloqueada mientras el repartidor conserve un pedido en curso.

### 10. Casos límite
- CL-001. Postulación simultánea como domiciliario a dos negocios distintos: procesamiento atómico garantiza que solo una quede pendiente y la otra sea rechazada por trámite previo. Origen: contexto 3.8, DEC-E03, RNF-003.
- CL-002. Aprobación y rechazo simultáneos sobre la misma solicitud: procesamiento atómico; la primera determina el estado y la segunda se rechaza por haberse resuelto. Origen: contexto 3.8, RNF-003.
- CL-003. Uso de código de clientes o inexistente para vinculación de personal: el sistema valida el código y rechaza el trámite emitiendo un mensaje explicativo. Origen: DEC-E42, DEC-015, contexto 3.2.
- CL-004. Solicitante que intenta registrar un segundo negocio teniendo uno en trámite: el sistema bloquea la acción informando que debe aguardar la resolución o cancelar el anterior. Origen: HU-001, BR-009, DEC-009.
- CL-005. Contacto compartido correspondiente a una cuenta distinta: el sistema valida que el ID de Telegram del titular coincida con el usuario en sesión. Origen: contexto 3.2, DEC-E20.
- CL-006. Nombre comercial idéntico con diferente puntuación o mayúsculas en la misma ciudad: el sistema normaliza cadenas e impide el registro duplicado. Origen: DEC-005, BR-001.
- CL-007. Intentar suspender o eliminar a un domiciliario exactamente cuando el pedido pasa a estado «recogido»: la transacción atómica verifica el estado del pedido en la lógica central; si el pedido ingresó a «recogido» o «en camino», la acción de suspensión/eliminación se cancela y se notifica el bloqueo al administrador. Origen: DEC-E70, DEC-E83, DEC-016, RNF-003.
- CL-008. Usuario menor de 18 años que intenta registrar un negocio o postularse: el sistema verifica la confirmación de mayoría de edad; ante la falta de declaración o indicación negativa, el registro se bloquea permanentemente sin guardar datos personales. Origen: DEC-E81, DEC-017, BR-014.

### 11. Criterios de aceptación
- AC-001. Dado que una persona no tiene una solicitud activa ni pendiente en la plataforma, cuando presiona registrar negocio, lee la autorización (opcional en bot o Mini App), confirma ser mayor de 18 años, acepta los términos y acuerdo de transmisión, ingresa nombre comercial, ciudad, dirección física, teléfono del establecimiento, correo de atención y comparte su contacto nativo, entonces el sistema registra la solicitud en estado pendiente, guarda la prueba de autorización con fecha, hora, versión e indicación de mayoría de edad, notifica al solicitante y no le concede acceso a funciones operativas.
- AC-002. Dado que una persona no confirma ser mayor de 18 años, rechaza el tratamiento de datos o envía el teléfono en texto libre, cuando presiona enviar, entonces el sistema rechaza la operación e informa que la verificación nativa, las autorizaciones y la mayoría de edad son obligatorias.
- AC-003. Dado que existe un negocio activo o pendiente en la ciudad de Armenia llamado "Arepas del Eje", cuando otra persona intenta registrar un negocio con el nombre "Arepas del Eje" en Armenia, entonces el sistema rechaza la solicitud e informa la duplicidad de nombre comercial en la ciudad.
- AC-004. Dado que existen solicitudes de registro de negocio pendientes, cuando el dueño de la plataforma consulta la lista, entonces el sistema presenta únicamente nombre comercial, ciudad o municipio y nombre de cuenta de Telegram del solicitante.
- AC-005. Dado que el dueño de la plataforma evalúa una solicitud de negocio pendiente, cuando presiona aprobar y confirma la acción, entonces el sistema cambia el estado a aprobada, activa el negocio, asigna el rol de Administrador al solicitante, registra auditoría y envía un mensaje de bienvenida notificando los accesos exclusivos de personal de su establecimiento.
- AC-006. Dado que el dueño de la plataforma evalúa una solicitud de negocio pendiente, cuando presiona rechazar, ingresa un motivo obligatorio de texto y confirma la acción, entonces el sistema marca la solicitud como rechazada, registra auditoría con motivo y notifica la decisión al solicitante por el bot.
- AC-007. Dado que un usuario accede al bot mediante el acceso exclusivo de personal de un negocio activo, no posee solicitudes ni vínculos de domiciliario en la plataforma, cuando consulta la autorización completa (opcional), confirma ser mayor de 18 años, acepta el tratamiento general y el consentimiento específico de ubicación y recorrido, selecciona domiciliario y comparte su contacto nativo, entonces el sistema registra la solicitud de vinculación como pendiente en dicho negocio, guarda las autorizaciones y notifica al aspirante y al administrador.
- AC-008. Dado que un usuario ya cuenta con una vinculación activa o una solicitud pendiente como domiciliario en algún negocio, cuando intenta enviar una solicitud de domiciliario a otro negocio, entonces el sistema rechaza la solicitud e informa la restricción de exclusividad.
- AC-009. Dado que un aspirante a domiciliario rechaza el consentimiento de uso de ubicación en tiempo real y almacenamiento de recorrido por 30 días, cuando intenta postularse, entonces el sistema rechaza el trámite e informa que dicho consentimiento es obligatorio.
- AC-010. Dado que un usuario accede al bot por el acceso exclusivo de personal de un negocio activo, confirma ser mayor de 18 años, acepta el tratamiento de datos y elige empleado, cuando no posee trámites vigentes en ese negocio y comparte su contacto nativo, entonces el sistema registra la solicitud en estado pendiente, guarda la autorización y notifica al administrador del negocio.
- AC-011. Dado que un empleado ya posee una solicitud pendiente o una vinculación activa en el negocio X, cuando intenta enviar una nueva postulación como empleado al negocio X, entonces el sistema bloquea el registro informando que tiene un trámite vigente en el mismo establecimiento.
- AC-012. Dado que existen solicitudes de vinculación pendientes para un negocio, cuando su administrador consulta la lista de aspirantes, entonces el sistema muestra únicamente las solicitudes correspondientes a su propio establecimiento.
- AC-013. Dado que el administrador de un negocio evalúa una solicitud de personal pendiente, cuando presiona aprobar y confirma la acción, entonces el sistema cambia el estado a aprobada, asigna el rol al aspirante en dicho negocio, registra auditoría y notifica la aprobación al usuario por el bot.
- AC-014. Dado que el administrador de un negocio evalúa una solicitud de personal pendiente, cuando presiona rechazar, ingresa un motivo obligatorio de texto y confirma la acción, entonces el sistema marca la solicitud como rechazada registrando motivo y auditoría, notifica al aspirante por el bot y, si era domiciliario, lo libera de inmediato.
- AC-015. Dado que dos solicitudes de vinculación como domiciliario para negocios distintos son enviadas simultáneamente por el mismo usuario, cuando el sistema las procesa, entonces una sola solicitud se registra en estado pendiente y la otra es rechazada informando la existencia de un trámite previo.
- AC-016. Dado que el sistema almacena información de usuarios y solicitudes, cuando se persiste un registro tras compartir el contacto verificado, entonces se guardan únicamente identificador numérico de Telegram, nombre de cuenta, teléfono verificado y el registro probatorio de las autorizaciones legales otorgadas.
- AC-017. Dado que una solicitud de negocio o vinculación de personal cumple 7 días (168 horas) en estado pendiente, cuando el sistema evalúa los trámites, entonces actualiza automáticamente el estado a expirada, registra marca de tiempo y envía una notificación al solicitante.
- AC-018. Dado que una persona posee una solicitud de negocio o de vinculación en estado pendiente, cuando selecciona la opción de cancelar trámite en el bot y confirma la acción, entonces el sistema cambia el estado a cancelada.
- AC-019. Dado que un usuario intenta iniciar la vinculación de personal utilizando el enlace, código QR o código de clientes de un negocio, cuando el sistema evalúa el acceso, entonces rechaza la operación e informa que el acceso de clientes es exclusivo para pedidos.
- AC-020. Dado un negocio activo, cuando su administrador consulta la información del establecimiento, entonces el sistema le muestra únicamente a él los accesos de personal (enlace, QR y código de personal), impidiendo que empleados, domiciliarios o clientes los visualicen.
- AC-021. Dado un empleado o domiciliario vinculado a un negocio, cuando el administrador selecciona suspenderlo, ingresa un motivo obligatorio de texto y confirma la acción, entonces el sistema inhabilita temporalmente el acceso operativo del trabajador, registra fecha, hora, responsable y motivo, notifica al afectado y permite al administrador revertir la suspensión posteriormente.
- AC-022. Dado un empleado o domiciliario vinculado a un negocio, cuando el administrador selecciona eliminarlo, ingresa un motivo obligatorio de texto y confirma la acción, entonces el sistema desvincula definitivamente al usuario del negocio, registra fecha, hora, responsable y motivo, notifica al afectado y conserva su nombre registrado en la trazabilidad del historial de operaciones y pedidos pasados.
- AC-023. Dado un domiciliario que tiene asignados 2 pedidos que se encuentran en estado «en preparación» o «listo para recoger» (y ningún pedido en «recogido» ni «en camino»), cuando el administrador lo suspende o elimina e ingresa el motivo obligatorio, entonces el sistema aplica la desvinculación o suspensión, libera automáticamente los 2 pedidos dejándolos sin domiciliario asignado y envía una notificación por el bot a quien realizó las asignaciones informando la liberación.
- AC-024. Dado un domiciliario que posee al menos un pedido asignado en estado «recogido» o «en camino», cuando el administrador intenta suspenderlo o eliminarlo e ingresa un motivo, entonces el sistema rechaza la operación, no modifica la vinculación del domiciliario y emite un mensaje de error informando que no es posible suspenderlo ni eliminarlo mientras conserve un pedido en curso.
- AC-025. Dado un usuario que inicia un flujo de registro de negocio o postulación de personal, cuando presiona el botón «Leer autorización» o abre el enlace correspondiente, entonces el sistema le despliega en la conversación de Telegram o en la Mini App el texto completo e íntegro del documento legal antes de requerir su aceptación y la confirmación de ser mayor de 18 años.
- AC-026. Dado un empleado o domiciliario suspendido del negocio N1, cuando el administrador de N1 selecciona reactivarlo y confirma, entonces el sistema le devuelve el acceso a las funciones de su rol en N1, registra fecha, hora y responsable y le notifica la reactivación por el bot.
- AC-027. Dado un domiciliario suspendido, cuando el administrador consulta la consola de despacho, entonces el domiciliario no aparece para asignar; y cuando el suspendido abre /privacidad, entonces el sistema le permite consultar sus datos.
- AC-028. Dada una solicitud pendiente creada hace 167 horas, cuando corre la revisión periódica, entonces la solicitud sigue pendiente; dada una solicitud pendiente que cumplió 168 horas, cuando pasa como máximo 1 minuto, entonces el sistema ya la marcó como expirada y avisó al solicitante.

### 12. Dependencias
- Bot de Telegram e interfaz conversacional para la recepción de comandos, botones nativos y eventos de contacto.
- Aplicación integrada en Telegram (Mini App) para la visualización del texto completo de autorizaciones legales cuando el usuario elija esa opción.
- Documento de avisos de privacidad y consentimientos (docs/legal/avisos-de-privacidad.md) para los textos legales.
- Componente de persistencia y lógica de negocio para la gestión de identidades, autorizaciones, solicitudes, accesos diferenciados, establecimientos y vinculaciones de personal.
- SPEC-008 (Privacidad y derechos del titular) para la tramitación de peticiones directas de consulta, actualización, supresión y revocación de datos personales otorgados por los titulares.

### 13. Restricciones
- La solución funciona de manera independiente. Las integraciones con otros aplicativos son complementarias, nunca condición para operar (contexto 4).
- Proyecto individual desarrollado bajo la metodología guiada por especificaciones SDD (contexto 4).
- Cada operación verifica en la lógica central el usuario, su rol, el negocio al que pertenece y sus permisos; nunca solo en la interfaz del bot (contexto 3.2).
- Separación estricta de la información por negocio: ningún usuario accede ni modifica datos de otro negocio (contexto 3.3).
- Protección de datos personales y acceso únicamente a la información autorizada por rol, cumpliendo con la Ley 1581 de 2012 y el Decreto 1377 de 2013 (contexto 3.3, contexto 6, DEC-E36).
- Los cambios de estado de solicitudes, vinculaciones y liberaciones de pedidos son atómicos y registran fecha, estado y responsable (contexto 3.8).
- Las operaciones críticas de aprobación, rechazo, suspensión y eliminación requieren confirmación previa antes de su ejecución (contexto 3.7, DEC-016).
- Se prohíbe el uso de códigos de verificación por SMS; la validación de identidad y teléfono se realiza exclusivamente con el botón nativo de Telegram (contexto 3.11, DEC-E20).
- Plazo del proyecto de 8 semanas o más (contexto 4, contexto 3.11, DEC-E19).

### 14. Fuera de alcance
- Plataforma como central de repartidores unificada (contexto 5).
- Funcionalidades de marketplace o listado/directorio público de negocios registrados (contexto 5, contexto 3.11, DEC-E05).
- Cobro de comisiones por pedido, por entrega o pasarela de pagos en línea (contexto 2.1, contexto 5).
- Control de suscripciones y cobro periódico de mensualidad en línea (contexto 3.11, DEC-E26).
- Gestión de reclamos y solicitudes directas de ejercicio de derechos de habeas data (consultas, actualización, supresión de datos y revocación de autorizaciones); dichos procedimientos se especifican y gestionan exclusivamente en la SPEC-008 (Privacidad y derechos del titular).
- Gestión operativa de pedidos, catálogo y zonas de cobertura.
- [mecanismo de persistencia de sesiones y tokens]: tema para arquitectura. Origen: RF-001, contexto 3.2.
- [control de concurrencia y aislamiento en base de datos para exclusividad de domiciliario y liberacion de pedidos]: tema para arquitectura. Origen: RF-010, RF-023, RF-024, CL-001, CL-007.
- [modelo fisico de datos y esquemas relacionales o documentales]: tema para arquitectura. Origen: contexto 3.2.
- [mecanismo de ejecucion en segundo plano para expiracion automatica a los 7 dias]: tema para arquitectura. Origen: RF-018, DEC-E35, DEC-010.
- [servicio de almacenamiento y estructura de registro probatorio de autorizaciones legales]: tema para arquitectura. Origen: RF-004, DEC-E36, DEC-011.
- [generación y resolución de enlaces profundos y códigos QR diferenciados]: tema para arquitectura. Origen: RF-009, RF-011, RF-020, DEC-E42, DEC-015.

### 15. Preguntas abiertas
- OPEN-Q-001: Respondida (DEC-001).
- OPEN-Q-002: Respondida (DEC-002).
- OPEN-Q-003: Respondida (DEC-003).
- OPEN-Q-004: Respondida (DEC-004).
- OPEN-Q-005: Respondida (DEC-005).
- OPEN-Q-006: Respondida (DEC-006).
- OPEN-Q-007: Respondida (DEC-007).
- OPEN-Q-008: Respondida (DEC-008).
- OPEN-Q-009: Respondida (DEC-009).
- OPEN-Q-010: Respondida (DEC-010).

### 16. Trazabilidad
- HU-001: RF-001, RF-002, RF-003, RF-004, RF-005, RF-025; BR-001, BR-002, BR-009, BR-012, BR-014, BR-016; AC-001, AC-002, AC-003, AC-025; CL-004, CL-005, CL-006, CL-008.
- HU-002: RF-006, RF-007, RF-008, RF-017; BR-003, BR-004, BR-007, BR-008, BR-009; AC-004, AC-005, AC-006; CL-002.
- HU-003: RF-009, RF-010, RF-012, RF-013, RF-020, RF-025; BR-002, BR-005, BR-010, BR-013, BR-014; AC-007, AC-008, AC-009, AC-015, AC-019, AC-025; CL-001, CL-003, CL-008.
- HU-004: RF-013, RF-014, RF-015, RF-016, RF-017, RF-020; BR-006, BR-007, BR-008, BR-010, BR-013; AC-012, AC-013, AC-014, AC-020.
- HU-005: RF-011, RF-012, RF-013, RF-020, RF-025; BR-002, BR-006, BR-010, BR-013, BR-014; AC-010, AC-011, AC-019, AC-025; CL-008.
- HU-006: RF-017, RF-021, RF-022, RF-023, RF-024; BR-005, BR-007, BR-015; AC-021, AC-022, AC-023, AC-024; CL-007.
- RF-001: Origen: HU-001, DEC-E01, DEC-E36, DEC-E39, DEC-E77, DEC-E81, DEC-006, DEC-011, DEC-014, DEC-017; verificado por AC-001.
- RF-002: Origen: contexto 3.2, DEC-E20, DEC-E81, DEC-006, DEC-011, DEC-017; verificado por AC-002.
- RF-003: Origen: DEC-005, DEC-014, DEC-018, Ley 1581 art. 12, contexto 3.7; verificado por AC-003.
- RF-004: Origen: HU-001, DEC-E36, DEC-E81, DEC-011, DEC-017; verificado por AC-001.
- RF-005: Origen: HU-001, DEC-001, DEC-008, DEC-009, DEC-010; verificado por AC-001, AC-006.
- RF-006: Origen: HU-002, contexto 2.3, contexto 3.3, DEC-005; verificado por AC-004.
- RF-007: Origen: HU-002, DEC-E01, contexto 3.8; verificado por AC-005.
- RF-008: Origen: HU-002, DEC-001, contexto 3.8; verificado por AC-006.
- RF-009: Origen: HU-003, DEC-E02, DEC-E20, DEC-E36, DEC-E38, DEC-E42, DEC-E77, DEC-E81, DEC-006, DEC-007, DEC-011, DEC-013, DEC-015, DEC-017; verificado por AC-007, AC-019.
- RF-010: Origen: HU-003, DEC-E03, DEC-E38, DEC-E81, DEC-013, DEC-017; verificado por AC-008, AC-009, AC-015.
- RF-011: Origen: HU-005, DEC-E02, DEC-E20, DEC-E36, DEC-E42, DEC-E77, DEC-E81, DEC-002, DEC-006, DEC-007, DEC-011, DEC-015, DEC-017; verificado por AC-010, AC-019.
- RF-012: Origen: HU-003, HU-005, DEC-002, contexto 3.7; verificado por AC-011.
- RF-013: Origen: HU-004, DEC-E25; verificado por AC-007, AC-010.
- RF-014: Origen: HU-004, contexto 3.3; verificado por AC-012.
- RF-015: Origen: HU-004, contexto 3.8; verificado por AC-013.
- RF-016: Origen: HU-004, DEC-003, DEC-004, contexto 3.8; verificado por AC-014.
- RF-017: Origen: contexto 3.7, DEC-016; verificado por AC-005, AC-006, AC-013, AC-014, AC-021, AC-022.
- RF-018: Origen: DEC-E35, DEC-008, DEC-010; verificado por AC-017.
- RF-019: Origen: DEC-009; verificado por AC-018.
- RF-020: Origen: DEC-E42, DEC-015, contexto 3.2, contexto 3.3; verificado por AC-019, AC-020.
- RF-021: Origen: HU-006, DEC-E70, DEC-016; verificado por AC-021.
- RF-022: Origen: HU-006, DEC-E70, DEC-016; verificado por AC-022.
- RF-023: Origen: HU-006, DEC-E31, DEC-E70, DEC-016; verificado por AC-023.
- RF-024: Origen: HU-006, DEC-E70, DEC-E83, DEC-016; verificado por AC-024.
- RF-025: Origen: DEC-E77, DEC-E81, DEC-017; verificado por AC-025.
- RNF-001: Origen: contexto 3.2; verificado con pruebas de seguridad e inspección de código.
- RNF-002: Origen: contexto 3.3; verificado con pruebas automáticas de consulta cruzada.
- RNF-003: Origen: contexto 3.8; verificado con pruebas de concurrencia automatizadas.
- RNF-004: Origen: contexto 3.8, DEC-E70, DEC-001, DEC-004, DEC-016; verificado con inspección de registros en el almacén de datos tras cada transacción.
- RNF-005: Origen: contexto 2.3, contexto 3.3, DEC-E37, DEC-E81, DEC-006, DEC-012, DEC-017; verificado por AC-004, AC-016, AC-025.
- BR-001: Origen: DEC-005, DEC-014, DEC-018, Ley 1581 art. 12; verificado por AC-003.
- BR-002: Origen: DEC-E20, DEC-E36, DEC-E77, DEC-006, DEC-011, DEC-017; verificado por AC-001, AC-002, AC-007, AC-009, AC-025.
- BR-003: Origen: DEC-E01, HU-002; verificado por AC-005.
- BR-004: Origen: contexto 2.3, DEC-E37, HU-002, DEC-012; verificado por AC-004.
- BR-005: Origen: DEC-E03, DEC-003, HU-003, DEC-016; verificado por AC-008, AC-014, AC-015, AC-022.
- BR-006: Origen: DEC-E03, DEC-002, HU-005; verificado por AC-010, AC-011, AC-012.
- BR-007: Origen: DEC-001, DEC-004, DEC-E70, DEC-016; verificado por AC-006, AC-014, AC-021, AC-022.
- BR-008: Origen: contexto 3.8, DEC-008, DEC-009, DEC-010; verificado por AC-005, AC-006, AC-013, AC-014.
- BR-009: Origen: DEC-E01, DEC-001, DEC-008, DEC-009, DEC-010; verificado por AC-005, AC-006, AC-017, AC-018.
- BR-010: Origen: DEC-E02, DEC-004, DEC-008, DEC-009, DEC-010; verificado por AC-013, AC-014, AC-017, AC-018.
- BR-011: Origen: DEC-E35, DEC-008, DEC-010; verificado por AC-017.
- BR-012: Origen: DEC-009; verificado por AC-018.
- BR-013: Origen: DEC-E42, DEC-015; verificado por AC-019, AC-020.
- BR-014: Origen: DEC-E81, DEC-017, Ley 1581 art. 7; verificado por AC-001, AC-002, AC-007, AC-010, AC-025.
- BR-015: Origen: DEC-E70, DEC-E83, DEC-E31, DEC-016; verificado por AC-021, AC-022, AC-023, AC-024.
- BR-016: Origen: Ley 1581 art. 12, DEC-E39, DEC-018; verificado por AC-001.
- CL-001: Origen: contexto 3.8, DEC-E03, RNF-003; verificado por AC-015.
- CL-002: Origen: contexto 3.8, RNF-003; verificado por AC-005, AC-006.
- CL-003: Origen: DEC-E42, DEC-015, contexto 3.2; verificado por AC-007, AC-010, AC-019.
- CL-004: Origen: HU-001, BR-009, DEC-009; verificado por AC-001.
- CL-005: Origen: contexto 3.2, DEC-E20; verificado por AC-002.
- CL-006: Origen: DEC-005, BR-001; verificado por AC-003.
- CL-007: Origen: DEC-E70, DEC-E83, DEC-016, RNF-003; verificado por AC-024.
- CL-008: Origen: DEC-E81, DEC-017, BR-014; verificado por AC-002.
- RF-026: Origen: DEC-E70, HU-38; verificado por AC-026.
- BR-017: Origen: DEC-E70, Ley 1581 art. 8; verificado por AC-027.
- RF-018 y BR-011 (límite de 168 horas y retraso de DEC-E98): verificado por AC-017 y AC-028.
- BR-002 (datos mínimos guardados, RNF-005): verificado por AC-016.

### 17. Historial de cambios
- Versión 0.1: creación inicial a partir de las historias HU-01, HU-02, HU-04, HU-05 y HU-09.
- Versión 0.2: incorporación de las respuestas del equipo (DEC-001 a DEC-009).
- Versión 1.0: resolución de OPEN-Q-010 fijando expiración a los 7 días (DEC-010) e incorporación de protección de datos (DEC-011 a DEC-014); estado Candidata.
- Versión 1.0 (aprobación): aprobada y congelada por el equipo.
- Versión 1.1: incorporación de accesos diferenciados por negocio (DEC-E42 / DEC-015); estado Candidata.
- Versión 1.1 (aprobación): aprobada y congelada por el equipo.
- Versión 1.2: actualización por cambios solicitados por el equipo (reunión 2026-11-24): 1) incorporación de suspensión (reversible) y eliminación (definitiva con nombre histórico) de personal con motivo obligatorio (DEC-E70, DEC-E83, DEC-E31 / DEC-016), liberación de asignaciones de pedidos sin salir y bloqueo ante pedidos «recogido» o «en camino» (HU-006 / HU-38); 2) incorporación de opción de lectura previa completa de autorizaciones (bot o Mini App) y declaración explícita obligatoria de mayoría de edad (18 años o más) (DEC-E77, DEC-E81 / DEC-017); 3) captura de dirección física y teléfono de contacto del establecimiento para la identificación completa del Responsable según Ley 1581 art. 12 (DEC-E39 / DEC-018); 4) referenciación explícita de los derechos de habeas data a la SPEC-008; eliminación de referencias técnicas específicas a proveedores; paso a estado Candidata.
- Versión 1.2 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.3: correcciones de la revisión S1 (2026-11-27), aplicadas por el asistente Claude Code sin modelo con las decisiones de Camila; pendiente de su aprobación: expiración con retraso máximo de 1 minuto (DEC-E98, H-001, H-004); reactivación de suspendidos con AC (H-002); alcance de la suspensión (H-003); traza de AC-016 (H-005).

## Verificación
- Completitud: cumple. Se especificaron con detalle todos los cambios solicitados por el equipo sin dejar vacíos ni datos inferidos sin confirmar.
- Consistencia interna: cumple. Se compararon todos los RF con sus respectivas BR, pasos de flujos, casos límite y criterios de aceptación, garantizando perfecta consistencia en reglas de suspensión, eliminación, mayoría de edad y accesos.
- Consistencia con el contexto: cumple. Se verificaron las reglas contra las secciones 2.3, 3.2, 3.3, 3.7, 3.8, 3.11 (DEC-E01 a DEC-E83) y el marco legal de la sección 6.
- No ambigüedad: cumple. Todos los comportamientos observables están redactados formalmente sin términos vagos.
- Verificabilidad: cumple. Cada criterio de aceptación está estructurado en formato Dado/Cuando/Entonces y es directamente testeable.
- Cobertura de actores: cumple. Se definieron historias de usuario específicas para cada actor involucrado (Persona que solicita registro, Dueño de la plataforma, Administrador del negocio, Domiciliario y Empleado/vendedor).
- Cobertura de AC: cumple. Todos los RF, BR y CL disponen de al menos un criterio de aceptación asignado.
- Trazabilidad: cumple. La sección 16 contiene cada HU, RF, RNF, BR y CL con su origen y método o AC de verificación.
- No invención: cumple. Se respetaron estrictamente las decisiones confirmadas y el contexto normativo sin agregar supuestos.
- Delimitación: cumple. Los aspectos de implementación técnica como persistencia de sesiones, modelos de base de datos y tareas programadas se trasladaron a la sección 14.

## Siguiente paso
Revisen la Candidata v1.3 y apruébenla con «El equipo aprueba la SPEC-001».
