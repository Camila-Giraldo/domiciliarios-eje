# MVP — v0

estado: aprobado
aprobado_por: Camila (2026-11-27)
hash_specs: 8313ba027cae
rondas_de_negociacion: 0

> Documento compartido. Cada sección tiene un solo dueño.
> - Requisitos: los escribe el Agente de Especificaciones (modo «priorizar MVP»).
> - Corte técnico: lo escribe el Agente de Arquitectura (modo «cortar MVP»).
> - Observaciones: ambos, solo comentarios. Ninguno edita la sección del otro.
> - Registro de decisiones: ambos, con ronda, cambio, quién lo pidió y quién aprobó.
>
> Puerta humana: hasta que una persona escriba `estado: aprobado` y `aprobado_por`, QA y construcción no arrancan.

## Requisitos            (dueño: Especificaciones)

| REQ | SPEC | Prioridad | Canal(es) | AC verificables | Depende de | Origen |
|-----|------|-----------|-----------|-----------------|------------|--------|
| SPEC-001/REQ-001 | SPEC-001 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-016, AC-017, AC-018, AC-019, AC-020, AC-025, AC-028 (cubre RF-001 a RF-008, RF-017 a RF-020, RF-025) | Ninguno | CONFIRMADO (DEC-E96, DEC-E01, DEC-E36, DEC-E77, DEC-E81) |
| SPEC-001/REQ-002 | SPEC-001 | Debe (incremento 1) | telegram | AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-014, AC-015, AC-025 (cubre RF-009 a RF-016, RF-025) | SPEC-001/REQ-001 | CONFIRMADO (DEC-E96, DEC-E02, DEC-E03, DEC-E38, DEC-E42) |
| SPEC-002/REQ-003 | SPEC-002 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-017, AC-018, AC-019, AC-020, AC-021, AC-022, AC-025, AC-026, AC-027, AC-028, AC-029 (cubre RF-001 a RF-013, RF-020, RF-021, RF-024, RF-025) | SPEC-001/REQ-001 | CONFIRMADO (DEC-E96, DEC-E40, DEC-E41, DEC-E43, DEC-E51, DEC-E53, DEC-E57) |
| SPEC-002/REQ-004 | SPEC-002 | Debe (incremento 1) | telegram | AC-011, AC-012, AC-013, AC-014, AC-015, AC-016 (cubre RF-014 a RF-019) | SPEC-001/REQ-001 | CONFIRMADO (DEC-E96, DEC-E26) |
| SPEC-003/REQ-005 | SPEC-003 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-014, AC-015 (cubre RF-001 a RF-010, RF-011, RF-012) | SPEC-001/REQ-001, SPEC-002/REQ-003 | CONFIRMADO (DEC-E96, DEC-E06, DEC-E27, DEC-E28, DEC-E45, DEC-E46, DEC-E48, DEC-E49) |
| SPEC-004/REQ-006 | SPEC-004 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-019, AC-020, AC-021, AC-024, AC-026, AC-027, AC-028 (cubre RF-001 a RF-010, RF-016 a RF-018) | SPEC-002/REQ-003, SPEC-003/REQ-005 | CONFIRMADO (DEC-E96, DEC-E04, DEC-E07, DEC-E08, DEC-E10, DEC-E20, DEC-E29, DEC-E50, DEC-E52) |
| SPEC-004/REQ-007 | SPEC-004 | Debe (incremento 1) | telegram | AC-014, AC-015, AC-016, AC-017, AC-018 (cubre RF-011 a RF-015) | SPEC-004/REQ-006 | CONFIRMADO (DEC-E96, DEC-E13, DEC-E21, DEC-E22, DEC-E69) |
| SPEC-005/REQ-008 | SPEC-005 | Debe (incremento 1) | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-018 (cubre RF-001 a RF-006) | SPEC-001/REQ-002, SPEC-004/REQ-007 | CONFIRMADO (DEC-E96, DEC-E11, DEC-E12, DEC-E23, DEC-E30, DEC-E54, DEC-E79) |
| SPEC-005/REQ-009 | SPEC-005 | Debe (incremento 1) | telegram | AC-010, AC-011, AC-012, AC-013, AC-014, AC-017 (cubre RF-007 a RF-012) | SPEC-005/REQ-008 | CONFIRMADO (DEC-E96, DEC-E31, DEC-E32, DEC-E69) |
| SPEC-006/REQ-010 | SPEC-006 | Debe (incremento 1) | telegram | AC-050, AC-051, AC-052, AC-053, AC-054, AC-055, AC-056, AC-066, AC-067 (cubre RF-050 a RF-055) | SPEC-005/REQ-009 | CONFIRMADO (DEC-E96, DEC-E14, DEC-E21, DEC-E22, DEC-E38, DEC-E55, DEC-E56, DEC-E57, DEC-E75) |
| SPEC-008/REQ-021 | SPEC-008 | Incremento 2 | telegram | AC-001, AC-002, AC-003, AC-004, AC-005 (cubre RF-001 a RF-006) | SPEC-001/REQ-001, SPEC-004/REQ-006 | CONFIRMADO (DEC-E36, DEC-E77, DEC-E81, Ley 1581 art. 8 y 12) |
| SPEC-008/REQ-022 | SPEC-008 | Incremento 2 | telegram | AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-015, AC-016, AC-017, AC-019 (cubre RF-007 a RF-014, RF-016 a RF-020) | SPEC-008/REQ-021, SPEC-005/REQ-009 | CONFIRMADO (DEC-E37, DEC-E84, DEC-E85, DEC-E88, DEC-E89, Ley 1581 art. 14 y 15) |
| SPEC-008/REQ-023 | SPEC-008 | Incremento 2 | telegram | AC-014, AC-018 (cubre RF-015) | SPEC-008/REQ-022 (los pedidos registrados por el negocio se anonimizan igual cuando llegue SPEC-009/REQ-015) | CONFIRMADO (DEC-E87, Decreto 1377 art. 11) |
| SPEC-006/REQ-011 | SPEC-006 | Incremento 3 | telegram | AC-059, AC-060, AC-061, AC-062, AC-063, AC-068 (cubre RF-057, RF-058, RF-061) | SPEC-006/REQ-010 | CONFIRMADO (DEC-E16, DEC-E73, DEC-E74) |
| SPEC-006/REQ-012 | SPEC-006 | Incremento 3 | telegram | AC-057, AC-058, AC-069, AC-070, AC-071, AC-072, AC-073 (cubre RF-056, RF-062) | SPEC-006/REQ-010 | CONFIRMADO (DEC-E24, DEC-E67, DEC-E73, DEC-E79, DEC-E93) |
| SPEC-004/REQ-013 | SPEC-004 | Incremento 3 | telegram | AC-022, AC-023, AC-025 (cubre RF-019) | SPEC-004/REQ-006 | CONFIRMADO (DEC-E68, DEC-E74) |
| SPEC-002/REQ-014 | SPEC-002 | Incremento 3 | telegram | AC-023, AC-024 (cubre RF-022, RF-023) | SPEC-002/REQ-003 | CONFIRMADO (DEC-E68) |
| SPEC-009/REQ-015 | SPEC-009 | Incremento 4 | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-007, AC-008, AC-009, AC-010, AC-011, AC-012 (cubre RF-001 a RF-013) | SPEC-002/REQ-003, SPEC-003/REQ-005, SPEC-005/REQ-009, SPEC-006/REQ-011 | CONFIRMADO (DEC-E66, DEC-E67, DEC-E82, DEC-E86, DEC-E90, DEC-E91, DEC-E92, DEC-E93, DEC-E94) |
| SPEC-001/REQ-016 | SPEC-001 | Incremento 4 | telegram | AC-021, AC-022, AC-023, AC-024, AC-026, AC-027 (cubre RF-021 a RF-024, RF-026) | SPEC-001/REQ-002, SPEC-005/REQ-009 | CONFIRMADO (DEC-E70, DEC-E83) |
| SPEC-005/REQ-017 | SPEC-005 | Incremento 4 | telegram | AC-015, AC-016 (cubre RF-013) | SPEC-001/REQ-016 | CONFIRMADO (DEC-E70, DEC-E83) |
| SPEC-007/REQ-018 | SPEC-007 | Incremento 5 | telegram | AC-001, AC-002, AC-003, AC-004, AC-005, AC-006, AC-014, AC-016, AC-017 (cubre RF-001 a RF-003, RF-009) | SPEC-005/REQ-009, SPEC-006/REQ-010, SPEC-009/REQ-015 | CONFIRMADO (DEC-E33, DEC-E59, DEC-E66, DEC-E69) |
| SPEC-007/REQ-019 | SPEC-007 | Incremento 5 | telegram | AC-007, AC-008, AC-009, AC-010, AC-011, AC-012, AC-013, AC-015 (cubre RF-004 a RF-008) | SPEC-007/REQ-018 | CONFIRMADO (DEC-E18, DEC-E28, DEC-E34, DEC-E59) |
| SPEC-006/REQ-020 | SPEC-006 | Incremento 5 | telegram | AC-064, AC-065 (cubre RF-059, RF-060) | SPEC-006/REQ-010, SPEC-007/REQ-018 | CONFIRMADO (DEC-E15, DEC-E33) |
| SPEC-003/REQ-024 | SPEC-003 | Incremento 6 | telegram | AC-016, AC-017, AC-018, AC-019, AC-020, AC-021 (cubre RF-013 a RF-017) | SPEC-003/REQ-005 | CONFIRMADO (DEC-E122, DEC-E125, DEC-E127) |
| SPEC-004/REQ-025 | SPEC-004 | Incremento 6 | telegram | AC-029, AC-030, AC-031 (cubre RF-020, RF-021) | SPEC-003/REQ-024, SPEC-004/REQ-006 | CONFIRMADO (DEC-E123, DEC-E124) |
| SPEC-006/REQ-026 | SPEC-006 | Incremento 6 | telegram | AC-074, AC-075 (cubre RF-063) | SPEC-004/REQ-025, SPEC-006/REQ-010 | CONFIRMADO (DEC-E124) |
| SPEC-009/REQ-027 | SPEC-009 | Incremento 6 | telegram | AC-013, AC-014 (cubre RF-014, RF-015) | SPEC-004/REQ-025, SPEC-009/REQ-015 | CONFIRMADO (DEC-E124, DEC-E126) |
| SPEC-006/REQ-028 | SPEC-006 | Incremento 7 | telegram | AC-076, AC-077, AC-078, AC-079, AC-080 (cubre RF-064 a RF-067) | SPEC-006/REQ-010 | CONFIRMADO (DEC-E128 a DEC-E131) |
| SPEC-007/REQ-029 | SPEC-007 | Incremento 7 | telegram | AC-018 (cubre RF-010) | SPEC-006/REQ-028, SPEC-007/REQ-018 | CONFIRMADO (DEC-E128 a DEC-E130) |

