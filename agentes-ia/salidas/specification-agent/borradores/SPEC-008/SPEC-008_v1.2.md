<!--
Agente: Specification Agent
Proveedor: ninguno
Modelo: ninguno (corrección manual sin modelo)
Fecha: 2026-11-27
Petición: Correcciones de la revisión S1 de SPEC-008: marca «reclamo en trámite» dentro de los 2 días hábiles (H-001); días hábiles sin festivos (DEC-E104, H-002); fin de la relación (DEC-E105, H-003); reclamo negado (DEC-E106, H-004); trámites de clientes sin Telegram por correo (DEC-E109); límites con fechas concretas (H-006).
-->

# SPEC-008. Privacidad y derechos del titular - Versión 1.2

Estado: Candidata
Modo: Cambio (correcciones de la revisión S1, sin modelo)
Necesidad original: "SPEC-008. EPIC-006. Especifica la privacidad y los derechos del titular para todos los actores (cualquier rol): lectura completa de cada autorización antes de aceptarla y declaración de mayoría de edad (HU-47, DEC-E77, DEC-E81); consulta gratuita de los propios datos y de las autorizaciones aceptadas con copia del texto exacto (HU-48); consultas (10 días hábiles, prorrogables 5) y reclamos de corrección, supresión o revocación (15 días hábiles, prorrogables 8) con código de trámite (HU-49); atención por el Responsable según DEC-E37: el negocio para sus clientes y el dueño de la plataforma para administradores, empleados y domiciliarios, que solo ve los datos del titular que reclama (HU-50, DEC-E84); marca «reclamo en trámite» en 2 días hábiles, requerimiento de reclamo incompleto en 5 días, desistimiento a los 2 meses, respuesta y aplicación de la decisión; si hay un pedido en curso, la supresión o revocación se aplica al terminarlo (DEC-E85). Base: contexto sección 6 (Ley 1581 de 2012 y Decreto 1377 de 2013). El plazo de conservación después de terminar la relación sigue abierto (vacío 1): déjalo como OPEN-Q. Las decisiones están en el contexto 3.11 (DEC-E66 a DEC-E85). Conserva todo lo aprobado que no cambie, actualiza el análisis de impacto y la trazabilidad, sin términos técnicos ni proveedores (no nombres Mapbox, Vercel ni tecnologías). Si algo no está decidido, déjalo como OPEN-Q; no lo inventes."
Épica: EPIC-006

## Análisis
- Objetivo: Garantizar el ejercicio pleno del derecho fundamental de habeas data y la protección de datos personales para todos los actores del sistema (clientes, administradores, empleados y domiciliarios) conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013, regulando la lectura completa previa de autorizaciones, la declaración de mayoría de edad (+18), la consulta gratuita de datos y autorizaciones otorgadas, el trámite legal de consultas y reclamos por el bot (`/privacidad`) dirigidos a su Responsable correspondiente (el negocio para sus clientes; el dueño de la plataforma para personal y administradores, únicamente sobre los datos del titular reclamante), el manejo de prórrogas y reclamos incompletos, la conservación por 1 año tras terminar la relación con anonimización posterior de pedidos, y el diferimiento de supresión o revocación en servicios en curso.
- Alcance inicial: Presentación previa y completa del texto de autorización; validación de la declaración explícita de mayoría de edad; consulta gratuita de datos guardados e historial de autorizaciones (fecha, hora y versión); entrega de copias exactas del texto aceptado; radicación por el bot (`/privacidad`) de consultas (10 días hábiles, prorrogables 5) y reclamos de corrección, supresión o revocación (15 días hábiles, prorrogables 8) con código de trámite consecutivo; notificación automática al Responsable (Dueño de la plataforma para personal/administradores; Administrador del negocio para clientes); inclusión de la marca «reclamo en trámite» en 2 días hábiles; gestión de reclamos incompletos en 5 días hábiles con plazo de 2 meses para desistimiento; registro de prórrogas justificadas con aviso al titular; conservación de datos durante la relación y 1 año después; anonimización de pedidos al vencer la conservación (incluyendo dirección y teléfono de pedidos registrados por el negocio); aplicación efectiva de corrección, supresión o revocación; diferimiento si existe un pedido en curso (DEC-E85); y restricción de acceso a la gestión de reclamos para roles no autorizados.
- Actores: Titular de datos personales (Administrador del negocio, Empleado o vendedor, Domiciliario o Cliente), Responsable del tratamiento (Dueño de la plataforma para personal y administradores; Administrador del negocio para sus clientes).
- Contexto aplicable: Secciones 2.3, 3.2, 3.3, 6 (Ley 1581 de 2012 y Decreto 1377 de 2013) y decisiones DEC-E36, DEC-E37, DEC-E38, DEC-E39, DEC-E67, DEC-E71, DEC-E77, DEC-E81, DEC-E84, DEC-E85, DEC-E87, DEC-E88, DEC-E89.

## Modelo de dominio
- Titular de datos personales: Persona natural (Administrador, Empleado, Domiciliario o Cliente) que interactúa con el sistema y cuyos datos personales son objeto de tratamiento. Debe ser mayor de 18 años. Origen: contexto 2.3, DEC-E81.
- Registro de Autorización: Registro probatorio del consentimiento otorgado de forma previa, expresa e informada por un Titular. Pertenece a un Titular y a un Responsable; contiene la versión del texto legal exhibido, fecha, hora y la confirmación explícita de mayoría de edad. Origen: DEC-E36, DEC-E77, DEC-E81, Ley 1581 art. 9.
- Consulta de Habeas Data: Solicitud presentada por un Titular mediante el bot (`/privacidad`) para conocer los datos personales almacenados o el uso dado a su información. Pertenece a un Titular; posee código de trámite; es notificada y tramitada por su Responsable; plazo de respuesta de 10 días hábiles (prorrogables por 5 días hábiles con aviso justificativo al titular). Origen: HU-48, HU-49, DEC-E88, DEC-E89, Ley 1581 art. 14.
- Reclamo de Habeas Data: Solicitud formal de corrección, actualización, supresión de datos o revocación de autorización presentada por un Titular mediante el bot (`/privacidad`). Pertenece a un Titular; genera código de trámite único; es notificada a su Responsable (DEC-E37, DEC-E84, DEC-E88); transita entre registrado, en trámite (marca legal a los 2 días hábiles), requerido por incompleto (plazo de 2 meses para desistimiento), prorrogado (con nueva fecha límite) y resuelto; aplica diferimiento si existe un pedido activo (DEC-E85). Origen: HU-49, HU-50, DEC-E85, DEC-E88, DEC-E89, Ley 1581 art. 15.
- Conservación y Anonimización: Estado del dato personal tras terminar la relación contractual o de servicio. Se mantiene por 1 año y luego se suprime de forma definitiva, dejando los pedidos anteriores anonimizados para historial y reportes (incluyendo dirección y teléfono en pedidos registrados por el negocio). Origen: DEC-E87, Decreto 1377 art. 11.
- Responsable del tratamiento: Entidad o persona que decide sobre la información (el Dueño de la plataforma para datos de administradores, empleados y domiciliarios; el Administrador del negocio para datos de sus clientes). Origen: DEC-E37, DEC-E84.

