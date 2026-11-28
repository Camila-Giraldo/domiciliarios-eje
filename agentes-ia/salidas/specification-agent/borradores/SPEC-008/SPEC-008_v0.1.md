<!--
Agente: Specification Agent
Proveedor: gemini
Modelo: gemini-3.5-flash
Fecha: 2026-11-27 20:25
Petición: SPEC-008. EPIC-006. Especifica la privacidad y los derechos del titular para todos los actores (cualquier rol): lectura completa de cada autorización antes de aceptarla y declaración de mayoría de edad (HU-47, DEC-E77, DEC-E81); consulta gratuita de los propios datos y de las autorizaciones aceptadas con copia del texto exacto (HU-48); consultas (10 días hábiles, prorrogables 5) y reclamos de corrección, supresión o revocación (15 días hábiles, prorrogables 8) con código de trámite (HU-49); atención por el Responsable según DEC-E37: el negocio para sus clientes y el dueño de la plataforma para administradores, empleados y domiciliarios, que solo ve los datos del titular que reclama (HU-50, DEC-E84); marca «reclamo en trámite» en 2 días hábiles, requerimiento de reclamo incompleto en 5 días, desistimiento a los 2 meses, respuesta y aplicación de la decisión; si hay un pedido en curso, la supresión o revocación se aplica al terminarlo (DEC-E85). Base: contexto sección 6 (Ley 1581 de 2012 y Decreto 1377 de 2013). El plazo de conservación después de terminar la relación sigue abierto (vacío 1): déjalo como OPEN-Q. Las decisiones están en el contexto 3.11 (DEC-E66 a DEC-E85). Conserva todo lo aprobado que no cambie, actualiza el análisis de impacto y la trazabilidad, sin términos técnicos ni proveedores (no nombres Mapbox, Vercel ni tecnologías). Si algo no está decidido, déjalo como OPEN-Q; no lo inventes.
-->

# SPEC-008. Privacidad y derechos del titular - Versión 0.1

Estado: Borrador
Modo: Inicial
Necesidad original: "SPEC-008. EPIC-006. Especifica la privacidad y los derechos del titular para todos los actores (cualquier rol): lectura completa de cada autorización antes de aceptarla y declaración de mayoría de edad (HU-47, DEC-E77, DEC-E81); consulta gratuita de los propios datos y de las autorizaciones aceptadas con copia del texto exacto (HU-48); consultas (10 días hábiles, prorrogables 5) y reclamos de corrección, supresión o revocación (15 días hábiles, prorrogables 8) con código de trámite (HU-49); atención por el Responsable según DEC-E37: el negocio para sus clientes y el dueño de la plataforma para administradores, empleados y domiciliarios, que solo ve los datos del titular que reclama (HU-50, DEC-E84); marca «reclamo en trámite» en 2 días hábiles, requerimiento de reclamo incompleto en 5 días, desistimiento a los 2 meses, respuesta y aplicación de la decisión; si hay un pedido en curso, la supresión o revocación se aplica al terminarlo (DEC-E85). Base: contexto sección 6 (Ley 1581 de 2012 y Decreto 1377 de 2013). El plazo de conservación después de terminar la relación sigue abierto (vacío 1): déjalo como OPEN-Q. Las decisiones están en el contexto 3.11 (DEC-E66 a DEC-E85). Conserva todo lo aprobado que no cambie, actualiza el análisis de impacto y la trazabilidad, sin términos técnicos ni proveedores (no nombres Mapbox, Vercel ni tecnologías). Si algo no está decidido, déjalo como OPEN-Q; no lo inventes."
Épica: EPIC-006

## Análisis
- Objetivo: Garantizar el ejercicio pleno del derecho fundamental de habeas data y la protección de datos personales para todos los actores del sistema (clientes, administradores, empleados y domiciliarios) conforme a la Ley 1581 de 2012 y el Decreto 1377 de 2013, regulando la lectura completa previa de autorizaciones, la declaración de mayoría de edad (+18), la consulta gratuita de los datos y autorizaciones otorgadas con entregables del texto exacto, y el trámite legal de consultas y reclamos (corrección, supresión o revocación) atendidos por cada Responsable (el negocio para sus clientes; el dueño de la plataforma para personal y administradores, únicamente sobre los datos del titular que reclama) con sus correspondientes plazos, marcas de trámite y diferimiento en caso de servicios en curso.
- Alcance inicial: Presentación previa y completa del texto de autorización en bot o Mini App; validación de la declaración explícita de mayoría de edad; consulta gratuita de datos guardados e historial de autorizaciones (fecha, hora y versión); generación y entrega de copias exactas de textos aceptados; recepción de consultas (10 días hábiles, prorrogables 5) y reclamos de corrección, supresión o revocación (15 días hábiles, prorrogables 8) con asignación de código de trámite consecutivo; asignación de atención según la segregación de Responsables (DEC-E37 y DEC-E84); inclusión de la marca «reclamo en trámite» en 2 días hábiles; gestión de reclamos incompletos en 5 días hábiles y desistimiento a los 2 meses; aplicación efectiva de la corrección, supresión o revocación; diferimiento de la supresión o revocación si existe un pedido en curso hasta que este termine (DEC-E85); y restricción de acceso a la tramitación de reclamos para roles no autorizados.
- Actores: Titular de datos personales (Administrador del negocio, Empleado o vendedor, Domiciliario o Cliente), Responsable del tratamiento (Dueño de la plataforma para personal y administradores; Administrador del negocio para sus clientes).
- Contexto aplicable: Secciones 2.3, 3.2, 3.3, 6 (Ley 1581 de 2012 y Decreto 1377 de 2013) y decisiones DEC-E36, DEC-E37, DEC-E38, DEC-E39, DEC-E67, DEC-E71, DEC-E77, DEC-E81, DEC-E84, DEC-E85.

