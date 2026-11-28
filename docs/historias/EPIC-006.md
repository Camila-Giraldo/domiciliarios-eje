# EPIC-006. Privacidad y derechos del titular — Historias de usuario

Estado: Aprobada por Camila (2026-11-27)
Fecha: 2026-11-27

Origen y validación:
- Generadas por `generador-hu-invest` (agentes-ia/salidas/generador-hu-invest/HU-006_20261127-2001_user-stories_hu-01_hu-37_hu-38.md).
- Revisadas por `user-story-reviewer` (agentes-ia/salidas/user-story-reviewer/RHU-006_20261127-2004_story-review_hu-38_hu-50_hu-01.md).
- Correcciones elegidas por la estudiante y aplicadas por el asistente Claude Code: HU-49 (DEC-E85) y HU-50 (DEC-E84).
- Base normativa: Ley 1581 de 2012 y Decreto 1377 de 2013 (contexto, sección 6); DEC-E36 a DEC-E39, DEC-E77, DEC-E81.

---

### HU-47 — Lectura previa de autorizaciones y declaración de mayoría de edad

Yo, como Titular de datos personales (Administrador, Empleado, Domiciliario o Cliente),  
quiero consultar el texto completo de la autorización antes de aceptarla y declarar que soy mayor de 18 años,  
para otorgar un consentimiento informado y conforme con las normas de protección de datos.

Está hecho cuando:
- Dado cualquier usuario que inicia su registro o solicitud, cuando el sistema le presenta la solicitud de consentimiento de datos personales, entonces le ofrece la opción «Leer autorización» en el bot o la posibilidad de abrirla completa en la Mini App antes de decidir (DEC-E77).
- Dado un usuario que lee o revisa el texto de autorización, cuando presiona el botón «Acepto», entonces el sistema exige la declaración explícita «soy mayor de 18 años» como condición previa para almacenar el registro (DEC-E81).
- Dado un usuario que selecciona «No acepto» o no confirma ser mayor de 18 años, cuando intenta continuar, entonces el sistema detiene el proceso de registro y no almacena sus datos personales (DEC-E81, DEC-E36).

Cómo se simula en el prototipo: Se despliega una vista con el texto íntegro del aviso de privacidad y botones de confirmación de mayoría de edad.

Evaluación INVEST:
| I | N | V | E | S | T |
|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

Comentario INVEST: Refleja fielmente las reglas DEC-E77 y DEC-E81, garantizando la lectura del texto por bot o Mini App y la declaración obligatoria de mayoría de edad.

---

### HU-48 — Consulta gratuita de datos personales y copia de autorizaciones otorgadas

Yo, como Titular de datos personales,  
quiero consultar de forma gratuita mis datos personales registrados y obtener copia de las autorizaciones que he aceptado,  
para ejercer mi derecho de habeas data y conocer cómo se trata mi información.

Está hecho cuando:
- Dado un usuario autenticado en el sistema, cuando ejecuta el comando o menú de privacidad, entonces el sistema le presenta sin costo alguno la totalidad de sus datos personales almacenados y la lista de autorizaciones aceptadas indicando fecha, hora y versión del texto (Ley 1581 art. 8, 12; Decreto 1377 art. 21).
- Dado que el usuario selecciona una autorización de su historial, cuando solicita la copia, entonces el sistema le entrega una copia legible con el texto exacto aceptado en su momento (Ley 1581 art. 12 parágrafo).
- Dado un usuario no autenticado o no autorizado, cuando intenta consultar la información personal de otro titular, entonces el sistema deniega la operación garantizando el acceso técnicamente controlado (Ley 1581 art. 4 f).

Cómo se simula en el prototipo: Un comando `/privacidad` en el chat del usuario desglosa los registros de autorización guardados.

Evaluación INVEST:
| I | N | V | E | S | T |
|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

Comentario INVEST: Es valiosa y estimable al dar cumplimiento a los derechos de consulta de habeas data de cualquier usuario del sistema.

---

### HU-49 — Presentación de reclamos para actualización, supresión o revocación de datos