## Contradicciones detectadas
Ninguna.

## Análisis de impacto
- DEC-E87: Afecta a RF-014, BR-008, Flujo 3, CL-001, AC-014, trazabilidad. Define que los datos personales se conservan durante la relación y por 1 año adicional tras su finalización, tras lo cual se suprimen y los pedidos se conservan de forma anónima para historial y reportes. Aplica también a la dirección y el teléfono registrados por el negocio en pedidos manuales. Todos los elementos han sido creados y actualizados.
- DEC-E88: Afecta a RF-007, RF-008, RF-016, Flujo 2, Flujo 3, AC-006, AC-007, AC-011, trazabilidad. Especifica que los clientes radican consultas y reclamos directamente en el bot (`/privacidad`), el sistema asigna el código de trámite y notifica al administrador del negocio para su atención en el sistema. Todos los elementos han sido actualizados.
- DEC-E89: Afecta a RF-011, RF-012, BR-007, Flujo 3, Flujo A2, AC-010, AC-015, trazabilidad. Define el procedimiento cuando el Responsable usa la opción «Solicitar prórroga» (con motivo) o «Requerir subsanación» en el sistema, disparando notificaciones automáticas del bot al titular con el código, motivo y nueva fecha límite o plazo de 2 meses para desistimiento. Todos los elementos han sido actualizados.

## Preguntas de aclaración
No hay preguntas pendientes.

## Especificación

### 1. Objetivo
Permitir que cualquier Titular de datos personales (Administrador, Empleado, Domiciliario o Cliente) ejerza sus derechos de habeas data mediante la lectura completa de autorizaciones, la declaración explícita de mayoría de edad, la consulta gratuita de sus datos y autorizaciones con copia exacta, y la radicación por el bot (`/privacidad`) de consultas y reclamos identificados con código de trámite; garantizar que los reclamos sean tramitados exclusivamente por su Responsable correspondiente (el negocio para sus clientes; el dueño de la plataforma para personal y administradores, visualizando únicamente los datos del reclamante), gestionando marcas de trámite, prórrogas y requerimientos en los plazos legales, conservando la información por 1 año tras finalizar la relación con posterior anonimización de pedidos, y aplazando la supresión o revocación cuando exista un pedido en curso hasta su finalización.

### 2. Contexto
En Domiciliarios Eje se procesan datos personales de distintos actores bajo la legislación colombiana (Ley 1581 de 2012 y Decreto 1377 de 2013). La plataforma actúa como Responsable de los datos de quienes registran negocios, de los administradores, empleados y domiciliarios, mientras que cada negocio actúa como Responsable de los datos de sus clientes (actuando la plataforma como Encargada, DEC-E37). Todo usuario debe contar con la opción de leer la autorización completa antes de aceptarla (DEC-E77) y declarar explícitamente ser mayor de 18 años (DEC-E81). Los titulares presentan sus solicitudes por el bot (`/privacidad`), generando un código de trámite notificado a su Responsable (DEC-E88). La tramitación incluye marcas preventivas («reclamo en trámite»), opciones de prórroga y subsanación por el bot (DEC-E89), conservación durante 1 año tras terminar la relación con anonimización posterior de pedidos (DEC-E87) y protección de pedidos en curso mediante diferimiento (DEC-E85).

Decisiones del equipo aplicables:
- DEC-E36. Todo actor cuyos datos personales se traten da una autorización previa, expresa e informada con un botón antes de compartir sus datos; la aceptación queda registrada con fecha, hora y versión del texto, y se puede revocar. Origen: contexto 3.11.
- DEC-E37. Responsables del tratamiento: la plataforma es Responsable de los datos de los negocios, de quienes los registran y de su personal; cada negocio es Responsable de los datos de sus clientes y la plataforma actúa como Encargada. Origen: contexto 3.11.
- DEC-E67. En un pedido registrado por el negocio, el empleado marca obligatoriamente que el cliente autorizó el tratamiento de datos personales, con fecha y versión del aviso leído; el negocio es el Responsable. Origen: contexto 3.11.
- DEC-E71. El rol «dueño de la plataforma» se mantiene como está (atiende la plataforma sin ver pedidos ni clientes de negocios). Origen: contexto 3.11.
- DEC-E77. Cada autorización de datos se puede leer completa antes de aceptarla: el bot ofrece «Leer autorización» antes de «Acepto», y el texto también se puede abrir completo. Origen: contexto 3.11.
- DEC-E81. El servicio es solo para mayores de 18 años, en todos los roles. Cada autorización incluye la declaración «soy mayor de 18 años»; quien no la acepta no puede continuar. Origen: contexto 3.11.
- DEC-E84. El dueño de la plataforma atiende en el sistema los reclamos de datos de administradores, empleados y domiciliarios (la plataforma es su Responsable); solo ve los datos del titular que reclama, nunca pedidos ni clientes de los negocios. Cada negocio atiende los de sus clientes. Origen: contexto 3.11.
- DEC-E85. Si el titular pide suprimir sus datos o revocar la autorización con un pedido en curso, la solicitud se aplica al terminar el pedido (Decreto 1377 art. 9). Origen: contexto 3.11.
- DEC-E87. Los datos personales se conservan mientras dure la relación y 1 año después de terminarla; luego se suprimen y los pedidos quedan anónimos para historial y reportes. Aplica también a la dirección y el teléfono de los pedidos registrados por el negocio. Origen: contexto 3.11.
- DEC-E88. El cliente presenta sus consultas y reclamos de datos en el bot (`/privacidad`); el sistema genera el código de trámite y lo envía al administrador del negocio, que lo atiende en el sistema. Origen: contexto 3.11.
- DEC-E89. Si el Responsable usa la prórroga o pide completar un reclamo incompleto, lo hace en el sistema con un motivo («Solicitar prórroga» o «Requerir subsanación»); el bot avisa al titular con el código de trámite, el motivo y la nueva fecha límite o el plazo de 2 meses para desistimiento. Origen: contexto 3.11.