### Bloqueados
- Ninguno. Todos los requisitos disponen de criterios de aceptación verificables en formato Dado/Cuando/Entonces y especificaciones aprobadas.

### Fuera del MVP
- Ninguno (DEC-E80). Todo lo especificado se construye; el orden de entrega se distribuye en 5 incrementos sucesivos sin exclusiones.

### Justificación de orden e incrementos por dependencias
- Incremento 1: Flujo básico de punta a punta (MVP): registro de negocio y personal con autorizaciones básicas, configuración y catálogo, pedido del cliente por el bot, confirmación, asignación, «recogido», «en camino» con ubicación en tiempo real y entrega con cobro o novedad (DEC-E96).
- Incremento 2: Privacidad integral y derechos del titular (SPEC-008): consulta de datos y copia de autorizaciones, consultas y reclamos con plazos legales, marcas de trámite y conservación de 1 año. Camila lo adelantó para que esté construido antes de cualquier uso con datos reales (DEC-E97).
- Incremento 3: Seguimiento visual y geográfico: mapa y ruta en la Mini App, ubicación en vivo en los chats, señal interrumpida, «ver estado» y pin obligatorio.
- Incremento 4: Pedidos registrados por el negocio (SPEC-009) y suspensión o eliminación de personal; usa el punto de entrega en el mapa del incremento 3.
- Incremento 5: Historial y reportes (SPEC-007) y consulta y depuración de recorridos a los 30 días; necesita pedidos del bot y del negocio.
- Incremento 6: Inventario por producto (SPEC-003, SPEC-004, SPEC-006, SPEC-009): cantidad, reserva al enviar el pedido y descuento al entregar; se agregó tras las pruebas del MVP (DEC-E122 a DEC-E127).
- Incremento 7: Confirmación de recibido por el cliente (SPEC-006, SPEC-007); se agregó tras las pruebas del MVP (DEC-E128 a DEC-E131).

