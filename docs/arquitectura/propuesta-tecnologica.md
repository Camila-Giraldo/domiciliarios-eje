# Propuesta tecnológica

Estado: Aprobada
Aprobado por: Camila (2026-11-27, DEC-E97)
Origen: ARQ-001 v2.1 aprobada el 2026-11-27 (ADR-001 a ADR-009). La redactó el asistente Claude Code a partir de esa ARQ, sin modelo.

> Mientras el estado no sea «Aprobada», los agentes tratan el stack como una decisión abierta.
> Cuando se apruebe, copia el resumen en `stack.resumen` de proyecto.json y activa los perfiles de skills que correspondan.

## Stack

| Capa | Tecnología | Justificación (ADR) |
|---|---|---|
| Lenguaje | TypeScript en backend y Mini App | ADR-001 |
| Backend | NestJS como monolito modular, desplegado como una sola función de Vercel Hobby | ADR-001 |
| Bot de Telegram | grammY con webhook | ADR-001, ADR-005 |
| Base de datos | PostgreSQL en Supabase Free, con Prisma y el pooler de transacciones | ADR-002 |
| Concurrencia | Transacciones y UPDATE condicional en PostgreSQL, sin bloqueos externos | ADR-009, DEC-E64 |
| Tareas programadas | Cron externo gratuito cada minuto (`/api/cron/frequent`) y Vercel Cron diario (`/api/cron/daily`), con clave secreta | ADR-003, DEC-E79 |
| Mini App | React + Vite en Vercel | ADR-001 |
| Identidad en la Mini App | Validación de `initData` (HMAC) y token de sesión con rol y negocio | ADR-008 |
| Mapa y rutas | Mapbox GL JS y Mapbox Directions, token público restringido por URL | ADR-006, DEC-E74 |
| Mapa en vivo | Consultas periódicas desde la Mini App (sin SSE) | ADR-004, DEC-E78 |
| Seguimiento por chat | `sendLocation` y `editMessageLiveLocation`, un mensaje por chat | ADR-005, DEC-E73 |
| Imágenes | (modificada 2026-11-28, ver DEC-E111) `file_id` de Telegram para las del bot y las de la Mini App | ADR-007, DEC-E111 |

## Herramientas de prueba

La ARQ-001 no las decide; se conservan las de la propuesta inicial de la estudiante, aprobadas por Camila junto con este documento.

| Tipo de prueba | Herramienta |
|---|---|
| Unitarias e integración del backend | Jest |
| Base de datos real en pruebas | Testcontainers con PostgreSQL (requiere Docker local) |
| Bot | Updates simulados de grammY |
| Mini App de punta a punta | Playwright |

## Enmiendas