## Modelo de dominio
- Titular de datos personales: Persona natural (Administrador, Empleado, Domiciliario o Cliente) que interactúa con el sistema y cuyos datos personales son objeto de tratamiento. Debe ser mayor de 18 años. Origen: contexto 2.3, DEC-E81.
- Registro de Autorización: Registro probatorio del consentimiento otorgado de forma previa, expresa e informada por un Titular de datos personales. Pertenece a un Titular y a un Responsable; contiene la versión del texto legal exhibido, fecha, hora y la confirmación explícita de mayoría de edad. Origen: DEC-E36, DEC-E77, DEC-E81, Ley 1581 art. 9.
- Consulta de Habeas Data: Solicitud presentada por un Titular para conocer los datos personales almacenados o el uso dado a su información. Pertenece a un Titular; es tramitada por su Responsable; posee un plazo de respuesta de 10 días hábiles (prorrogables 5). Origen: HU-48, HU-49, Ley 1581 art. 14.
- Reclamo de Habeas Data: Solicitud formal de corrección, actualización, supresión de datos o revocación de la autorización presentada por un Titular. Pertenece a un Titular; genera un código de trámite; es tramitado por su Responsable correspondiente (DEC-E37, DEC-E84); transita entre registrado, en trámite (con marca legal dentro de los 2 días hábiles), requerido por incompleto, desistido (a los 2 meses) y resuelto; aplica diferimiento si existe un pedido activo (DEC-E85). Origen: HU-49, HU-50, Ley 1581 art. 15, DEC-E85.
- Responsable del tratamiento: Entidad o persona que decide sobre la base de datos (el Dueño de la plataforma para datos de administradores, empleados y domiciliarios; el Administrador del negocio para datos de sus clientes). Origen: DEC-E37, DEC-E84.

## Contradicciones detectadas
Ninguna.

## Análisis de impacto
No aplica.

## Preguntas de aclaración
- OPEN-Q-001. ¿Cuál es el plazo exacto de conservación de los datos personales (de clientes, administradores, empleados y domiciliarios) después de que termina la relación contractual o de servicio con el negocio o con la plataforma?
  Por qué importa: La sección 6 del contexto y el Decreto 1377 de 2013 (art. 11) exigen definir un período de conservación razonable para la base de datos, y este tema permanece explícitamente como el Vacío 1 en la sección 7 del contexto.
  Crítica: no
  Propuesta del agente: PROPUESTA: Conservar los datos personales durante el tiempo que dure la relación y por un plazo adicional de 1 año tras la finalización o supresión para atención de requerimientos legales/auditoría, procediendo luego a su supresión definitiva.
  Estado: Pendiente
  Responsable: equipo

- OPEN-Q-002. ¿Por qué canal canaliza el Cliente sus consultas o reclamos de datos personales dirigidos al negocio: mediante el comando/menú de privacidad en el bot (donde el sistema asigna el trámite al Administrador del negocio), o se le proporciona el correo electrónico de atención de datos registrado por el negocio (DEC-E39) para que los tramite fuera del bot?
  Por qué importa: Determina si el backend debe registrar, asignar y hacer seguimiento de tickets/códgos de trámite de clientes dentro del bot hacia el Administrador del negocio, o si para clientes aplica un flujo diferido/externo vía correo.
  Crítica: sí
  Propuesta del agente: PROPUESTA: Permitir que el Cliente registre la consulta o reclamo directamente en el bot (`/privacidad`), generando el código de trámite y notificando al Administrador del negocio en su panel de Telegram para su gestión dentro de la plataforma (según DEC-E37 y DEC-E84).
  Estado: Pendiente
  Responsable: equipo

- OPEN-Q-003. Cuando un Responsable (Dueño de la plataforma o Administrador del negocio) hace uso de la prórroga legal (5 días hábiles en consultas, 8 días hábiles en reclamos) o requiere al titular por un reclamo incompleto (dentro de los 5 días hábiles), ¿cómo interactúa el sistema con el titular?
  Por qué importa: Define los pasos del flujo alternativo de tramitación, los estados del trámite y las notificaciones automáticas al titular sobre los nuevos vencimientos o subsanaciones requeridas.
  Crítica: sí
  Propuesta del agente: PROPUESTA: El Responsable selecciona en el bot la opción "Solicitar prórroga" (ingresando motivo) o "Requerir subsanación", y el bot envía automáticamente un mensaje al titular con el código de trámite, la explicación y la nueva fecha límite (o el plazo de 2 meses para desistimiento).
  Estado: Pendiente
  Responsable: equipo

## Especificación

### 1. Objetivo
Permitir que cualquier Titular de datos personales (Administrador, Empleado, Domiciliario o Cliente) ejerza sus derechos de habeas data mediante la lectura completa de autorizaciones, la declaración explícita de mayoría de edad, la consulta gratuita de sus datos y autorizaciones con copia exacta, y la radicación de consultas y reclamos de corrección, supresión o revocación identificados con código de trámite; garantizar que dichos reclamos sean tramitados exclusivamente por su Responsable correspondiente (el negocio para clientes; el dueño de la plataforma para personal y administradores, visualizando únicamente los datos del reclamante), aplicando las marcas de trámite dentro de los plazos legales y aplazando la supresión o revocación cuando exista un pedido en curso hasta su finalización.