## Corte técnico         (dueño: Arquitectura)

| REQ | Módulo | Construye | Esfuerzo (S/M/L) | Riesgo | Tratamiento | Orden |
|-----|--------|-----------|------------------|--------|-------------|-------|
| SPEC-001/REQ-001 | identidad | B2 | M (Registro bot negocio/admin, botón contacto nativo, autorización +18) | Pausa Supabase Free por inactividad inicial | real | 1.1 |
| SPEC-001/REQ-002 | identidad | B2 | S (Solicitudes de vinculación personal, generación QR/enlace y aprobación) | Pausa Supabase Free | real | 1.2 |
| SPEC-002/REQ-003 | configuracion | B2 | M (Configuración de horarios, festivos, zonas, tarifas, formas de pago y tope 1-7) | Ninguno | real | 1.3 |
| SPEC-002/REQ-004 | configuracion | B1 | S (Marcación suscripción vencida y cancelación atómica no despachados) | Cuotas Vercel por ejecuciones de notificación | real | 1.4 |
| SPEC-003/REQ-005 | catalogo | B3 | L (Catálogo por chat y Mini App, categorías, activo/agotado/desactivado, imágenes Supabase Storage) | Cuotas Vercel y almacenamiento Supabase | real | 1.5 |
| SPEC-004/REQ-006 | pedidos | B2 | L (Toma pedido bot cliente, zonas, pin obligatorio, revalidación catálogo, duplicados 5 min) | Cuotas Vercel en webhooks conversacionales | real | 1.6 |
| SPEC-004/REQ-007 | pedidos | B2 | M (Transiciones de estado recibido -> preparación, confirmación/rechazo y cancelaciones) | Ninguno | real | 1.7 |
| SPEC-005/REQ-008 | despacho | B2 | L (Consola despacho y asignación atómica domiciliario con UPDATE condicional SQL) | Pausa Supabase / Concurrencia atómica SQL | real | 1.8 |
| SPEC-005/REQ-009 | despacho | B2 | M (Respuesta 3 min domiciliario via cron 1 min, disponibilidad y marcación recogido) | Pausa Supabase si falla el cron externo de 1 min | real | 1.9 |
| SPEC-006/REQ-010 | seguimiento | B2 | L (Paso a en camino con ubicación GPS nativa Telegram, cobro al entregar y novedades) | Celular quieto en Telegram / Pérdida señal GPS | real | 1.10 |
| SPEC-008/REQ-021 | privacidad | B2 | M (Lectura previa autorizaciones, confirmación +18 y consulta de datos Ley 1581) | Ninguno | real | 2.1 |
| SPEC-008/REQ-022 | privacidad | B2 | L (Trámites `/privacidad`, código trámite, marca reclamo en trámite, prórrogas) | Ninguno | real | 2.2 |
| SPEC-008/REQ-023 | privacidad | B1 | S (Anonimización irreversible de pedidos tras 1 año via Vercel Cron diario) | Pausa Supabase / Falla Vercel Cron | real | 2.3 |
| SPEC-006/REQ-011 | seguimiento | B3 | L (Mapa interactivo Mini App en React + Vite, Mapbox GL JS y trazado ruta Directions API) | Licencia de Mapbox ("vehicle usage") / Cuotas Mapbox | real | 3.1 |
| SPEC-006/REQ-012 | seguimiento | B2 | M (Actualización `editMessageLiveLocation` en chat Telegram y alerta GPS 2 min via cron) | Celular quieto en Telegram / Rate limit Bot API | real | 3.2 |
| SPEC-004/REQ-013 | pedidos | B2 | S (Consulta manual "ver estado" para el cliente en el bot) | Ninguno | real | 3.3 |
| SPEC-002/REQ-014 | configuracion | B2 | S (Parámetro para activar/desactivar la consulta de estado al cliente) | Ninguno | real | 3.4 |
| SPEC-009/REQ-015 | pedidos_negocio | B3 | L (Pedidos creados por negocio en mapa Mini App, catálogo/libre, certificación datos) | Licencia Mapbox / Cuotas Vercel en Mini App | real | 4.1 |
| SPEC-001/REQ-016 | identidad | B2 | M (Suspensión y eliminación de personal con motivo obligatorio) | Ninguno | real | 4.2 |
| SPEC-005/REQ-017 | despacho | B1 | S (Liberación atómica de pedidos asignados no en camino al suspender/eliminar personal) | Pausa Supabase / UPDATE condicional SQL | real | 4.3 |
| SPEC-007/REQ-018 | reportes | B2 | M (Historial cronológico de eventos y trazabilidad filtrable por origen/zona/estado) | Cuotas Vercel por tiempo de ejecución de reportes | real | 5.1 |
| SPEC-007/REQ-019 | reportes | B2 | M (Reportes consolidados ventas/zonas/estados con regla de desempate alfabético) | Cuotas Vercel por tiempo de ejecución SQL | real | 5.2 |
| SPEC-006/REQ-020 | seguimiento | B1 | S (Purga permanente de coordenadas de recorrido a los 30 días via Vercel Cron) | Pausa Supabase / Falla Vercel Cron | real | 5.3 |
| SPEC-003/REQ-024 | catalogo | B1 | M (Cantidad disponible y apartada por producto, agotado automático y recordatorio de productos sin cantidad) | Ninguno | real | 6.1 |
| SPEC-004/REQ-025 | pedidos | B1 | M (Reserva atómica de unidades al enviar el pedido y devolución al rechazar o cancelar) | Concurrencia: UPDATE condicional SQL | real | 6.2 |
| SPEC-006/REQ-026 | seguimiento | B1 | S (Descuento definitivo de unidades al entregar o con novedad) | Ninguno | real | 6.3 |
| SPEC-009/REQ-027 | pedidos_negocio | B1 | S (Reserva y descuento en pedidos del negocio; valores libres sin inventario) | Ninguno | real | 6.4 |
| SPEC-006/REQ-028 | seguimiento | B2 | S (Aviso al cliente con «Sí, lo recibí» o «No lo recibí», plazo de 24 horas y aviso al negocio del reclamo) | Ninguno | real | 7.1 |
| SPEC-007/REQ-029 | reportes | B1 | S (Confirmación del cliente en historial y trazabilidad) | Ninguno | real | 7.2 |