### 3. Alcance
- Despliegue de la opción de lectura completa del texto de autorización de datos personales previa a la aceptación en el bot o Mini App.
- Captura y verificación de la declaración explícita de mayoría de edad (mayor de 18 años) como requisito indispensable para almacenar cualquier registro de usuario.
- Consulta gratuita por parte del titular autenticado de sus datos personales registrados y de su historial de autorizaciones aceptadas (mostrando versión, fecha y hora).
- Generación y entrega de copia legible con el texto exacto de la autorización seleccionada por el titular.
- Control de acceso garantizado para evitar que un usuario consulte los datos de otro titular.
- Radicación por el bot (`/privacidad`) de consultas sobre datos personales con emisión de código de trámite, acuse de recibo y plazo legal de 10 días hábiles (prorrogables 5).
- Radicación por el bot (`/privacidad`) de reclamos formales para corrección, supresión de datos o revocación de autorización con asignación de código de trámite consecutivo y plazo legal de 15 días hábiles (prorrogables 8).
- Notificación automática del código de trámite y detalle del reclamo/consulta al Responsable competente (Dueño de la plataforma para personal/administradores; Administrador del negocio para clientes).
- Gestión de reclamos con aplazamiento de supresión/revocación en caso de existir un pedido activo, notificando que se aplicará al finalizar la entrega.
- Inclusión automática de la marca «reclamo en trámite» en los datos del titular dentro de los 2 días hábiles siguientes a la recepción del reclamo por el Responsable.
- Procedimiento para reclamos incompletos mediante la opción «Requerir subsanación» en el sistema, enviando notificación al titular por el bot con el motivo y la advertencia de desistimiento automático a los 2 meses.
- Registro de prórrogas legales mediante la opción «Solicitar prórroga» en el sistema, notificando al titular por el bot con el código, motivo y nueva fecha límite.
- Conservación de datos personales durante la relación y por 1 año tras su finalización; supresión posterior y anonimización de pedidos (incluyendo dirección y teléfono en pedidos registrados por el negocio).
- Restricción visual para el Dueño de la plataforma al tramitar reclamos, impidiendo el acceso a clientes, pedidos e información operativa de cualquier negocio.
- Denegación de acceso a la consola de tramitación de reclamos de datos para empleados y domiciliarios.

### 4. Actores e historias de usuario
Actores:
- Titular de datos personales: cualquier persona natural registrada en el sistema bajo los roles de Administrador del negocio, Empleado o vendedor, Domiciliario o Cliente.
- Responsable del tratamiento (Dueño de la plataforma): encargado de resolver las consultas y reclamos de habeas data de administradores, empleados y domiciliarios.
- Responsable del tratamiento (Administrador del negocio): encargado de resolver las consultas y reclamos de habeas data de los clientes de su propio establecimiento.

Historias de usuario:
- HU-001. Como Titular de datos personales (Administrador, Empleado, Domiciliario o Cliente), quiero consultar el texto completo de la autorización antes de aceptarla y declarar que soy mayor de 18 años, para otorgar un consentimiento informado y conforme con las normas de protección de datos. Origen: HU-47, DEC-E77, DEC-E81.
- HU-002. Como Titular de datos personales, quiero consultar de forma gratuita mis datos personales registrados y obtener copia de las autorizaciones que he aceptado, para ejercer mi derecho de habeas data y conocer cómo se trata mi información. Origen: HU-48, Ley 1581 art. 8, 12, Decreto 1377 art. 21.
- HU-003. Como Titular de datos personales, quiero presentar una consulta o reclamo formal en el bot (`/privacidad`) para corregir, suprimir mis datos o revocar mi autorización recibiendo un código de trámite, para solicitar el ajuste o retiro de mi información garantizando que si tengo un pedido activo la medida se aplique al terminarlo y recibiendo notificaciones sobre prórrogas o subsanaciones. Origen: HU-49, DEC-E85, DEC-E88, DEC-E89, Ley 1581 art. 14, 15.
- HU-004. Como Dueño de la plataforma (Responsable del tratamiento de personal y administradores), quiero tramitar y resolver los reclamos de datos personales de administradores, empleados y domiciliarios aplicando marcas de trámite, prórrogas y requerimientos desde el sistema, visualizando únicamente los datos del titular que reclama sin acceder a pedidos ni clientes de los negocios. Origen: HU-50, DEC-E37, DEC-E71, DEC-E84, DEC-E89, Ley 1581 art. 15.
- HU-005. Como Administrador del negocio (Responsable del tratamiento de sus clientes), quiero recibir las notificaciones de reclamos de mis clientes radicados en el bot y tramitarlos dentro de los plazos legales en el sistema, para cumplir con las obligaciones normativas sobre los datos de mi establecimiento. Origen: HU-50, DEC-E37, DEC-E88, Ley 1581 art. 15.