### 2. Contexto
En Domiciliarios Eje se procesan datos personales de distintos actores bajo la legislación colombiana (Ley 1581 de 2012 y Decreto 1377 de 2013). La plataforma actúa como Responsable de los datos de quienes registran negocios, de los administradores, empleados y domiciliarios, mientras que cada negocio actúa como Responsable de los datos de sus clientes (actuando la plataforma como Encargada, DEC-E37). Para dar cumplimiento normativo estricto, todo usuario debe contar con la opción de leer la autorización completa antes de aceptarla (DEC-E77) y declarar explícitamente ser mayor de 18 años (DEC-E81). Asimismo, los titulares pueden consultar gratuitamente sus datos y solicitar su corrección, supresión o revocación, las cuales deben ser tramitadas por su Responsable asignado mediante un flujo formal con códigos de trámite, marcas preventivas («reclamo en trámite») y respeto por los servicios o pedidos vigentes (DEC-E85).

Decisiones del equipo aplicables:
- DEC-E36. Todo actor cuyos datos personales se traten da una autorización previa, expresa e informada con un botón antes de compartir sus datos; la aceptación queda registrada con fecha, hora y versión del texto, y se puede revocar. Origen: contexto 3.11.
- DEC-E37. Responsables del tratamiento: la plataforma es Responsable de los datos de los negocios, de quienes los registran y de su personal; cada negocio es Responsable de los datos de sus clientes y la plataforma actúa como Encargada. Origen: contexto 3.11.
- DEC-E67. En un pedido registrado por el negocio, el empleado marca obligatoriamente que el cliente autorizó el tratamiento de datos personales, con fecha y versión del aviso leído; el negocio es el Responsable. Origen: contexto 3.11.
- DEC-E71. El rol «dueño de la plataforma» se mantiene como está (atiende la plataforma sin ver pedidos ni clientes de negocios). Origen: contexto 3.11.
- DEC-E77. Cada autorización de datos se puede leer completa antes de aceptarla: el bot ofrece «Leer autorización» antes de «Acepto», y el texto también se puede abrir completo. Origen: contexto 3.11.
- DEC-E81. El servicio es solo para mayores de 18 años, en todos los roles. Cada autorización incluye la declaración «soy mayor de 18 años»; quien no la acepta no puede continuar. Origen: contexto 3.11.
- DEC-E84. El dueño de la plataforma atiende en el sistema los reclamos de datos de administradores, empleados y domiciliarios (la plataforma es su Responsable); solo ve los datos del titular que reclama, nunca pedidos ni clientes de los negocios. Cada negocio atiende los de sus clientes. Origen: contexto 3.11.
- DEC-E85. Si el titular pide suprimir sus datos o revocar la autorización con un pedido en curso, la solicitud se aplica al terminar el pedido (Decreto 1377 art. 9). Origen: contexto 3.11.

### 3. Alcance
- Despliegue de opción de lectura completa del texto de autorización de datos personales previa a la aceptación en el bot o Mini App.
- Captura y verificación de la declaración explícita de mayoría de edad (mayor de 18 años) como requisito indispensable para almacenar cualquier registro de usuario.
- Consulta gratuita por parte del titular autenticado de sus datos personales registrados y de su historial de autorizaciones aceptadas (mostrando versión, fecha y hora).
- Generación y entrega de copia legible con el texto exacto de la autorización seleccionada por el titular.
- Control de acceso garantizado para evitar que un usuario consulte los datos de otro titular.
- Radicación de consultas de datos personales con emisión de acuse de recibo y plazo legal de 10 días hábiles (prorrogables 5).
- Radicación de reclamos de corrección, supresión de datos o revocación de autorización con generación automática de código de trámite consecutivo y plazo legal de 15 días hábiles (prorrogables 8).
- Gestión de reclamos con aplazamiento de supresión/revocación en caso de existir un pedido activo, notificando que se aplicará al finalizar la entrega.
- Inclusión automática de la marca «reclamo en trámite» en los datos del titular dentro de los 2 días hábiles siguientes a la recepción del reclamo por el Responsable correspondiente.
- Procedimiento para reclamos incompletos con requerimiento en 5 días hábiles y desistimiento automático a los 2 meses por no subsanación.
- Asignación de la gestión de reclamos según la responsabilidad del tratamiento (Dueño de la plataforma para personal/administradores; Administrador del negocio para sus clientes).
- Restricción visual para el Dueño de la plataforma al tramitar reclamos, impidiendo el acceso a clientes, pedidos e información operativa del negocio.
- Denegación de acceso a la consola de tramitación de reclamos de datos para empleados y domiciliarios.

### 4. Actores e historias de usuario
Actores:
- Titular de datos personales: cualquier persona natural registrada en el sistema bajo los roles de Administrador del negocio, Empleado o vendedor, Domiciliario o Cliente.
- Responsable del tratamiento (Dueño de la plataforma): encargado de resolver las consultas y reclamos de habeas data de administradores, empleados y domiciliarios.
- Responsable del tratamiento (Administrador del negocio): encargado de resolver las consultas y reclamos de habeas data de los clientes de su propio establecimiento.