**Orden de construcción por dependencias**:
1. **Incremento 1 (MVP Conversacional Básico)**: `identidad` (REQ-001, REQ-002) -> `configuracion` (REQ-003, REQ-004) -> `catalogo` (REQ-005) -> `pedidos` (REQ-006, REQ-007) -> `despacho` (REQ-008, REQ-009) -> `seguimiento` (REQ-010).
2. **Incremento 2 (Privacidad Integral Ley 1581)**: `privacidad` (REQ-021, REQ-022, REQ-023).
3. **Incremento 3 (Seguimiento Visual y Geográfico)**: `seguimiento` (REQ-011, REQ-012) -> `pedidos` (REQ-013) -> `configuracion` (REQ-014).
4. **Incremento 4 (Pedidos Manuales del Negocio y Gestión de Personal)**: `pedidos_negocio` (REQ-015) -> `identidad` (REQ-016) -> `despacho` (REQ-017).
5. **Incremento 5 (Historial, Reportes y Depuración)**: `reportes` (REQ-018, REQ-019) -> `seguimiento` (REQ-020).
6. **Incremento 6 (Inventario)**: `catalogo` (REQ-024) -> `pedidos` (REQ-025) -> `seguimiento` (REQ-026) -> `pedidos_negocio` (REQ-027).
7. **Incremento 7 (Confirmación de recibido)**: `seguimiento` (REQ-028) -> `reportes` (REQ-029).

