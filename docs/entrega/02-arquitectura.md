# 2. Especificación técnica y arquitectura

Resumen de la ARQ-001 v2.1, aprobada por la estudiante el 2026-11-27 (DEC-E97). Documento completo, con matriz de
decisión, alternativas y trazabilidad por SPEC: `agentes-ia/salidas/architecture-agent/aprobadas/ARQ-001_v2.1.md`.
Stack aprobado: `docs/arquitectura/propuesta-tecnologica.md`.

## 2.1. Drivers de arquitectura

1. **Aislamiento por negocio.** Ningún usuario lee o cambia datos de un negocio al que no pertenece.
2. **Atomicidad en operaciones críticas.** Asignación sin pasar el tope, un solo pedido en camino por domiciliario,
   reserva de inventario sin sobreventa y cancelaciones masivas sin condiciones de carrera.
3. **Protección de datos personales** (Ley 1581 de 2012 y Decreto 1377 de 2013): autorizaciones con prueba, trámites con
   plazos, ocultamiento de datos del cliente al terminar el pedido, borrado de recorridos y anonimización.
4. **Despliegue público gratuito** en Vercel Hobby (decisión del profesor, DEC-E78): sin procesos permanentes, sin
   disco local, máximo de tiempo por invocación.
5. **Integración con Telegram:** webhook del bot, botón nativo de contacto, ubicación en vivo, Mini App con `initData`.

## 2.2. Decisión

**Monolito modular en TypeScript con NestJS**, desplegado como una sola función serverless en Vercel. El bot usa
**grammY** por webhook. Las pantallas visuales (catálogo con fotos, armado del pedido, registro de pedidos del negocio,
mapas, historial y reportes) son una **Telegram Mini App en React + Vite** con **Mapbox GL JS**. Datos en **PostgreSQL
de Supabase** con **Prisma**.

## 2.3. Diagrama de contexto y contenedores

```mermaid
flowchart TB
  BOT[Chat con @domi_eje_bot] -- webhook con secreto --> API
  API -- mensajes, botones,<br/>ubicación en vivo --> BOT
  MINI[Mini App<br/>React + Vite + Mapbox GL] -- REST con JWT --> API
  MINI -- mapas y rutas --> MAPBOX[Mapbox]
  CRON[cron-job.org cada minuto<br/>Vercel Cron diario] -- con clave secreta --> API
  API[API NestJS en Vercel<br/>webhook grammY · REST · cron] -- Prisma --> DB[(PostgreSQL<br/>Supabase)]
```

## 2.4. Decisiones de arquitectura (ADR)

| ADR | Decisión | Por qué |
|---|---|---|
| ADR-001 | Monolito modular NestJS en una sola función de Vercel | Un módulo por SPEC con fronteras claras; despliegue simple para una sola desarrolladora y dentro del plan gratuito. |
| ADR-002 | PostgreSQL en Supabase Free con columna `negocioId` en cada tabla del negocio | Aislamiento por negocio verificable en cada consulta; Neon Free se descartó porque el cron de cada minuto agotaba sus horas de cómputo. |
| ADR-003 | Cron externo cada minuto y Vercel Cron diario, con clave secreta | Vercel Hobby no permite cron por minuto ni procesos en segundo plano; se necesitan los plazos de 3 minutos (asignación) y 2 minutos (señal). |
| ADR-004 | Mapa en vivo por consultas periódicas desde la Mini App | Sin conexiones persistentes en serverless; solo consulta mientras la pantalla está abierta. |
| ADR-005 | Ubicación en vivo en los chats con `sendLocation` y `editMessageLiveLocation` | Personal y cliente ven el punto moverse sin abrir la Mini App; un mensaje por chat. |
| ADR-006 | Mapbox GL JS y Directions con token público restringido por URL | Mapa interactivo y ruta trazada; sin geocodificación (la dirección la escribe el cliente y el punto es el pin). |
| ADR-007 | Imágenes de producto como `file_id` de Telegram (modificada por DEC-E111) | Sin almacenamiento extra; la foto se sube una vez a Telegram y la API la sirve a la Mini App. |
| ADR-008 | Identidad en la Mini App con HMAC de `initData` y token de sesión | La firma la verifica el servidor con el token del bot; el token lleva usuario, negocio y rol. |
| ADR-009 | Concurrencia con transacciones y UPDATE condicional en PostgreSQL | Sin Redis ni bloqueos externos; N intentos sobre K cupos dan como máximo K éxitos. |

