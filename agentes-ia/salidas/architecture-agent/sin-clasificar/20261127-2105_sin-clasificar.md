<!--
Agente: Architecture Agent
Proveedor: gemini
Modelo: gemini-3.7-flash
Fecha: 2026-11-27 21:05
Petición: cortar MVP. Escribe la sección Corte técnico de docs/mvp.md para los 23 REQ ya priorizados, con la propuesta tecnológica aprobada (stack de ARQ-001 v2.1) como restricción. Nada queda fuera (DEC-E80, DEC-E96): la columna Orden sigue los 5 incrementos (1: pedido de punta a punta; 2: privacidad SPEC-008; 3: mapa, ruta y seguimiento; 4: pedidos del negocio y suspensión; 5: historial y reportes) y dentro de cada uno ordena por dependencias técnicas. En Riesgo y Tratamiento usa los riesgos de ARQ-001 v2.1 (celular quieto en Telegram, cuotas de Vercel y Mapbox, pausa de Supabase, licencia de Mapbox). Si algo no cabe técnicamente, escríbelo en Observaciones, sin quitarlo.
-->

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

**Orden de construcción por dependencias**:
1. **Incremento 1 (MVP Conversacional Básico)**: `identidad` (REQ-001, REQ-002) -> `configuracion` (REQ-003, REQ-004) -> `catalogo` (REQ-005) -> `pedidos` (REQ-006, REQ-007) -> `despacho` (REQ-008, REQ-009) -> `seguimiento` (REQ-010).
2. **Incremento 2 (Privacidad Integral Ley 1581)**: `privacidad` (REQ-021, REQ-022, REQ-023).
3. **Incremento 3 (Seguimiento Visual y Geográfico)**: `seguimiento` (REQ-011, REQ-012) -> `pedidos` (REQ-013) -> `configuracion` (REQ-014).
4. **Incremento 4 (Pedidos Manuales del Negocio y Gestión de Personal)**: `pedidos_negocio` (REQ-015) -> `identidad` (REQ-016) -> `despacho` (REQ-017).
5. **Incremento 5 (Historial, Reportes y Depuración)**: `reportes` (REQ-018, REQ-019) -> `seguimiento` (REQ-020).

**Qué no cabe en el plazo y propuesta de recorte**:
- Todo el alcance cabe dentro del modelo serverless desplegado en Vercel Hobby + Supabase Free (DEC-E80, DEC-E96). No se requiere recortar ningún requisito. La distribución en 5 incrementos verticales garantiza la entrega progresiva y la validación continua.

**Riesgos que requieren prueba específica**:
1. **Pérdida de señal GPS vs. Celular quieto en Telegram**: Prueba de campo con celular real para verificar si Telegram suspende el envío de coordenadas cuando el dispositivo permanece inmóvil durante el estado «en camino», antes de ajustar el umbral de 2 minutos (ARCH-Q-005 / DEC-E95).
2. **Consumo de cuotas Vercel y Mapbox**: Monitoreo de invocaciones serverless y peticiones a Mapbox Directions API durante el polling de la Mini App (3-5 s).
3. **Verificación de actividad en Supabase Free**: Confirmar en la primera semana de pruebas que las llamadas de cron cada 1 minuto a la base de datos evitan efectivamente el pausado automático de Supabase Free por inactividad.

**Bloque para proyecto.json**:
```json
[
  {"nombre": "identidad", "carpeta": "src/modules/identidad", "construye": "B2"},
  {"nombre": "configuracion", "carpeta": "src/modules/configuracion", "construye": "B2"},
  {"nombre": "catalogo", "carpeta": "src/modules/catalogo", "construye": "B3"},
  {"nombre": "pedidos", "carpeta": "src/modules/pedidos", "construye": "B2"},
  {"nombre": "despacho", "carpeta": "src/modules/despacho", "construye": "B2"},
  {"nombre": "seguimiento", "carpeta": "src/modules/seguimiento", "construye": "B3"},
  {"nombre": "privacidad", "carpeta": "src/modules/privacidad", "construye": "B2"},
  {"nombre": "pedidos_negocio", "carpeta": "src/modules/pedidos_negocio", "construye": "B3"},
  {"nombre": "reportes", "carpeta": "src/modules/reportes", "construye": "B2"}
]
```

---

### Comentarios para `## Observaciones` (docs/mvp.md)

- OBS-001 (ronda 0, Arquitectura): La distribución de los 23 REQs en los 5 incrementos aprobados (DEC-E96, DEC-E97) es técnicamente viable bajo el stack de ARQ-001 v2.1 (Monolito modular NestJS en Vercel Serverless con Supabase Free y React/Vite en Mini App).
- OBS-002 (ronda 0, Arquitectura): La regla crítica de atomicidad (asignaciones, topes 1-7, regla de 1 pedido en camino y cancelaciones masivas) se delega exclusivamente a transacciones SQL nativas con UPDATE condicional en PostgreSQL (ADR-009), evitando dependencias de memoria o Redis no soportadas en serverless.
- OBS-003 (ronda 0, Arquitectura): Se mantiene la alerta técnica sobre el riesgo de falsos positivos en señal GPS interrumpida (SPEC-006/REQ-012) si el domiciliario está detenido, requiriendo validación en campo antes de cerrar el incremento 3.
- OBS-004 (ronda 0, Arquitectura): Se verifica que ningún requisito sensible ni normativo de la Ley 1581 / Decreto 1377 se simule o aplace; todos se implementan de forma real con los módulos de identidad, pedidos y privacidad.
