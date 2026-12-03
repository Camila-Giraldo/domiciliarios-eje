# 1. Especificación funcional y criterios de aceptación

Resumen de las 9 SPEC aprobadas. El texto completo (17 secciones cada una: objetivo, contexto, alcance, actores e
historias, RF, RNF, reglas, flujos, casos límite, criterios de aceptación, trazabilidad e historial) está en
`agentes-ia/salidas/specification-agent/aprobadas/`. Fuente de verdad del dominio: `CONTEXTO_PROYECTO.md`.

## 1.1. Problema

Muchos negocios pequeños reciben pedidos por distintos canales y coordinan las entregas a mano. No saben con
facilidad qué pedidos están pendientes, quién los entrega, cuánto cuesta el domicilio ni en qué estado va cada uno.

## 1.2. Producto

Herramienta para que **cada negocio administre sus propios pedidos a domicilio desde Telegram**: catálogo, zonas y
tarifas, toma de pedidos, despacho a sus domiciliarios, seguimiento en tiempo real, historial y reportes. Modelo
comercial previsto: mensualidad fija por negocio, sin comisión por pedido.

Fuera de alcance (contexto §5): no es una central de repartidores, no es un marketplace (no hay buscador de negocios;
el cliente llega por el enlace o QR del negocio), no cobra en línea y no detecta desvíos de ruta.

## 1.3. Actores

| Actor | Qué hace |
|---|---|
| Dueño de la plataforma | Aprueba o rechaza negocios, marca la suscripción (al día o vencida), mantiene los festivos de Colombia. No ve pedidos ni clientes. |
| Administrador del negocio | Configura horarios, zonas y tarifas, formas de pago, tope por domiciliario, catálogo e inventario; aprueba, suspende o elimina personal; despacha; ve historial y **reportes**. |
| Empleado o vendedor | Confirma pedidos, registra pedidos de otros canales, gestiona el catálogo, despacha, ve historial y trazabilidad (no reportes). |
| Domiciliario | Acepta o rechaza asignaciones, marca recogido, sale «en camino» compartiendo su ubicación en tiempo real, entrega y cobra o registra una novedad. |
| Cliente | Pide por el bot o la Mini App, sigue al domiciliario en el mapa, consulta el estado y confirma que recibió. |

## 1.4. De la necesidad a la especificación

```text
Enunciado → CONTEXTO_PROYECTO.md (reglas, dominio, vacíos)
  → 50 historias de usuario en 6 épicas (agente generador-hu-invest + user-story-reviewer)
  → 9 SPEC versionadas (specification-agent), con preguntas abiertas que respondió la estudiante (DEC-E01 a DEC-E131)
  → revisión estática S1 de cada SPEC (qa/revision/informe-SPEC-00X.md)
  → docs/mvp.md: 29 requisitos REQ en 7 incrementos, aprobados por la estudiante
```

## 1.5. Las 9 SPEC aprobadas

| SPEC | Versión | Tema | RF | Reglas | AC |
|---|---|---|---|---|---|
| SPEC-001 | 1.3 | Registro y aprobación de negocio, vinculación, suspensión y eliminación de personal | 26 | 17 | 28 |
| SPEC-002 | 1.6 | Configuración operativa (horarios, festivos, zonas, tarifas, pagos, tope, accesos) y suscripción | 25 | 14 | 29 |
| SPEC-003 | 1.3 | Catálogo por categorías con estados e inventario por producto | 17 | 12 | 21 |
| SPEC-004 | 1.4 | Registro del cliente y toma de pedido por el bot, con reserva de inventario | 21 | 11 | 31 |
| SPEC-005 | 2.2 | Asignación atómica y despacho, tope de carga, «recogido», disponibilidad | 13 | 10 | 18 |
| SPEC-006 | 1.6 | Seguimiento en tiempo real, mapa y ruta en la Mini App, entrega, novedad, confirmación de recibido | 18 | 13 | 31 |
| SPEC-007 | 1.4 | Historial filtrable, trazabilidad y reportes del negocio | 10 | 10 | 18 |
| SPEC-008 | 1.2 | Privacidad y derechos del titular (Ley 1581 de 2012) | 20 | 10 | 19 |
| SPEC-009 | 1.3 | Pedidos registrados por el negocio (en el local o a domicilio) | 15 | 10 | 14 |
| **Total** | | | **165** | **107** | **209** |

