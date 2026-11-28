<!--
Agente: Specification Agent
Proveedor: gemini
Modelo: gemini-3.5-flash
Fecha: 2026-11-27 20:20
Petición: Cambio solicitado por el equipo sobre la SPEC-004 aprobada: 1) el administrador o el empleado registra pedidos que llegan por otros canales: tipo a domicilio o en el local, fecha, productos del catálogo o valor libre con descripción; si es a domicilio, zona de la lista (de ella sale la tarifa), dirección, teléfono de contacto y punto de entrega marcado en el mapa de la Mini App; marca obligatoria de que el cliente autorizó el tratamiento, con fecha y versión del aviso leído, cuando haya datos personales; la dirección y el teléfono quedan como registro del negocio; un cliente sin Telegram no recibe avisos ni mapa; el pedido a domicilio se asigna y sigue como los demás (HU-40, DEC-E66, DEC-E67, DEC-E82). 2) El cliente comparte, además de la dirección escrita, un pin de ubicación de Telegram obligatorio como punto de entrega (HU-42, HU-12, DEC-E74). 3) El cliente consulta el estado con «ver estado» si el negocio lo tiene activo (HU-41, DEC-E68). 4) Cliente y negocio cancelan solo antes de «recogido» (HU-17, HU-18, DEC-E69). 5) La autorización del cliente se puede leer completa antes de aceptarla e incluye la declaración de ser mayor de 18 años (HU-47, DEC-E77, DEC-E81). Si el alcance queda demasiado grande, propone dividir en una SPEC nueva solo el registro de pedidos por el negocio. Las decisiones están en el contexto 3.11 (DEC-E66 a DEC-E85). Conserva todo lo aprobado que no cambie, actualiza el análisis de impacto y la trazabilidad, sin términos técnicos ni proveedores (no nombres Mapbox, Vercel ni tecnologías). Si algo no está decidido, déjalo como OPEN-Q; no lo inventes.
-->

# Propuesta de división

La solicitud incluye dos alcances funcionales claramente diferenciados: por un lado, la actualización de las reglas de registro, autorización de datos, armado de pedidos, consulta de estado y cancellation por el cliente desde el bot de Telegram; y por otro lado, una funcionalidad nueva para que el personal del negocio registre pedidos recibidos por canales externos (presenciales o telefónicos).

Para mantener especificaciones con un solo propósito, verificables y de tamaño adecuado, se propone la siguiente división:

1. **SPEC-004 (Actualización): Registro del cliente y gestión del pedido por el bot de Telegram**
   - **Alcance:**
     - Posibilidad de leer la autorización de datos completa antes de aceptarla e inclusión obligatoria de la declaración de ser mayor de 18 años (HU-47, DEC-E77, DEC-E81).
     - Exigencia obligatoria del pin de ubicación nativo de Telegram como punto de entrega junto a la dirección escrita al armar el pedido (HU-12, HU-42, DEC-E74).
     - Consulta a demanda del estado del pedido por el cliente mediante el comando «ver estado» según si el negocio tiene activa la opción (HU-41, DEC-E68).
     - Ajuste del límite de cancelación del pedido por el cliente o el negocio hasta antes de estar en estado «recogido» (HU-17, HU-18, DEC-E69).

2. **SPEC-008 (Nueva SPEC): Registro de pedidos por canales externos por el personal del negocio**
   - **Alcance:**
     - Registro por parte del administrador o empleado de pedidos recibidos por otros canales (en el local o a domicilio) (HU-40, DEC-E66).
     - Ingreso de fecha, productos del catálogo o valor libre con descripción.
     - Para pedidos a domicilio: selección de zona de la lista (determina tarifa), dirección escrita, teléfono de contacto y marcación del punto de entrega en el mapa de la Mini App (HU-40, DEC-E66, DEC-E82).
     - Registro obligatorio de la confirmación de la autorización del cliente (fecha y versión leída) cuando se registren datos personales (DEC-E67).
     - Tratamiento para clientes sin Telegram (sin avisos ni mapa) y habilitación de asignación, despacho y seguimiento como cualquier pedido a domicilio (DEC-E66, DEC-E67).

---

## Preguntas de aclaración

- OPEN-Q-001. ¿Aprueban dividir la solicitud en dos especificaciones (actualizar la SPEC-004 para la interacción del cliente por el bot y crear la SPEC-008 para el registro de pedidos externos por el personal del negocio)?
  Por qué importa: Permite delimitar las historias de usuario de cada actor, evitar sobrecargar la SPEC-004 con flujos administrativos de canales externos y mantener trazabilidad clara de los criterios de aceptación.
  Crítica: sí
  Propuesta del agente: Aprobar la división en SPEC-004 (pedidos del cliente por bot) y SPEC-008 (pedidos por canales externos por el personal).
  Estado: Pendiente
  Responsable: equipo

- OPEN-Q-002. En caso de aprobar la división, ¿cuál de las dos especificaciones desean procesar e integrar primero (la actualización de la SPEC-004 o la nueva SPEC-008)?
  Por qué importa: Determina qué documento se entregará en la siguiente iteración para aprobación.
  Crítica: sí
  Propuesta del agente: Procesar primero la actualización de la SPEC-004.
  Estado: Pendiente
  Responsable: equipo