Yo, como Titular de datos personales,  
quiero presentar un reclamo formal para corregir, suprimir mis datos personales o revocar mi autorización,  
para solicitar el ajuste o retiro de mi información cuando considere que no se cumple la norma o finalizó la relación.

Está hecho cuando:
- Dado un usuario registrado, cuando envía un reclamo de corrección, supresión o revocación de autorización mediante el canal de privacidad, entonces el sistema registra la solicitud, genera un código de trámite y le informa que el plazo máximo de respuesta es de 15 días hábiles, prorrogables por 8 días (Ley 1581 art. 15).
- Dado un usuario que envía una consulta sobre el uso de sus datos, cuando la formula en el sistema, entonces se le expide recibo indicando que la respuesta se dará en un máximo de 10 días hábiles, prorrogables por 5 días (Ley 1581 art. 14).
- Dado un domiciliario o cliente con una obligación contractual o servicio activo en curso (por ejemplo, un pedido en camino), cuando solicita la supresión inmediata de sus datos o la revocación, entonces el sistema le informa que la supresión no procede de inmediato mientras persista el deber legal o contractual de la entrega, y la aplica al terminar el pedido (Decreto 1377 art. 9, DEC-E85).

Cómo se simula en el prototipo: Se registra una solicitud de reclamo asignando un número consecutivo de trámite ficticio.

Evaluación INVEST:
| I | N | V | E | S | T |
|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

Comentario INVEST: Establece de forma testeable los derechos de reclamo del titular respetando las restricciones cuando existen deberes legales o contractuales vigentes.

---

### HU-50 — Atención, tramitación y resolución legal de reclamos por el Responsable

Yo, como Responsable del tratamiento (Dueño de la plataforma para datos de personal y negocios, o Administrador del negocio para datos de sus clientes),  
quiero tramitar y resolver los reclamos de datos personales aplicando las marcas legales, requerimientos y respuestas dentro de los plazos,  
para dar cumplimiento a los procedimientos normativos de habeas data y hacer efectivas las decisiones sobre la información.

Está hecho cuando:
- Dado un reclamo sobre datos personales presentado por un titular, cuando el Responsable competente (Dueño de la plataforma o Administrador del negocio según DEC-E37) lo recibe, entonces el sistema incluye automáticamente la leyenda «reclamo en trámite» en el registro del dato dentro de los 2 días hábiles siguientes (Ley 1581 art. 15).
- Dado un reclamo incompleto, cuando el Responsable requiere al titular dentro de los 5 días hábiles siguientes para que lo subsane, entonces el sistema notifica al titular indicando que si transcurren 2 meses sin presentar la información se entenderá que desistió del reclamo (Ley 1581 art. 15).
- Dado un reclamo en trámite completado, cuando el Responsable emite la respuesta dentro de los 15 días hábiles (o su prórroga de 8 días) y aprueba la solicitud, entonces el sistema aplica la corrección, supresión o revocación solicitada en la información del titular y retira la marca de trámite (Ley 1581 art. 15).
- Dado el dueño de la plataforma, cuando atiende el reclamo de un administrador, empleado o domiciliario, entonces el sistema le muestra solo los datos de ese titular y no los pedidos ni los clientes del negocio (DEC-E84, DEC-E71).
- Dado un usuario con rol de empleado o domiciliario, cuando intenta acceder a la gestión de reclamos de datos personales del negocio, entonces el sistema deniega el acceso informando que la tramitación corresponde exclusivamente al Responsable del tratamiento (DEC-E37).

Cómo se simula en el prototipo: Se conmuta la marca «reclamo en trámite» sobre la ficha simulada del usuario y se ejecuta la acción de respuesta desde la consola del Responsable.

Evaluación INVEST:
| I | N | V | E | S | T |
|---|---|---|---|---|---|
| ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |

Comentario INVEST: Cubre el ciclo completo de tramitación de reclamos diferenciando los ámbitos de responsabilidad (DEC-E37) y la aplicación efectiva de la decisión sobre los datos.