### Objetivo de cada SPEC

- **SPEC-001.** Registrar negocios desde el bot con lectura de autorizaciones, declaración de mayoría de edad, contacto
  verificado por Telegram y aprobación del dueño de la plataforma; vincular empleados y domiciliarios por solicitud que
  aprueba el administrador; suspender, eliminar o reactivar personal con motivo obligatorio.
- **SPEC-002.** Parametrizar el negocio: datos del Responsable, horario por día y festivos, formas de pago con tipo fijo,
  valor mínimo, tope de pedidos por domiciliario (1 a 7, por defecto 3), zonas con tarifa ($0 a $50.000), accesos
  separados para clientes y personal, opción «ver estado» y suscripción vencida con cancelación de lo no despachado.
- **SPEC-003.** Gestionar productos por categoría (crear, cambiar precio, activo, agotado o desactivado, reactivar) con
  cantidad disponible y apartada; el producto se agota solo al quedar sin unidades.
- **SPEC-004.** Registrar al cliente en cada negocio, armar el pedido con catálogo, zona, dirección y pin de ubicación
  obligatorio, validar horario, mínimo y duplicados (5 minutos), reservar inventario al enviar y manejar la
  confirmación, el rechazo y la cancelación antes de «recogido».
- **SPEC-005.** Asignar domiciliarios sin pasar el tope, con respuesta en 3 minutos; marcar «recogido»; liberar pedidos
  si el domiciliario se marca no disponible o es suspendido.
- **SPEC-006.** Pasar a «en camino» solo con ubicación en vivo (un pedido en camino por domiciliario), mapa y ruta en la
  Mini App según el rol, ubicación en vivo en los chats, alerta de señal interrumpida a los 2 minutos, entrega con cobro
  o novedad, descuento definitivo del inventario y confirmación de recibido del cliente (24 horas).
- **SPEC-007.** Historial filtrable por fecha, estado, domiciliario, zona y origen; trazabilidad de cada pedido con
  responsables; reportes por estado, por zona y de ventas del catálogo (solo administrador).
- **SPEC-008.** Lectura de autorizaciones, consulta gratuita de datos con copia exacta, consultas y reclamos por
  `/privacidad` con código de trámite y plazos legales, marca «reclamo en trámite», supresión diferida y conservación
  de 1 año con anonimización.
- **SPEC-009.** El administrador o el empleado registra pedidos que llegaron por otros canales, en estado «en
  preparación», con productos del catálogo o valor libre, zona y punto en el mapa, y autorización de datos del cliente.

## 1.6. Ciclo de vida del pedido

```mermaid
stateDiagram-v2
  [*] --> Recibido: el cliente envía el pedido
  [*] --> EnPreparacion: el negocio registra un pedido (SPEC-009)
  Recibido --> EnPreparacion: el negocio confirma
  Recibido --> Rechazado: el negocio rechaza
  EnPreparacion --> ListoParaRecoger
  ListoParaRecoger --> Recogido: el domiciliario asignado lo recoge
  Recogido --> EnCamino: comparte su ubicación en tiempo real
  EnCamino --> Entregado: entrega y registra el cobro
  EnCamino --> ConNovedad: cliente ausente, dirección no encontrada…
  Recibido --> Cancelado
  EnPreparacion --> Cancelado
  ListoParaRecoger --> Cancelado
  Entregado --> [*]
  ConNovedad --> [*]
  Rechazado --> [*]
  Cancelado --> [*]
```