### 5. Requisitos funcionales
- RF-001. El sistema debe presentar al usuario la opción de leer el texto completo de la autorización de tratamiento de datos personales en el bot o en la Mini App antes de solicitar su decisión de aceptación. Origen: HU-001, DEC-E77.
- RF-002. El sistema debe requerir y validar la confirmación explícita de la declaración «soy mayor de 18 años» junto con la acción de aceptación del aviso de privacidad antes de almacenar cualquier dato personal o completar el registro del usuario. Origen: HU-001, DEC-E81.
- RF-003. El sistema debe detener el proceso de registro o vinculación y abstenerse de almacenar datos personales cuando el usuario seleccione la opción de no aceptar o no confirme ser mayor de 18 años. Origen: HU-001, DEC-E36, DEC-E81.
- RF-004. El sistema debe permitir a cualquier Titular de datos personales autenticado consultar sin costo en el bot sus datos personales registrados y la lista de autorizaciones aceptadas, indicando fecha, hora y versión del texto legal. Origen: HU-002, Ley 1581 art. 8, 12, Decreto 1377 art. 21.
- RF-005. El sistema debe entregar al Titular de datos personales una copia legible con el texto exacto aceptado en su momento cuando el usuario la solicite desde su historial de autorizaciones. Origen: HU-002, Ley 1581 art. 12 parágrafo.
- RF-006. El sistema debe restringir el acceso a las consultas de datos personales garantizando que un usuario solo pueda visualizar la información correspondiente a su propia cuenta autenticada. Origen: HU-002, contexto 3.2, contexto 3.3, Ley 1581 art. 4 f.
- RF-007. El sistema debe permitir al Titular de datos personales radicar una consulta sobre el uso de sus datos mediante el comando o opción de privacidad en el bot (`/privacidad`), registrando la solicitud, emitiendo un comprobante con el código de trámite e informando un plazo máximo de respuesta de 10 días hábiles (prorrogables por 5 días hábiles). Origen: HU-003, DEC-E88, Ley 1581 art. 14.
- RF-008. El sistema debe permitir al Titular de datos personales radicar un reclamo formal para la corrección, supresión de datos o revocación de autorización en el bot (`/privacidad`), asignando automáticamente un código de trámite único y notificando un plazo máximo de respuesta de 15 días hábiles (prorrogables por 8 días hábiles). Origen: HU-003, DEC-E88, Ley 1581 art. 15.
- RF-009. El sistema debe enviar la notificación del código de trámite y el contenido del reclamo o consulta radicada por el cliente al Administrador de su negocio, o al Dueño de la plataforma si el trámite pertenece a administradores, empleados o domiciliarios. Origen: HU-003, HU-004, HU-005, DEC-E84, DEC-E88.
- RF-010. El sistema debe verificar si el Titular que solicita supresión de datos o revocación de autorización tiene un pedido o servicio activo en curso; si existe un servicio activo, el sistema debe notificar al titular por el bot que la supresión o revocación no procede de inmediato y programar su aplicación automática al terminar el pedido. Origen: HU-003, DEC-E85, Decreto 1377 art. 9.
- RF-011. El sistema debe añadir automáticamente la marca «reclamo en trámite» a los registros de datos del titular dentro de los 2 días hábiles siguientes al recibo de un reclamo formal por el Responsable competente. Origen: HU-004, HU-005, Ley 1581 art. 15.
- RF-012. El sistema debe permitir al Responsable competente seleccionar la opción «Requerir subsanación» en el sistema ingresando un motivo dentro de los 5 días hábiles siguientes a la recepción si el reclamo resulta incompleto, enviando un mensaje automático por el bot al titular con el código de trámite, el motivo y la advertencia de que si transcurren 2 meses sin presentar la subsanación se entenderá que ha desistido. Origen: HU-004, HU-005, DEC-E89, Ley 1581 art. 15.
- RF-013. El sistema debe permitir al Responsable competente seleccionar la opción «Solicitar prórroga» en el sistema ingresando el motivo de la demora, enviando un mensaje automático por el bot al titular con el código de trámite, la justificación y la nueva fecha límite de respuesta (máximo 5 días hábiles adicionales para consultas y 8 días hábiles adicionales para reclamos). Origen: HU-004, HU-005, DEC-E89, Ley 1581 art. 14, 15.
- RF-014. El sistema debe permitir al Responsable competente registrar la respuesta al reclamo en el plazo legal (o su prórroga) y, al ser aprobada, aplicar inmediatamente la corrección, supresión o revocación solicitada, retirando la marca de «reclamo en trámite». Origen: HU-004, HU-005, Ley 1581 art. 15.
- RF-015. El sistema debe conservar los datos personales de titulares durante el tiempo que dure su relación contractual o de servicio y por un período de 1 año tras su finalización; al vencer dicho plazo, el sistema debe suprimir de forma definitiva los datos personales y mantener los pedidos anteriores anonimizados para historial y reportes (incluyendo la dirección y el teléfono registrados por el negocio en pedidos manuales). Origen: DEC-E87, Decreto 1377 art. 11.
- RF-016. El sistema debe restringir la vista de gestión de reclamos del Dueño de la plataforma para exhibir únicamente los datos personales del titular reclamante (administrador, empleado o domiciliario), impidiendo la visualización de pedidos, clientes o datos operativos de cualquier negocio. Origen: HU-004, DEC-E37, DEC-E71, DEC-E84.
- RF-017. El sistema debe permitir al Administrador del negocio consultar y gestionar únicamente los reclamos de datos personales radicados por los clientes pertenecientes a su propio negocio. Origen: HU-005, DEC-E37, DEC-E88, contexto 3.3.
- RF-018. El sistema debe denegar el acceso a los módulos de gestión y resolución de reclamos de datos personales a los usuarios con rol de Empleado o Domiciliario. Origen: HU-004, HU-005, DEC-E37.
- RF-019. El sistema debe permitir al Responsable negar un reclamo registrando un motivo obligatorio; el bot envía al titular el código de trámite, la decisión y el motivo, informa que puede acudir a la Superintendencia de Industria y Comercio, cierra el trámite como negado y retira la marca «reclamo en trámite». Origen: DEC-E106, Ley 1581 art. 8 d y 16.
- RF-020. El sistema debe permitir al administrador del negocio registrar una consulta o un reclamo que un cliente sin Telegram envió al correo de atención del negocio, con la fecha de recibo del correo, y tramitarlo con los mismos plazos y estados. Origen: DEC-E109, DEC-E39.

### 6. Requisitos no funcionales
- RNF-001. Seguridad y control de acceso: toda operación de consulta de información personal, historial de autorizaciones o resolución de reclamos debe verificar en el sistema el usuario autenticado, su rol y su ámbito de autorización. Se verifica con: pruebas de penetración automatizadas e inspección de código en los puntos de acceso de privacidad. Origen: contexto 3.2, Ley 1581 art. 4 f.
- RNF-002. Aislamiento de datos de reclamos entre negocios y plataforma: la interfaz de gestión de reclamos del dueño de la plataforma no debe exponer en ningún caso datos de pedidos ni datos de clientes de los negocios. Se verifica con: pruebas automáticas de inspección de respuestas de datos en la interfaz del dueño de la plataforma. Origen: contexto 3.3, DEC-E84.
- RNF-003. Integridad y diferimiento atómico de supresión: la aplicación de la supresión de datos o revocación debe validar de manera atómica con el estado del pedido que no existan entregas vigentes, ejecutando la eliminación únicamente tras el cambio a un estado final del pedido. Se verifica con: pruebas de integración simulando solicitudes de supresión durante el ciclo de vida del pedido. Origen: contexto 3.8, DEC-E85.
- RNF-004. Trazabilidad de auditoría de habeas data: el sistema debe registrar marca de tiempo, código de trámite, estado del reclamo, identificador del Responsable que resuelve y la versión del texto legal involucrado. Se verifica con: auditoría directa en las funciones de consulta de trámites tras la resolución de un reclamo. Origen: contexto 3.8, RNF-004.