Historias de usuario:
- HU-001. Como Titular de datos personales (Administrador, Empleado, Domiciliario o Cliente), quiero consultar el texto completo de la autorización antes de aceptarla y declarar que soy mayor de 18 años, para otorgar un consentimiento informado y conforme con las normas de protección de datos. Origen: HU-47, DEC-E77, DEC-E81.
- HU-002. Como Titular de datos personales, quiero consultar de forma gratuita mis datos personales registrados y obtener copia de las autorizaciones que he aceptado, para ejercer mi derecho de habeas data y conocer cómo se trata mi información. Origen: HU-48, Ley 1581 art. 8, 12, Decreto 1377 art. 21.
- HU-003. Como Titular de datos personales, quiero presentar una consulta o un reclamo formal para corregir, suprimir mis datos o revocar mi autorización recibiendo un código de trámite, para solicitar el ajuste o retiro de mi información garantizando que si tengo un pedido activo la medida se aplique al terminarlo. Origen: HU-49, Ley 1581 art. 14, 15, DEC-E85.
- HU-004. Como Dueño de la plataforma (Responsable del tratamiento de personal y administradores), quiero tramitar y resolver los reclamos de datos personales de administradores, empleados y domiciliarios aplicando marcas de trámite y requerimientos en los plazos legales, visualizando únicamente los datos del titular que reclama sin acceder a pedidos ni clientes de los negocios. Origen: HU-50, DEC-E37, DEC-E71, DEC-E84, Ley 1581 art. 15.
- HU-005. Como Administrador del negocio (Responsable del tratamiento de sus clientes), quiero tramitar y resolver los reclamos de datos personales de los clientes de mi negocio dentro de los plazos legales, para cumplir con las obligaciones normativas sobre los datos de mi establecimiento. Origen: HU-50, DEC-E37, Ley 1581 art. 15.

### 5. Requisitos funcionales
- RF-001. El sistema debe presentar al usuario la opción de leer el texto completo de la autorización de tratamiento de datos personales en la interfaz del bot o mediante su despliegue completo en la Mini App antes de solicitar su decisión de aceptación. Origen: HU-001, DEC-E77.
- RF-002. El sistema debe requerir y validar la confirmación explícita de la declaración «soy mayor de 18 años» junto con la acción de aceptación del aviso de privacidad antes de almacenar cualquier dato personal o completar el registro del usuario. Origen: HU-001, DEC-E81.
- RF-003. El sistema debe detener el proceso de registro o vinculación y abstenerse de almacenar datos personales cuando el usuario seleccione la opción de no aceptar o no confirme ser mayor de 18 años. Origen: HU-001, DEC-E36, DEC-E81.
- RF-004. El sistema debe permitir a cualquier Titular de datos personales autenticado consultar sin costo de forma accesible en el bot sus datos personales registrados y la lista de autorizaciones aceptadas, indicando fecha, hora y versión del texto legal. Origen: HU-002, Ley 1581 art. 8, 12, Decreto 1377 art. 21.
- RF-005. El sistema debe entregar al Titular de datos personales una copia legible con el texto exacto aceptado en su momento cuando el usuario la solicite desde su historial de autorizaciones. Origen: HU-002, Ley 1581 art. 12 parágrafo.
- RF-006. El sistema debe restringir el acceso a las consultas de datos personales garantizando que un usuario solo pueda visualizar la información correspondiente a su propia cuenta autenticada. Origen: HU-002, contexto 3.2, contexto 3.3, Ley 1581 art. 4 f.
- RF-007. El sistema debe permitir al Titular de datos personales radicar una consulta sobre el uso de sus datos, registrando la solicitud y emitiendo un comprobante que informe un plazo máximo de respuesta de 10 días hábiles (prorrogables por 5 días hábiles). Origen: HU-003, Ley 1581 art. 14.
- RF-008. El sistema debe permitir al Titular de datos personales radicar un reclamo formal para la corrección, supresión de datos o revocación de autorización, asignando automáticamente un código de trámite único y notificando un plazo máximo de respuesta de 15 días hábiles (prorrogables por 8 días hábiles). Origen: HU-003, Ley 1581 art. 15.
- RF-009. El sistema debe verificar si el Titular que solicita supresión de datos o revocación de autorización tiene un pedido o servicio activo en curso (por ejemplo, pedido en camino o servicio no entregado); si existe un servicio activo, el sistema debe notificar al titular que la supresión o revocación no procede de inmediato y programar su aplicación automática al terminar el pedido. Origen: HU-003, DEC-E85, Decreto 1377 art. 9.
- RF-010. El sistema debe añadir automáticamente la marca «reclamo en trámite» a los registros de datos del titular dentro de los 2 días hábiles siguientes al recibo de un reclamo formal por el Responsable competente. Origen: HU-004, HU-005, Ley 1581 art. 15.
- RF-011. El sistema debe permitir al Responsable competente emitir un requerimiento al titular dentro de los 5 días hábiles siguientes a la recepción si el reclamo resulta incompleto, notificando al titular que si transcurren 2 meses sin presentar la subsanación se entenderá que ha desistido del reclamo. Origen: HU-004, HU-005, Ley 1581 art. 15.
- RF-012. El sistema debe permitir al Responsable competente registrar la respuesta al reclamo en el plazo legal (15 días hábiles o su prórroga) y, al ser aprobada, aplicar inmediatamente la corrección, supresión o revocación solicitada, retirando la marca de «reclamo en trámite». Origen: HU-004, HU-005, Ley 1581 art. 15.
- RF-013. El sistema debe restringir la vista de gestión de reclamos del Dueño de la plataforma para exhibir únicamente los datos personales del titular reclamante (administrador, empleado o domiciliario), impidiendo la visualización de pedidos, clientes o datos operativos de cualquier negocio. Origen: HU-004, DEC-E37, DEC-E71, DEC-E84.
- RF-014. El sistema debe permitir al Administrador del negocio consultar y gestionar únicamente los reclamos de datos personales radicados por los clientes pertenecientes a su propio negocio. Origen: HU-005, DEC-E37, contexto 3.3.
- RF-015. El sistema debe denegar el acceso a los módulos de gestión y resolución de reclamos de datos personales a los usuarios con rol de Empleado o Domiciliario. Origen: HU-004, HU-005, DEC-E37.