**Qué no cabe en el plazo y propuesta de recorte**:
- Todo el alcance cabe dentro del modelo serverless desplegado en Vercel Hobby + Supabase Free (DEC-E80, DEC-E96). No se requiere recortar ningún requisito. La distribución en 5 incrementos verticales garantiza la entrega progresiva y la validación continua.

**Riesgos que requieren prueba específica**:
1. **Pérdida de señal GPS vs. Celular quieto en Telegram**: Prueba de campo con celular real para verificar si Telegram suspende el envío de coordenadas cuando el dispositivo permanece inmóvil durante el estado «en camino», antes de ajustar el umbral de 2 minutos (ARCH-Q-005 / DEC-E95).
2. **Consumo de cuotas Vercel y Mapbox**: Monitoreo de invocaciones serverless y peticiones a Mapbox Directions API durante el polling de la Mini App (3-5 s).
3. **Verificación de actividad en Supabase Free**: Confirmar en la primera semana de pruebas que las llamadas de cron cada 1 minuto a la base de datos evitan efectivamente el pausado automático de Supabase Free por inactividad.

## Observaciones         (ambos, solo comentarios)
- OBS-002 (2026-11-28, asistente con decisión de Camila): DEC-E111 cambia el almacenamiento de imágenes de SPEC-003/REQ-005 de Supabase Storage a file_id de Telegram; el alcance del requisito no cambia.