### 7. Reglas de negocio
- BR-001. Declaración obligatoria de mayoría de edad: el tratamiento de datos personales en la plataforma aplica exclusivamente a personas mayores de 18 años. No se permite la recolección ni el almacenamiento de información de menores de edad. Origen: DEC-E81, Ley 1581 art. 7.
- BR-002. Lectura previa del consentimiento: ningún dato personal puede ser solicitado ni almacenado sin ofrecer al usuario la posibilidad previa de leer de forma completa el texto legal de la autorización. Origen: DEC-E77, DEC-E36.
- BR-003. Gratuidad y aislamiento de la consulta: todo Titular tiene derecho a consultar sus datos personales y sus autorizaciones aceptadas de forma gratuita. El acceso está restringido de manera absoluta al titular autenticado. Origen: Ley 1581 art. 8, 12, Decreto 1377 art. 21.
- BR-004. Segregación de la responsabilidad del tratamiento: la plataforma es Responsable del tratamiento de los datos del personal de los negocios (administradores, empleados y domiciliarios). Cada negocio es Responsable del tratamiento de los datos de sus clientes. El dueño de la plataforma no tramita reclamos de clientes de los negocios ni accede a su información. Origen: DEC-E37, DEC-E84.
- BR-005. Supresión diferida por obligación contractual en curso: no procede la supresión inmediata de datos ni la revocación de autorización mientras el titular mantenga un pedido activo en curso. La solicitud se registra y su efecto se aplica de forma automática al momento de finalizar el pedido (estado entregado, con novedad, cancelado o rechazado). Origen: DEC-E85, Decreto 1377 art. 9.
- BR-006. Inclusión de marca legal y desistimiento: todo reclamo formal exige la inclusión de la leyenda «reclamo en trámite» dentro de los 2 días hábiles siguientes a su recepción. Si se requiere subsanación por reclamo incompleto y el titular no responde en 2 meses, el trámite se entiende desistido y se archiva. Origen: DEC-E89, Ley 1581 art. 15.
- BR-007. Plazos legales impostergables y prórrogas:
  - Consultas de habeas data: plazo de respuesta de 10 días hábiles, prorrogable por máximo 5 días hábiles mediante justificación al titular.
  - Reclamos de habeas data: plazo de respuesta de 15 días hábiles, prorrogable por máximo 8 días hábiles mediante justificación al titular.
  - Requerimiento de subsanación de reclamo incompleto: emitido dentro de los 5 días hábiles desde la recepción. Origen: DEC-E89, Ley 1581 art. 14, 15.
- BR-008. Conservación de datos y anonimización de pedidos: los datos personales se conservan durante el tiempo que dure la relación y por 1 año adicional tras su finalización. Vencido dicho plazo, se suprimen los datos personales del titular y los pedidos anteriores se conservan de forma anónima para historial y reportes (incluyendo la dirección de entrega y el teléfono de contacto registrados por el negocio en pedidos manuales). Origen: DEC-E87, Decreto 1377 art. 11.
- BR-009. Días hábiles: los plazos legales se cuentan en días hábiles de lunes a viernes, sin los festivos de la lista de la plataforma. Origen: DEC-E104, DEC-E41.
- BR-010. Fin de la relación: para un cliente, la relación con el negocio termina en la fecha de su último pedido allí; para el personal, en la fecha de su eliminación o desvinculación. Desde esa fecha se cuenta el año de conservación (BR-008). Origen: DEC-E105, DEC-E87.

### 8. Flujo principal
Flujo 1: Otorgamiento de consentimiento con lectura previa y declaración de mayoría de edad
1. El usuario inicia el proceso de registro o solicitud en el bot.
2. El sistema presenta el aviso de privacidad y ofrece la opción «Leer autorización».
3. El usuario selecciona «Leer autorización» y el sistema despliega el texto completo en el chat o en la Mini App.
4. El sistema presenta el botón «Acepto» y la casilla/confirmación obligatoria «Declaro que soy mayor de 18 años».
5. El usuario marca la declaración de mayoría de edad y presiona «Acepto».
6. El sistema valida la confirmación, almacena el registro probatorio con fecha, hora, versión del texto e identificador del usuario, y prosigue con el flujo de registro.

Flujo 2: Consulta gratuita de datos y copia de autorizaciones
1. El Titular autenticado ejecuta la opción de privacidad (`/privacidad`) en el bot.
2. El sistema verifica la identidad del usuario y despliega la lista de sus datos personales registrados y las autorizaciones aceptadas con su fecha, hora y versión.
3. El Titular selecciona una autorización específica de su historial y solicita copia.
4. El sistema genera y entrega en el chat una copia legible con el texto exacto aceptado en su momento.

Flujo 3: Radicación y tramitación por el bot de un reclamo de supresión de datos con pedido activo
1. El Cliente u otro Titular ingresa a la opción de privacidad en el bot (`/privacidad`) y selecciona la opción de radicar un reclamo de supresión de datos.
2. El sistema solicita la descripción o motivo del reclamo.
3. El Titular ingresa la información.
4. El sistema asigna un código de trámite único y verifica si el Titular tiene un pedido en curso.
5. El sistema detecta un pedido activo («en camino») y envía un mensaje automático al titular notificando el código de trámite e indicando que por deber contractual la supresión se aplicará automáticamente al finalizar el pedido.
6. El sistema notifica del reclamo y su código de trámite al Responsable competente (Dueño de la plataforma si es personal; Administrador del negocio si es cliente).
7. Dentro de los 2 días hábiles siguientes, el Responsable accede a la gestión de trámites y el sistema aplica la leyenda «reclamo en trámite» sobre los registros del titular.
8. Una vez el pedido pasa a estado final («entregado» o «con novedad»), el sistema ejecuta la supresión programada de los datos personales, retira la marca de trámite, resuelve el reclamo dentro del plazo legal de 15 días hábiles y notifica la confirmación al titular por el bot.

Flujo 4: Tramitación de reclamo por el Dueño de la plataforma (datos de personal)
1. El Dueño de la plataforma accede a la sección de reclamos de privacidad en el sistema.
2. El sistema presenta la lista de reclamos de administradores, empleados y domiciliarios pendientes.
3. El Dueño selecciona un reclamo para atenderlo.
4. El sistema muestra únicamente la ficha con los datos personales del titular reclamante, ocultando cualquier dato de pedidos o clientes de negocios.
5. El Dueño revisa el reclamo y aprueba la corrección de datos solicitada.
6. El sistema actualiza los datos del titular, retira la marca «reclamo en trámite», registra fecha, hora y responsable, y notifica la respuesta al titular por el bot.

### 9. Flujos alternativos y de excepción
- A1. Rechazo por falta de mayoría de edad o rechazo del consentimiento:
  - En el paso 5 del Flujo 1, el usuario selecciona «No acepto» o se niega a declarar que es mayor de 18 años.
  - El sistema detiene la operación, informa que no es posible continuar sin consentir el tratamiento y ser mayor de edad, y no almacena ningún dato personal.