«Asignado» es un dato del pedido, no un estado (DEC-E21). La cancelación solo es posible antes de «recogido».

## 1.7. Reglas de negocio principales

1. Separación por negocio: cada operación verifica usuario, rol, negocio y permiso en el servidor (contexto §3.2–3.3).
2. Un domiciliario pertenece a un solo negocio; una cuenta puede ser cliente de varios (DEC-E03, DEC-E29).
3. Fuera del horario el negocio no recibe pedidos del bot; no hay pedidos programados (DEC-E09).
4. Un barrio sin cobertura se rechaza; la tarifa sale de la zona elegida (DEC-E07, DEC-E43).
5. Un pedido igual del mismo cliente en menos de 5 minutos pide confirmación de duplicado (DEC-E50).
6. El tope de pedidos simultáneos por domiciliario cuenta pendientes, aceptados, recogidos y en camino (DEC-E30, DEC-E40).
7. Sin ubicación en tiempo real no se puede pasar a «en camino»; máximo un pedido en camino por domiciliario.
8. Las unidades se apartan al enviar el pedido, vuelven si se rechaza o cancela y se descuentan al entregar (DEC-E122 a DEC-E127).
9. Los reportes de valor cuentan solo pedidos entregados; los demás estados se muestran aparte (DEC-E34).
10. Autorización previa, expresa e informada antes de tratar datos personales, con fecha y versión (Ley 1581, DEC-E36).

## 1.8. Criterios de aceptación: ejemplos

Todos los AC están en formato Dado / Cuando / Entonces y citan los RF y reglas que verifican.

> **SPEC-004 AC-003.** Dado que la persona intenta registrar su contacto enviando un texto manual en el chat de
> Telegram, cuando se procesa el mensaje, entonces el sistema rechaza el texto y exige presionar el botón nativo de
> Telegram (RF-003).

> **SPEC-006 AC-073.** Dado un pedido «en camino» cuya última ubicación se recibió hace 1 minuto y 59 segundos, cuando
> corre la revisión periódica, entonces el sistema no emite alerta; dado que pasan 2 minutos sin ubicación, cuando
> transcurren como máximo 60 segundos más, entonces el sistema ya registró la interrupción y avisó al administrador y
> a los empleados.

## 1.9. MVP en 7 incrementos

| Incremento | Contenido | REQ |
|---|---|---|
| 1 | Flujo de punta a punta: registro, configuración, catálogo, pedido por el bot, confirmación, asignación, recogido, en camino con ubicación, entrega o novedad | REQ-001 a REQ-010 |
| 2 | Privacidad y derechos del titular (adelantado por decisión de la estudiante, DEC-E97) | REQ-021 a REQ-023 |
| 3 | Mapa y ruta en la Mini App, ubicación en vivo en los chats, señal interrumpida, «ver estado» | REQ-011 a REQ-014 |
| 4 | Pedidos registrados por el negocio; suspensión y eliminación de personal | REQ-015 a REQ-017 |
| 5 | Historial, trazabilidad, reportes y borrado de recorridos a los 30 días | REQ-018 a REQ-020 |
| 6 | Inventario por producto (agregado tras probar el MVP) | REQ-024 a REQ-027 |
| 7 | Confirmación de recibido por el cliente (agregado tras probar el MVP) | REQ-028, REQ-029 |

Nada quedó fuera del MVP (DEC-E80). Detalle por requisito en `docs/mvp.md`.

## 1.10. Trazabilidad

Cadena completa: **Historia (HU) → SPEC/RF → AC → caso TC → prueba automatizada → ejecución**. La matriz
`qa/trazabilidad.md` tiene 244 filas, una por caso, todas en verde; cada uno de los 209 AC tiene al menos un caso.
Ver [05-plan-y-evidencias-de-pruebas.md](05-plan-y-evidencias-de-pruebas.md).