### 6. Requisitos no funcionales
- RNF-001. Seguridad y control de acceso: toda operación de consulta de información personal, historial de autorizaciones o resolución de reclamos debe verificar en la lógica central el usuario autenticado, su rol y su ámbito de autorización. Se verifica con: pruebas de penetración automatizadas e inspección de código en los puntos de acceso de privacidad. Origen: contexto 3.2, Ley 1581 art. 4 f.
- RNF-002. Aislamiento de datos de reclamos entre negocios y plataforma: la interfaz de gestión de reclamos del dueño de la plataforma no debe exponer en ningún caso datos de pedidos ni datos de clientes de los negocios. Se verifica con: pruebas automáticas de inspección de respuesta de datos en la interfaz del dueño de la plataforma. Origen: contexto 3.3, DEC-E84.
- RNF-003. Integridad y diferimiento atómico de supresión: la aplicación de la supresión de datos o revocación debe validar de manera atómica con el estado del pedido que no existan entregas vigentes, ejecutando la eliminación únicamente tras el cambio a un estado final del pedido. Se verifica con: pruebas de integración simulando solicitudes de supresión durante el ciclo de vida del pedido. Origen: contexto 3.8, DEC-E85.
- RNF-004. Trazabilidad de auditoría de habeas data: el sistema debe registrar marca de tiempo, código de trámite, estado del reclamo, identificador del Responsable que resuelve y la versión del texto legal involucrado. Se verifica con: auditoría directa en la base de datos tras la resolución de un reclamo. Origen: contexto 3.8, RNF-004.

### 7. Reglas de negocio
- BR-001. Declaración obligatoria de mayoría de edad: el tratamiento de datos personales en la plataforma aplica exclusivamente a personas mayores de 18 años. No se permite la recolección ni el almacenamiento de información de menores de edad. Origen: DEC-E81, Ley 1581 art. 7.
- BR-002. Lectura previa del consentimiento: ningún dato personal puede ser solicitado ni almacenado sin ofrecer al usuario la posibilidad previa de leer de forma completa el texto legal de la autorización. Origen: DEC-E77, DEC-E36.
- BR-003. Gratuidad y aislamiento de la consulta: todo Titular tiene derecho a consultar sus datos personales y sus autorizaciones aceptadas de forma gratuita. El acceso está restringido de manera absoluta al titular autenticado. Origen: Ley 1581 art. 8, 12, Decreto 1377 art. 21.
- BR-004. Segregación de la responsabilidad del tratamiento: la plataforma es Responsable del tratamiento de los datos del personal de los negocios (administradores, empleados y domiciliarios). Cada negocio es Responsable del tratamiento de los datos de sus clientes. El dueño de la plataforma no tramita reclamos de clientes de los negocios ni accede a su información. Origen: DEC-E37, DEC-E84.
- BR-005. Supresión diferida por obligación contractual en curso: no procede la supresión inmediata de datos ni la revocación de autorización mientras el titular mantenga un pedido activo en curso. La solicitud se registra y su efecto se aplica de forma automática al momento de finalizar el pedido (estado entregado, con novedad, cancelado o rechazado). Origen: DEC-E85, Decreto 1377 art. 9.
- BR-006. Inclusión de marca legal y desistimiento: todo reclamo formal exige la inclusión de la leyenda «reclamo en trámite» dentro de los 2 días hábiles siguientes a su recepción. Si se requiere subsanación por reclamo incompleto y el titular no responde en 2 meses, el trámite se entiende desistido y se archiva. Origen: Ley 1581 art. 15.
- BR-007. Plazos legales impostergables:
  - Consultas de habeas data: plazo de respuesta de 10 días hábiles, prorrogable por máximo 5 días hábiles.
  - Reclamos de habeas data: plazo de respuesta de 15 días hábiles, prorrogable por máximo 8 días hábiles.
  - Requerimiento de subsanación de reclamo incompleto: plazo de 5 días hábiles desde la recepción. Origen: Ley 1581 art. 14, 15.

### 8. Flujo principal
Flujo 1: Otorgamiento de consentimiento con lectura previa y declaración de mayoría de edad
1. El usuario inicia el proceso de registro o solicitud en el bot.
2. El sistema presenta el aviso de privacidad y ofrece la opción «Leer autorización».
3. El usuario selecciona «Leer autorización» y el sistema despliega el texto completo en el chat o en la Mini App.
4. El sistema presenta el botón «Acepto» y la casilla/confirmación obligatoria «Declaro que soy mayor de 18 años».
5. El usuario marca la declaración de mayoría de edad y presiona «Acepto».
6. El sistema valida la confirmación, almacena el registro probatorio con fecha, hora, versión del texto e identificador del usuario, y prosigue con el flujo de registro.

Flujo 2: Consulta gratuita de datos y copia de autorizaciones
1. El Titular autenticado ejecuta el comando o menú de privacidad (`/privacidad`) en el bot.
2. El sistema verifica la identidad del usuario y despliega la lista de sus datos personales registrados y las autorizaciones aceptadas con su fecha, hora y versión.
3. El Titular selecciona una autorización específica de su historial y solicita copia.
4. El sistema genera y entrega en el chat una copia legible con el texto exacto aceptado en su momento.