- A2. Requerimiento por reclamo incompleto (DEC-E89):
  - En el paso 7 del Flujo 3 o Flujo 4, el Responsable evalúa el reclamo dentro de los primeros 5 días hábiles y determina que falta información.
  - El Responsable selecciona en el sistema la opción «Requerir subsanación» e ingresa el motivo del requerimiento.
  - El sistema envía automáticamente un mensaje por el bot al titular con el código de trámite, el motivo del requerimiento y la advertencia de que si transcurren 2 meses sin presentar la subsanación se entenderá que ha desistido.
  - Si transcurren los 2 meses sin respuesta del titular, el sistema cambia el estado del reclamo a «desistido» y retira la marca de «reclamo en trámite».
- A3. Solicitud de prórroga legal (DEC-E89):
  - En la tramitación de una consulta o reclamo, el Responsable identifica que requiere tiempo adicional para responder.
  - El Responsable selecciona en el sistema la opción «Solicitar prórroga» e ingresa la justificación correspondiente.
  - El sistema envía automáticamente un mensaje por el bot al titular informando el código de trámite, el motivo de la demora y la nueva fecha límite de respuesta (ampliada en 5 días hábiles para consultas o 8 días hábiles para reclamos).
- E1. Intento de acceso de un usuario a datos personales ajenos:
  - En el paso 2 del Flujo 2, un usuario intenta mediante manipulación de mensajes acceder al historial de datos de otro titular.
  - El sistema verifica la falta de correspondencia de identidad, deniega el acceso y registra la alerta de seguridad.
- E2. Intento de acceso a la gestión de reclamos por parte de Empleados o Domiciliarios:
  - Un usuario con rol de Empleado o Domiciliario intenta ingresar al menú o comandos de tramitación de reclamos de datos.
  - El sistema valida el rol, deniega el acceso e informa que la tramitación es facultad exclusiva del Responsable del tratamiento.

### 10. Casos límite
- CL-001. Solicitud de supresión enviada exactamente al momento de crear un pedido: el sistema procesa la transacción de forma atómica; si el pedido se registra con éxito, el sistema marca la supresión como diferida (DEC-E85). Si el pedido no se concreta, aplica la supresión inmediata. Origen: DEC-E85, RNF-003.
- CL-002. Reclamo de un titular con cuentas vinculadas en múltiples negocios como cliente: la solicitud de reclamo enviada al Administrador del negocio A solo afecta los datos personales del cliente bajo el ámbito del negocio A, sin modificar los registros del negocio B. Origen: contexto 3.3, DEC-E37.
- CL-003. Dueño de la plataforma que intenta consultar pedidos del negocio al resolver un reclamo de un administrador: el sistema filtra la respuesta excluyendo las colecciones de pedidos y clientes, mostrando solo la cuenta del administrador. Origen: DEC-E71, DEC-E84, RNF-002.
- CL-004. Expiración del plazo de 1 año tras terminar la relación con pedidos manuales registrados por el negocio: el sistema elimina el nombre y teléfono del titular, y anonimiza la dirección y teléfono guardados en el historial de pedidos del negocio. Origen: DEC-E67, DEC-E87.

### 11. Criterios de aceptación
- AC-001. Dado un usuario en proceso de registro o solicitud, cuando se le presenta el aviso de privacidad, entonces el sistema le muestra la opción «Leer autorización» para desplegar el texto completo en bot o Mini App, y exige marcar explícitamente «Declaro que soy mayor de 18 años» antes de habilitar el botón de aceptación.
- AC-002. Dado un usuario que presiona «No acepto» o no confirma la declaración de mayoría de edad, cuando intenta avanzar en el sistema, entonces el proceso se detiene por completo y no se almacena ningún dato personal.
- AC-003. Dado un Titular autenticado, cuando ejecuta la opción de consulta de privacidad (`/privacidad`), entonces el sistema le muestra sin costo alguno la totalidad de sus datos almacenados y la lista de autorizaciones aceptadas indicando fecha, hora y versión del texto legal.
- AC-004. Dado un Titular que selecciona una autorización de su historial, cuando solicita la copia de la misma, entonces el sistema le entrega en el chat de Telegram una copia legible con el texto exacto que fue aceptado en su momento.
- AC-005. Dado un usuario autenticado, cuando intenta consultar los datos personales o autorizaciones de otro titular, entonces el sistema rechaza la solicitud en las verificaciones centrales y deniega el acceso.
- AC-006. Dado un Titular de datos que radica una consulta en el bot (`/privacidad`), cuando el sistema la procesa, entonces le genera un código de trámite, notifica al Responsable correspondiente y emite al titular un acuse de recibo informando un plazo máximo de respuesta de 10 días hábiles (prorrogables por 5 días hábiles).
- AC-007. Dado un Titular de datos que radica un reclamo de corrección, supresión o revocación en el bot (`/privacidad`), cuando el sistema lo registra, entonces genera un código de trámite consecutivo, notifica al Responsable asignado y emite un acuse informando que el plazo máximo de respuesta es de 15 días hábiles (prorrogables por 8 días hábiles).
- AC-008. Dado un Titular con un pedido activo «en camino», cuando solicita la supresión de sus datos o revocación de autorización, entonces el sistema le informa por el bot que la supresión no procede de inmediato debido al servicio en curso y programa la supresión automática para cuando el pedido pase a estado final («entregado» o «con novedad»).
- AC-009. Dado un reclamo de datos personales recibido por el Responsable competente, cuando el sistema lo registra, entonces a más tardar dentro de los 2 días hábiles siguientes incluye automáticamente la leyenda «reclamo en trámite» sobre los registros del dato del titular.
- AC-010. Dado un reclamo incompleto, cuando el Responsable selecciona en el sistema «Requerir subsanación» e ingresa el motivo dentro de los 5 días hábiles siguientes, entonces el sistema envía un mensaje automático por el bot al titular con el código de trámite, el motivo y la advertencia de que transcurridos 2 meses sin subsanar el reclamo se entenderá desistido.
- AC-011. Dado un reclamo en trámite resuelto favorablemente por el Responsable en el sistema, cuando se registra la aprobación, entonces el sistema ejecuta la corrección, supresión o revocación en los datos del titular, retira la marca «reclamo en trámite» y notifica el resultado por el bot.
- AC-012. Dado el Dueño de la plataforma atendiendo el reclamo de un administrador, empleado o domiciliario, cuando accede a la vista del reclamo en el sistema, entonces se le presentan únicamente los datos personales de dicho titular y se bloquea cualquier acceso a pedidos, clientes o datos de ventas de los negocios.
- AC-013. Dado un usuario con rol de Empleado o Domiciliario, cuando intenta ingresar a las funciones de gestión y resolución de reclamos de datos personales, entonces el sistema deniega el acceso informando que la tramitación es responsabilidad exclusiva del Responsable del tratamiento.
- AC-014. Dado un titular cuya relación con el negocio o plataforma finalizó hace 1 año, cuando se cumple dicho plazo de conservación, entonces el sistema suprime sus datos personales y convierte sus pedidos en registros anónimos para historial y reportes (incluyendo dirección y teléfono en pedidos registrados por el negocio).
- AC-015. Dado un Responsable que requiere tiempo adicional para responder una consulta o reclamo, cuando selecciona «Solicitar prórroga» e ingresa la justificación en el sistema, entonces el bot notifica automáticamente al titular con el código de trámite, el motivo y la nueva fecha límite de respuesta.
- AC-016. Dado un reclamo en trámite, cuando el Responsable lo niega con un motivo, entonces el bot envía al titular el código, la decisión y el motivo con la indicación de la SIC, el trámite queda cerrado como negado y se retira la marca; si intenta negarlo sin motivo, entonces el sistema lo rechaza.
- AC-017. Dado un reclamo recibido el viernes 2026-12-04, con el lunes 2026-12-07 sin festivo y el martes 2026-12-08 festivo en la lista de la plataforma, cuando el sistema calcula el plazo de 2 días hábiles para la marca, entonces el plazo vence el miércoles 2026-12-09.
- AC-018. Dado un cliente cuyo último pedido en el negocio fue el 2026-12-01, cuando llega el 2027-12-01, entonces el sistema suprime sus datos personales de ese negocio y anonimiza sus pedidos; un día antes, los datos siguen presentes.
- AC-019. Dado un cliente sin Telegram que escribió un reclamo al correo de atención del negocio, cuando el administrador lo registra en el sistema con la fecha de recibo, entonces el sistema le asigna un código de trámite y aplica los mismos plazos y estados que a un reclamo del bot.