## 2.5. Atributos de calidad y cómo se cumplen

| Atributo | Mecanismo en el código | Evidencia |
|---|---|---|
| Seguridad | `apps/api/src/http/seguridad.ts` valida `initData` y el JWT; cada servicio recibe el `telegramId` y comprueba rol y negocio | Pruebas de permisos en cada módulo (casos «permisos») |
| Consistencia | `updateMany` condicional (`cantidadDisponible >= q`, carga `< tope`) y bloqueos consultivos `pg_advisory_xact_lock` por domiciliario | `identidad/pruebas/concurrencia.spec.ts` y casos de concurrencia de despacho e inventario |
| Privacidad | Plantillas fijas sin datos de más (`bot/plantillas.ts`), datos del cliente visibles solo mientras el pedido está activo, borrado y anonimización por cron | TC de SPEC-008 y AC «datos sensibles» |
| Mantenibilidad | Un contrato por módulo (`modulos/*/*.contrato.ts`) con sus pruebas al lado; el bot y la API HTTP solo llaman a esos contratos | Estructura en [03-modelo-de-datos-y-componentes.md](03-modelo-de-datos-y-componentes.md) |
| Costo cero | Todo en planes gratuitos (Vercel Hobby, Supabase Free, Mapbox gratuito, cron-job.org) | Proyectos publicados |

## 2.6. Flujos técnicos clave

**Inicio de sesión en la Mini App.** Telegram entrega `initData` → la Mini App lo envía a `POST /api/auth/telegram-miniapp`
→ la API verifica el HMAC con la clave derivada de «WebAppData» y el token del bot → busca vínculos y devuelve un JWT
con negocio y rol → la Mini App lo manda en `Authorization: Bearer` en cada consulta.

**Salida «en camino».** El domiciliario comparte su ubicación en tiempo real con el bot → el webhook recibe la
ubicación y sus ediciones → la API valida que sea en vivo y que no tenga otro pedido en camino → cambia el estado,
guarda el punto en el recorrido y envía o edita el mensaje de ubicación en vivo en los chats del negocio y del cliente
→ la Mini App consulta `GET /api/miniapp/pedidos/:id/seguimiento` cada pocos segundos y mueve el marcador.

**Tareas programadas.** Cada minuto (`POST /api/cron/frequent`): liberar asignaciones sin respuesta a los 3 minutos,
aplicar supresiones diferidas cuyo pedido ya terminó, detectar señal interrumpida a los 2 minutos y borrar recorridos
de pedidos terminados hace más de 30 días. Cada día (`GET /api/cron/daily`): vencer solicitudes de 7 días, cerrar
reclamos desistidos a los 2 meses y anonimizar datos con más de 1 año sin relación. El plazo de 24 horas de la
confirmación de recibido se revisa cuando el cliente responde.

## 2.7. Riesgos técnicos y su tratamiento

| Riesgo | Tratamiento |
|---|---|
| Telegram no envía ubicación si el celular está quieto (falsa alerta de señal) | Probado con celular real; «en camino» acepta la ubicación en vivo vigente según el tiempo que eligió el domiciliario |
| Pausa de Supabase Free por inactividad | El cron de cada minuto consulta la base |
| Cuotas de Vercel y de Mapbox Directions | Consultas solo con la pantalla abierta; la ruta no se recalcula en cada consulta |
| Límite de frecuencia de la Bot API | Una edición de ubicación por chat, sin reenviar mensajes completos |