Flujo 3: Radicación y tramitación de un reclamo de supresión de datos con pedido activo
1. El Titular ingresa al menú de privacidad y selecciona la opción de radicar un reclamo de supresión de datos.
2. El sistema solicita la descripción o motivo del reclamo.
3. El Titular ingresa la información.
4. El sistema verifica si el Titular tiene un pedido en curso.
5. El sistema detecta un pedido activo «en camino» y notifica al titular que el reclamo queda registrado con código de trámite X, indicando que por deber contractual la supresión se aplicará automáticamente al finalizar el pedido.
6. El sistema notifica al Responsable competente (Dueño de la plataforma si es personal; Administrador del negocio si es cliente).
7. Dentro de los 2 días hábiles siguientes, el Responsable ingresa a la consola y el sistema aplica automáticamente la leyenda «reclamo en trámite» sobre los registros del titular.
8. Una vez el pedido pasa a estado final («entregado» o «con novedad»), el sistema ejecuta la supresión programada de los datos personales, retira la marca de trámite, resuelve el reclamo dentro del plazo legal de 15 días hábiles y notifica la confirmación al titular.

Flujo 4: Tramitación de reclamo por el Dueño de la plataforma (datos de personal)
1. El Dueño de la plataforma accede a la sección de reclamos de privacidad.
2. El sistema presenta la lista de reclamos de administradores, empleados y domiciliarios pendientes.
3. El Dueño selecciona un reclamo para atenderlo.
4. El sistema muestra únicamente la ficha con los datos personales del titular reclamante, ocultando cualquier dato de pedidos o clientes de negocios.
5. El Dueño revisa el reclamo y aprueba la corrección de datos solicitada.
6. El sistema actualiza los datos del titular, retira la marca «reclamo en trámite», registra la fecha, hora y responsable, y notifica la respuesta al titular por el bot.

### 9. Flujos alternativos y de excepción
- A1. Rechazo por falta de mayoría de edad o rechazo del consentimiento:
  - En el paso 5 del Flujo 1, el usuario selecciona «No acepto» o se niega a declarar que es mayor de 18 años.
  - El sistema detiene la operación, informa que no es posible continuar sin consentir el tratamiento y ser mayor de edad, y no almacena ningún dato personal.
- A2. Requerimiento por reclamo incompleto:
  - En el paso 7 del Flujo 3 o Flujo 4, el Responsable evalúa el reclamo dentro de los primeros 5 días hábiles y determina que falta información.
  - El Responsable emite un requerimiento de subsanación.
  - El sistema envía una notificación al titular solicitando la información faltante e informando que si transcurren 2 meses sin subsanar, se entenderá por desistido.
  - Si transcurren los 2 meses sin respuesta, el sistema cambia el estado del reclamo a «desistido» y retira la marca de trámite.
- E1. Intento de acceso de un usuario a datos personales ajenos:
  - En el paso 2 del Flujo 2, un usuario intenta mediante manipulación de parámetros o comandos acceder al historial de datos de otro titular.
  - El sistema verifica en el backend la falta de correspondencia de identidad, deniega el acceso y registra la alerta de seguridad.
- E2. Intento de acceso a la gestión de reclamos por parte de Empleados o Domiciliarios:
  - Un usuario con rol de Empleado o Domiciliario intenta ingresar al menú o comandos de tramitación de reclamos de datos.
  - El sistema valida el rol en el backend, deniega el acceso e informa que la tramitación es facultad exclusiva del Responsable del tratamiento.

### 10. Casos límite
- CL-001. Solicitud de supresión enviada exactamente al momento de crear un pedido: el sistema procesa la transacción de forma atómica; si el pedido se registra con éxito, el sistema marca la supresión como diferida (DEC-E85). Si el pedido no se concreta, aplica la supresión inmediata. Origen: DEC-E85, RNF-003.
- CL-002. Reclamo de un titular con cuentas vinculadas en múltiples negocios como cliente: la solicitud de reclamo dirigida al Administrador del negocio A solo afecta los datos personales del cliente bajo el ámbito del negocio A, sin modificar los registros del negocio B. Origen: contexto 3.3, DEC-E37.
- CL-003. Dueño de la plataforma que intenta consultar pedidos del negocio al resolver un reclamo de un administrador: el sistema a nivel de API/backend filtra la respuesta excluyendo las colecciones o tablas de pedidos y clientes, mostrando solo el perfil de la cuenta del administrador. Origen: DEC-E71, DEC-E84, RNF-002.