### 12. Dependencias
- Bot de Telegram e interfaz conversacional para comandos de privacidad (`/privacidad`), despliegue de opciones, recepción de trámites y notificación de prórrogas/subsanaciones (DEC-E88, DEC-E89).
- Mini App para la visualización de avisos de privacidad y autorizaciones completas (DEC-E77).
- Módulo de gestión de pedidos para la comprobación atómica de pedidos en curso al procesar solicitudes de supresión o revocación (DEC-E85) y para la anonimización a 1 año (DEC-E87).
- Documento borrador de avisos de privacidad (`docs/legal/avisos-de-privacidad.md`).

### 13. Restricciones
- La solución funciona de manera independiente. Las integraciones con otros aplicativos son complementarias, nunca condición para operar (contexto 4).
- Proyecto individual desarrollado bajo la metodología guiada por especificaciones SDD (contexto 4).
- Cada operación verifica en el sistema el usuario, su rol, el negocio al que pertenece y sus permisos; nunca solo en el bot de Telegram (contexto 3.2).
- Separación de la información por negocio: ningún usuario ve ni modifica datos de otro negocio (contexto 3.3).
- Protección de datos personales y acceso únicamente a la información autorizada, cumpliendo con la Ley 1581 de 2012 y el Decreto 1377 de 2013 (contexto 3.3, contexto 6, DEC-E36).
- Los cambios de estado de trámites de datos y supresiones son atómicos y registran fecha, estado y responsable (contexto 3.8).
- Las operaciones importantes piden confirmación antes de ejecutarse (contexto 3.7).
- Ningún mensaje o notificación expone datos sensibles (nombre del cliente, teléfono del cliente, dirección de entrega, documento de identidad, identificador de Telegram de una persona, ubicación en tiempo real o historial de ubicaciones de un domiciliario) salvo que una regla del contexto lo autorice para un actor concreto (regla crítica 7).
- Plazo del proyecto de 8 semanas o más (contexto 4, contexto 3.11, DEC-E19).

### 14. Fuera de alcance
- Asesoría jurídica formal o dictamen legal sobre los textos de avisos de privacidad (requiere revisión por profesional en derecho).
- Cobro de tarifas por la atención de consultas o reclamos de datos personales.
- Integración automática con el Registro Nacional de Bases de Datos de la SIC.
- [mecanismo de persistencia y cifrado de autorizaciones y registros probatorios]: tema para arquitectura. Origen: RF-002, RF-004.
- [generación técnica de archivos descargables o vistas legibles de autorizaciones en Mini App]: tema para arquitectura. Origen: RF-001, RF-005.
- [mecanismo de tareas programadas para el vencimiento por desistimiento a los 2 meses y control de plazos legales]: tema para arquitectura. Origen: RF-012, RF-013, RF-015.

### 15. Preguntas abiertas
- OPEN-Q-001: Respondida (DEC-E87).
- OPEN-Q-002: Respondida (DEC-E88).
- OPEN-Q-003: Respondida (DEC-E89).