- OBS-001 (ronda 0, Arquitectura): La distribución de los 23 REQs en los 5 incrementos aprobados (DEC-E96, DEC-E97) es técnicamente viable bajo el stack de ARQ-001 v2.1 (Monolito modular NestJS en Vercel Serverless con Supabase Free y React/Vite en Mini App).
- OBS-002 (ronda 0, Arquitectura): La regla crítica de atomicidad (asignaciones, topes 1-7, regla de 1 pedido en camino y cancelaciones masivas) se delega exclusivamente a transacciones SQL nativas con UPDATE condicional en PostgreSQL (ADR-009), evitando dependencias de memoria o Redis no soportadas en serverless.
- OBS-003 (ronda 0, Arquitectura): Se mantiene la alerta técnica sobre el riesgo de falsos positivos en señal GPS interrumpida (SPEC-006/REQ-012) si el domiciliario está detenido, requiriendo validación en campo antes de cerrar el incremento 3.
- OBS-004 (ronda 0, Arquitectura): Se verifica que ningún requisito sensible ni normativo de la Ley 1581 / Decreto 1377 se simule o aplace; todos se implementan de forma real con los módulos de identidad, pedidos y privacidad.

## Registro de decisiones (ronda, qué se cambió, quién lo pidió, quién aprobó)
- Ronda 0 (2026-11-27): Requisitos priorizados por el Agente de Especificaciones en 5 incrementos; nada queda fuera (DEC-E80, DEC-E96). Pidió: Camila. Aplicó: el asistente Claude Code, copiando la salida sin cambios.
- Ronda 0, ajuste (2026-11-27): la privacidad (SPEC-008/REQ-021 a REQ-023) pasa del incremento 5 al 2 y los demás se corren uno (DEC-E97). Pidió y aprobó: Camila. Aplicó: el asistente Claude Code, sin modelo.
- Ronda 0, corte técnico (2026-11-27): Corte técnico del Agente de Arquitectura sin recortes. El asistente Claude Code corrigió dos detalles sin modelo: el pin obligatorio estaba en REQ-006 (incremento 1) y pertenece a REQ-013 (incremento 3, RF-018); las carpetas de módulos se ajustaron a la plantilla de rutas del proyecto (apps/api/src/modulos/{carpeta}).
- Aprobación (2026-11-27): Camila aprobó el MVP con los 5 incrementos y el corte técnico; la puerta humana queda abierta para QA y construcción.
- Revisión S1 (2026-11-27): el pin obligatorio (SPEC-004 RF-018, AC-021) pasa del incremento 3 al 1; el enlace al mapa de RF-053 se construye en el 3 (PREG-004, DEC-E101). Pidió y aprobó: Camila. Aplicó: el asistente Claude Code, sin modelo.
- Ajuste tras S2 (2026-11-27): se agregan a la tabla los AC creados en la revisión S1. Incremento 1: SPEC-001 AC-028; SPEC-002 AC-025 a AC-029 (RF-024, RF-025); SPEC-003 AC-013 a AC-015 (RF-011, RF-012); SPEC-004 AC-024 y AC-026 a AC-028; SPEC-005 AC-017 y AC-018. Incremento 3: SPEC-004 AC-025 y SPEC-006 AC-073. Incremento 4: SPEC-001 AC-026 y AC-027 (RF-026). Pidió y aprobó: Camila. Aplicó: el asistente Claude Code, sin modelo.
- Ajuste antes de S2 del incremento 2 (2026-11-28): se agregan a SPEC-008/REQ-022 los AC-016 (RF-019), AC-017 (plazo de RF-011) y AC-019 (RF-020), y a REQ-023 el AC-018 (plazo de RF-015), creados en la revisión S1 (DEC-E112). Pidió y aprobó: Camila. Aplicó: el asistente Claude Code, sin modelo.
- Ajuste antes de S2 del incremento 4 (2026-11-28): se agregan a SPEC-009/REQ-015 los AC-011 (RF-013) y AC-012 (fecha automática de RF-002), creados en la revisión S1; la parte de AC-007 sobre el borrado del recorrido a 30 días se prueba en el incremento 5 con REQ-020 (DEC-E121). Pidió y aprobó: Camila. Aplicó: el asistente Claude Code, sin modelo.
- Ajuste tras S2 del incremento 5 (2026-11-28): se agregan a SPEC-007/REQ-018 los AC-014, AC-016 y AC-017, y a REQ-019 el AC-015, creados en la revisión S1. Pidió y aprobó: Camila. Aplicó: el asistente Claude Code, sin modelo.
- Incremento 6 agregado (2026-11-28): inventario por producto con SPEC-003 v1.3, SPEC-004 v1.4, SPEC-006 v1.5 y SPEC-009 v1.3 (REQ-024 a REQ-027; DEC-E122 a DEC-E127). Pidió y aprobó: Camila. Aplicó: el asistente Claude Code, sin modelo.
- Incremento 7 agregado (2026-11-29): confirmación de recibido por el cliente con SPEC-006 v1.6 y SPEC-007 v1.4 (REQ-028 y REQ-029; DEC-E128 a DEC-E131). Pidió y aprobó: Camila. Aplicó: el asistente Claude Code, sin modelo.