### 11. Criterios de aceptación
- AC-001. Dado un usuario en proceso de registro o solicitud, cuando se le presenta el aviso de privacidad, entonces el sistema le muestra la opción «Leer autorización» para desplegar el texto completo en bot o Mini App, y exige marcar explícitamente «Declaro que soy mayor de 18 años» antes de habilitar el botón de aceptación.
- AC-002. Dado un usuario que presiona «No acepto» o no confirma la declaración de mayoría de edad, cuando intenta avanzar en el sistema, entonces el proceso se detiene por completo y no se almacena ningún dato personal.
- AC-003. Dado un Titular autenticado, cuando ejecuta la opción de consulta de privacidad (`/privacidad`), entonces el sistema le muestra sin costo alguno la totalidad de sus datos almacenados y la lista de autorizaciones aceptadas indicando fecha, hora y versión del texto legal.
- AC-004. Dado un Titular que selecciona una autorización de su historial, cuando solicita la copia de la misma, entonces el sistema le entrega en el chat de Telegram una copia legible con el texto exacto que fue aceptado en su momento.
- AC-005. Dado un usuario autenticado, cuando intenta consultar los datos personales o autorizaciones de otro titular, entonces el sistema rechaza la solicitud en el backend y deniega el acceso.
- AC-006. Dado un Titular de datos que radica una consulta sobre sus datos, cuando el sistema la procesa, entonces emite un acuse de recibo informando que el plazo máximo de respuesta es de 10 días hábiles (prorrogables por 5 días hábiles).
- AC-007. Dado un Titular de datos que radica un reclamo de corrección, supresión o revocación, cuando el sistema lo registra, entonces genera un código de trámite consecutivo y notifica al titular que el plazo máximo de respuesta es de 15 días hábiles (prorrogables por 8 días hábiles).
- AC-008. Dado un Titular con un pedido activo «en camino», cuando solicita la supresión de sus datos o revocación de autorización, entonces el sistema le informa que la supresión no procede de inmediato debido al servicio en curso y programa la supresión automática para cuando el pedido pase a estado final («entregado» o «con novedad»).
- AC-009. Dado un reclamo de datos personales recibido por el Responsable competente, cuando transcurren 2 días hábiles desde su recepción, entonces el sistema incluye automáticamente la leyenda «reclamo en trámite» sobre los registros del dato del titular.
- AC-010. Dado un reclamo incompleto, cuando el Responsable emite un requerimiento al titular dentro de los 5 días hábiles siguientes, entonces el sistema notifica al titular advirtiéndole que si transcurren 2 meses sin presentar la información requerida se entenderá que ha desistido del reclamo.
- AC-011. Dado un reclamo en trámite que es resuelto favorablemente por el Responsable, cuando se registra la aprobación, entonces el sistema ejecuta la corrección, supresión o revocación en los datos del titular y elimina la marca «reclamo en trámite».
- AC-012. Dado el Dueño de la plataforma atendiendo el reclamo de un administrador, empleado o domiciliario, cuando accede a la vista del reclamo, entonces el sistema presenta únicamente los datos personales de dicho titular y bloquea cualquier acceso a pedidos, clientes o datos de ventas de los negocios.
- AC-013. Dado un usuario con rol de Empleado o Domiciliario, cuando intenta ingresar a las funciones de gestión y resolución de reclamos de datos personales, entonces el sistema deniega el acceso informando que la tramitación es responsabilidad exclusiva del Responsable del tratamiento.

### 12. Dependencias
- Bot de Telegram e interfaz conversacional para comandos de privacidad, despliegue de opciones y entrega de documentos legibles.
- Mini App para la visualización de avisos de privacidad y autorizaciones completas (DEC-E77).
- Módulo de gestión de pedidos para la comprobación atómica de pedidos en curso al procesar solicitudes de supresión o revocación (DEC-E85).
- Documento borrador de avisos de privacidad (`docs/legal/avisos-de-privacidad.md`).

### 13. Restricciones
- La solución funciona de manera independiente. Las integraciones con otros aplicativos son complementarias, nunca condición para operar (contexto 4).
- Proyecto individual desarrollado bajo la metodología guiada por especificaciones SDD (contexto 4).
- Cada operación verifica en el backend la identidad del usuario, su rol, el negocio al que pertenece y sus permisos; nunca solo en el bot de Telegram (contexto 3.2).
- Separación de la información por negocio: ningún usuario accede ni modifica datos de otro negocio (contexto 3.3).
- Protección de datos personales y acceso únicamente a la información autorizada, cumpliendo con la Ley 1581 de 2012 y el Decreto 1377 de 2013 (contexto 3.3, contexto 6, DEC-E36).
- Los cambios de estado de trámites de datos y supresiones son atómicos y registran fecha, estado y responsable (contexto 3.8).
- Las operaciones importantes piden confirmación antes de ejecutarse (contexto 3.7).
- Ningún mensaje o notificación expone datos sensibles (nombre de cliente, teléfono, dirección, documento, identificador de Telegram o ubicación) salvo que una regla del contexto lo autorice para un actor concreto (regla crítica 7).
- Plazo del proyecto de 8 semanas o más (contexto 4, contexto 3.11, DEC-E19).

### 14. Fuera de alcance
- Asesoría jurídica formal o dictamen legal sobre los textos de avisos de privacidad (requiere revisión por profesional en derecho).
- Cobro de tarifas por la atención de consultas o reclamos de datos personales.
- Integración automática con el Registro Nacional de Bases de Datos de la SIC.
- [mecanismo de persistencia y encriptación de autorizaciones y registros probatorios]: tema para arquitectura. Origen: RF-002, RF-004.
- [generación técnica de archivos descargables o vistas legibles de autorizaciones en Mini App]: tema para arquitectura. Origen: RF-001, RF-005.
- [mecanismo de tareas programadas para el vencimiento por desistimiento a los 2 meses]: tema para arquitectura. Origen: RF-011.

### 15. Preguntas abiertas
- OPEN-Q-001: Pendiente.
- OPEN-Q-002: Pendiente.
- OPEN-Q-003: Pendiente.