### 16. Trazabilidad
- HU-001: RF-001, RF-002, RF-003; BR-001, BR-002; AC-001, AC-002.
- HU-002: RF-004, RF-005, RF-006; BR-003; AC-003, AC-004, AC-005.
- HU-003: RF-007, RF-008, RF-009, RF-010; BR-005, BR-007; AC-006, AC-007, AC-008, AC-015; CL-001.
- HU-004: RF-009, RF-011, RF-012, RF-013, RF-014, RF-015, RF-016, RF-018; BR-004, BR-006, BR-007, BR-008; AC-009, AC-010, AC-011, AC-012, AC-013, AC-014, AC-015; CL-003, CL-004.
- HU-005: RF-009, RF-011, RF-012, RF-013, RF-014, RF-015, RF-017, RF-018; BR-004, BR-006, BR-007, BR-008; AC-009, AC-010, AC-011, AC-013, AC-014, AC-015; CL-002, CL-004.
- RF-001: Origen: HU-001, DEC-E77; verificado por AC-001.
- RF-002: Origen: HU-001, DEC-E81; verificado por AC-001.
- RF-003: Origen: HU-001, DEC-E36, DEC-E81; verificado por AC-002.
- RF-004: Origen: HU-002, Ley 1581 art. 8, 12, Decreto 1377 art. 21; verificado por AC-003.
- RF-005: Origen: HU-002, Ley 1581 art. 12 parágrafo; verificado por AC-004.
- RF-006: Origen: HU-002, contexto 3.2, contexto 3.3, Ley 1581 art. 4 f; verificado por AC-005.
- RF-007: Origen: HU-003, DEC-E88, Ley 1581 art. 14; verificado por AC-006.
- RF-008: Origen: HU-003, DEC-E88, Ley 1581 art. 15; verificado por AC-007.
- RF-009: Origen: HU-003, HU-004, HU-005, DEC-E84, DEC-E88; verificado por AC-006, AC-007.
- RF-010: Origen: HU-003, DEC-E85, Decreto 1377 art. 9; verificado por AC-008.
- RF-011: Origen: HU-004, HU-005, Ley 1581 art. 15; verificado por AC-009.
- RF-012: Origen: HU-004, HU-005, DEC-E89, Ley 1581 art. 15; verificado por AC-010.
- RF-013: Origen: HU-004, HU-005, DEC-E89, Ley 1581 art. 14, 15; verificado por AC-015.
- RF-014: Origen: HU-004, HU-005, Ley 1581 art. 15; verificado por AC-011.
- RF-015: Origen: HU-004, HU-005, DEC-E87, Decreto 1377 art. 11; verificado por AC-014.
- RF-016: Origen: HU-004, DEC-E37, DEC-E71, DEC-E84; verificado por AC-012.
- RF-017: Origen: HU-005, DEC-E37, DEC-E88, contexto 3.3; verificado por AC-011.
- RF-018: Origen: HU-004, HU-005, DEC-E37; verificado por AC-013.
- RNF-001: Origen: contexto 3.2, Ley 1581 art. 4 f; verificado con pruebas de penetración automatizadas e inspección de código.
- RNF-002: Origen: contexto 3.3, DEC-E84; verificado con pruebas automáticas de inspección de respuestas de datos.
- RNF-003: Origen: contexto 3.8, DEC-E85; verificado con pruebas de integración simulando solicitudes de supresión.
- RNF-004: Origen: contexto 3.8, RNF-004; verificado con auditoría directa en las funciones de consulta de trámites.
- BR-001: Origen: DEC-E81, Ley 1581 art. 7; verificado por AC-001, AC-002.
- BR-002: Origen: DEC-E77, DEC-E36; verificado por AC-001.
- BR-003: Origen: Ley 1581 art. 8, 12, Decreto 1377 art. 21; verificado por AC-003, AC-005.
- BR-004: Origen: DEC-E37, DEC-E84; verificado por AC-012, AC-013.
- BR-005: Origen: DEC-E85, Decreto 1377 art. 9; verificado por AC-008.
- BR-006: Origen: DEC-E89, Ley 1581 art. 15; verificado por AC-009, AC-010.
- BR-007: Origen: DEC-E89, Ley 1581 art. 14, 15; verificado por AC-006, AC-007, AC-010, AC-015.
- BR-008: Origen: DEC-E87, Decreto 1377 art. 11; verificado por AC-014.
- CL-001: Origen: DEC-E85, RNF-003; verificado por AC-008.
- CL-002: Origen: contexto 3.3, DEC-E37; verificado por AC-005.
- CL-003: Origen: DEC-E71, DEC-E84, RNF-002; verificado por AC-012.
- CL-004: Origen: DEC-E67, DEC-E87; verificado por AC-014.
- RF-019: Origen: DEC-E106; verificado por AC-016.
- RF-020: Origen: DEC-E109; verificado por AC-019.
- BR-009: Origen: DEC-E104; verificado por AC-017.
- BR-010: Origen: DEC-E105; verificado por AC-018.
- RF-011 (marca dentro de los 2 días hábiles): verificado por AC-009, AC-017.

### 17. Historial de cambios
- Versión 0.1: creación inicial a partir de las historias HU-47, HU-48, HU-49 y HU-50 de EPIC-006, incorporando lectura previa de autorizaciones, declaración de mayoría de edad (+18), consulta gratuita y copia de autorizaciones, procedimiento de consultas y reclamos con marcas legales y plazos, segregación de responsables (plataforma vs negocio) e inaplicabilidad de supresión inmediata ante pedidos activos.
- Versión 1.0: incorporación de respuestas a OPEN-Q-001, OPEN-Q-002 y OPEN-Q-003. Se definió la conservación de datos por 1 año tras finalizar la relación con posterior anonimización de pedidos (DEC-E87); se especificó que los clientes radican consultas y reclamos por el bot (`/privacidad`) recibiendo código y notificando al administrador del negocio (DEC-E88); y se formalizó el flujo de prórrogas legales y requerimientos de subsanación por el bot («Solicitar prórroga» y «Requerir subsanación») con aviso al titular (DEC-E89). Eliminación de términos técnicos conforme a las reglas. Paso a estado Candidata.
- Versión 1.1: corrección manual de la revisión cruzada de las SPEC (2026-11-27), aplicada por el asistente Claude Code sin modelo y aprobada por Camila: se quita «backend».
- Versión 1.1 (aprobación): aprobada y congelada por el equipo, sin cambios de contenido.
- Versión 1.2: correcciones de la revisión S1 (2026-11-27), aplicadas por el asistente Claude Code sin modelo con las decisiones de Camila; pendiente de su aprobación: marca «reclamo en trámite» dentro de los 2 días hábiles (H-001); días hábiles sin festivos (DEC-E104, H-002); fin de la relación (DEC-E105, H-003); reclamo negado (DEC-E106, H-004); trámites de clientes sin Telegram por correo (DEC-E109); límites con fechas concretas (H-006).

## Verificación
- Completitud: cumple. Se respondieron todas las preguntas abiertas y se definieron los flujos completos de privacidad y derechos de habeas data.
- Consistencia interna: cumple. Todos los RF, BR, pasos de flujo y AC coinciden en los plazos legales, reglas de conservación a 1 año, notificaciones por bot y diferimientos de supresión.
- Consistencia con el contexto: cumple. Se alineó con todas las decisiones aplicables (DEC-E36 a DEC-E89), en especial DEC-E87, DEC-E88 y DEC-E89.
- No ambigüedad: cumple. No quedan decisiones abiertas ni términos ambiguos.
- Verificabilidad: cumple. Todos los criterios de aceptación están en formato Dado/Cuando/Entonces.
- Cobertura de actores: cumple. Se especifican adecuadamente las HU para Titular de datos, Dueño de la plataforma y Administrador del negocio.
- Cobertura de AC: cumple. Todos los RF, RNF, BR y CL tienen su correspondiente AC o método de verificación asignado.
- Trazabilidad: cumple. La sección 16 correlaciona sin omisiones cada elemento con su origen y su método de verificación.
- No invención: cumple. Se utilizaron exclusivamente las reglas del contexto y las decisiones aprobadas por el equipo.
- Delimitación: cumple. Los aspectos técnicos de almacenamiento, cifrado y tareas de cron fueron trasladados a la sección 14.

## Siguiente paso
Revisen la Candidata v1.2 y apruébenla con «El equipo aprueba la SPEC-008».