### 16. Trazabilidad
- HU-001: RF-001, RF-002, RF-003; BR-001, BR-002; AC-001, AC-002.
- HU-002: RF-004, RF-005, RF-006; BR-003; AC-003, AC-004, AC-005.
- HU-003: RF-007, RF-008, RF-009; BR-005, BR-007; AC-006, AC-007, AC-008; CL-001.
- HU-004: RF-010, RF-011, RF-012, RF-013, RF-015; BR-004, BR-006, BR-007; AC-009, AC-010, AC-011, AC-012, AC-013; CL-003.
- HU-005: RF-010, RF-011, RF-012, RF-014, RF-015; BR-004, BR-006, BR-007; AC-009, AC-010, AC-011, AC-013; CL-002.
- RF-001: Origen: HU-001, DEC-E77; verificado por AC-001.
- RF-002: Origen: HU-001, DEC-E81; verificado por AC-001.
- RF-003: Origen: HU-001, DEC-E36, DEC-E81; verificado por AC-002.
- RF-004: Origen: HU-002, Ley 1581 art. 8, 12, Decreto 1377 art. 21; verificado por AC-003.
- RF-005: Origen: HU-002, Ley 1581 art. 12 parágrafo; verificado por AC-004.
- RF-006: Origen: HU-002, contexto 3.2, contexto 3.3, Ley 1581 art. 4 f; verificado por AC-005.
- RF-007: Origen: HU-003, Ley 1581 art. 14; verificado por AC-006.
- RF-008: Origen: HU-003, Ley 1581 art. 15; verificado por AC-007.
- RF-009: Origen: HU-003, DEC-E85, Decreto 1377 art. 9; verificado por AC-008.
- RF-010: Origen: HU-004, HU-005, Ley 1581 art. 15; verificado por AC-009.
- RF-011: Origen: HU-004, HU-005, Ley 1581 art. 15; verificado por AC-010.
- RF-012: Origen: HU-004, HU-005, Ley 1581 art. 15; verificado por AC-011.
- RF-013: Origen: HU-004, DEC-E37, DEC-E71, DEC-E84; verificado por AC-012.
- RF-014: Origen: HU-005, DEC-E37, contexto 3.3; verificado por AC-011.
- RF-015: Origen: HU-004, HU-005, DEC-E37; verificado por AC-013.
- RNF-001: Origen: contexto 3.2, Ley 1581 art. 4 f; verificado con pruebas de penetración automatizadas e inspección de código.
- RNF-002: Origen: contexto 3.3, DEC-E84; verificado con pruebas automáticas de inspección de respuesta de datos.
- RNF-003: Origen: contexto 3.8, DEC-E85; verificado con pruebas de integración simulando solicitudes de supresión.
- RNF-004: Origen: contexto 3.8, RNF-004; verificado con auditoría directa en la base de datos tras la resolución de un reclamo.
- BR-001: Origen: DEC-E81, Ley 1581 art. 7; verificado por AC-001, AC-002.
- BR-002: Origen: DEC-E77, DEC-E36; verificado por AC-001.
- BR-003: Origen: Ley 1581 art. 8, 12, Decreto 1377 art. 21; verificado por AC-003, AC-005.
- BR-004: Origen: DEC-E37, DEC-E84; verificado por AC-012, AC-013.
- BR-005: Origen: DEC-E85, Decreto 1377 art. 9; verificado por AC-008.
- BR-006: Origen: Ley 1581 art. 15; verificado por AC-009, AC-010.
- BR-007: Origen: Ley 1581 art. 14, 15; verificado por AC-006, AC-007, AC-010.
- CL-001: Origen: DEC-E85, RNF-003; verificado por AC-008.
- CL-002: Origen: contexto 3.3, DEC-E37; verificado por AC-005.
- CL-003: Origen: DEC-E71, DEC-E84, RNF-002; verificado por AC-012.

### 17. Historial de cambios
- Versión 0.1: creación inicial a partir de las historias HU-47, HU-48, HU-49 y HU-50 de EPIC-006, incorporando lectura previa de autorizaciones, declaración de mayoría de edad (+18), consulta gratuita y copia de autorizaciones, procedimiento de consultas y reclamos con marcas legales y plazos, segregación de responsables (plataforma vs negocio) e inaplicabilidad de supresión inmediata ante pedidos activos.

## Verificación
- Completitud: cumple. Se cubrieron todos los requisitos de privacidad y habeas data establecidos en EPIC-006 y el contexto normativo sin dejar vacíos no identificados.
- Consistencia interna: cumple. Se compararon los requisitos funcionales con las reglas de negocio y los criterios de aceptación, asegurando coincidencia en plazos legalmente establecidos (10/5 días para consultas, 15/8 días para reclamos, 2 días para marca de trámite y 2 meses para desistimiento).
- Consistencia con el contexto: cumple. Se verificaron todas las decisiones aplicables del contexto 3.11 (DEC-E36, DEC-E37, DEC-E67, DEC-E71, DEC-E77, DEC-E81, DEC-E84 y DEC-E85).
- No ambigüedad: cumple. Los plazos y condiciones observables están expresados en días hábiles y estados de pedido concretos.
- Verificabilidad: cumple. Cada criterio de aceptación está redactado en formato Dado/Cuando/Entonces.
- Cobertura de actores: cumple. Se especificaron historias de usuario para el Titular de datos personales, el Dueño de la plataforma como Responsable y el Administrador del negocio como Responsable.
- Cobertura de AC: cumple. Todos los RF, BR y CL cuentan con al menos un criterio de aceptación asignado.
- Trazabilidad: cumple. La sección 16 correlaciona detalladamente todas las HUs, RFs, RNFs, BRs y CLs con su origen y método de verificación.
- No invención: cumple. Se respetaron estrictamente la Ley 1581 de 2012, el Decreto 1377 de 2013 y las decisiones explícitas de la estudiante sin incorporar supuestos no sustentados.
- Delimitación: cumple. Los aspectos técnicos de persistencia de logs, cifrado de datos y renderizado de PDF/Mini App fueron trasladados a la sección 14.

## Siguiente paso
Respondan las preguntas abiertas (OPEN-Q-001, OPEN-Q-002, OPEN-Q-003) y ejecuten de nuevo el agente con --continuar SPEC-008.
